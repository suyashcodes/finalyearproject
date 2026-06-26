import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { GeminiService } from '../ai/gemini.service';
import { SupabaseService } from '../database/supabase.service';
import { PDFParse } from 'pdf-parse';
import { randomUUID } from 'crypto';

async function pdfParse(buffer: Buffer): Promise<{ text: string }> {
  const pdfParser = new PDFParse({ data: buffer });
  return pdfParser.getText();
}

export type ResourceType = 'PDF' | 'DOCX' | 'NOTES' | 'LINK';

@Injectable()
export class ResourcesService {
  constructor(
    private db: DatabaseService,
    private geminiService: GeminiService,
    private supabaseService: SupabaseService,
  ) {}

  private chunkText(text: string, size = 1000, overlap = 200): string[] {
    const chunks: string[] = [];
    if (!text || text.trim().length === 0) return chunks;
    
    let index = 0;
    while (index < text.length) {
      chunks.push(text.slice(index, index + size));
      index += size - overlap;
      if (size - overlap <= 0) break;
    }
    return chunks;
  }

  async uploadResource(
    userId: string,
    file: Express.Multer.File | undefined,
    data: {
      title: string;
      description: string;
      subject: string;
      semester: number;
      tags: string[];
      fileType: ResourceType;
      fileUrl?: string; // If Drive link is supplied
      isPlacement?: boolean;
    },
  ) {
    let fileUrl = data.fileUrl || '';
    let textContent = `${data.title}\n${data.description}`;

    // Handle Supabase bucket file upload if present
    if (file) {
      let buffer = file.buffer;
      if (!buffer && (file as any).path) {
        const fs = require('fs');
        try {
          buffer = fs.readFileSync((file as any).path);
        } catch (e) {
          console.error('Failed to read file from disk path in resources:', e);
        }
      }

      if (!buffer) {
        throw new Error('No buffer available to upload to Supabase');
      }

      // Generate a unique path in Supabase bucket
      const fileExt = file.originalname.split('.').pop() || 'bin';
      const fileName = `${Date.now()}-${Math.round(Math.random() * 1e9)}.${fileExt}`;
      const filePath = `resources/${userId}/${fileName}`;

      fileUrl = await this.supabaseService.uploadFile(
        'buck',
        filePath,
        buffer,
        file.mimetype || 'application/octet-stream'
      );
      
      if (file.mimetype === 'application/pdf') {
        try {
          const parsed = await pdfParse(buffer);
          if (parsed && parsed.text) {
            textContent = parsed.text;
          }
        } catch (e) {
          console.error('Failed to parse PDF file text, using metadata instead:', e);
        }
      } else {
        textContent = buffer.toString('utf-8');
      }
    }

    // Call Gemini to generate a professional summary of the document
    let summary = '';
    try {
      summary = await this.geminiService.generateText(
        `Please provide a short, plain-text summary (maximum 4 sentences) of the following educational material. Provide a concise, clear, student-friendly explanation of the key concepts covered. Do NOT use any markdown formatting (no bold, no asterisks).\n\nMaterial Title: ${data.title}\nDescription: ${data.description}\n\nFull Text Content:\n${textContent.slice(0, 8000)}`,
        'You are an expert academic advisor and summarizer. You output plain text only, no markdown formatting.',
      );
    } catch (e) {
      summary = 'Summary generation failed. ' + data.description;
    }

    // Save core resource in database
    const resourceId = randomUUID();
    await this.db.query(
      `INSERT INTO "Resource" (id, title, description, subject, semester, tags, "fileUrl", "fileType", summary, "isPlacement", "uploadedById", "createdAt", "updatedAt") 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW(), NOW())`,
      [
        resourceId,
        data.title,
        data.description,
        data.subject,
        Number(data.semester),
        data.tags || [],
        fileUrl,
        data.fileType,
        summary,
        data.isPlacement === true || String(data.isPlacement) === 'true',
        userId,
      ],
    );

    // Chunk text content and generate embeddings
    const chunks = this.chunkText(textContent, 800, 150);
    for (const chunk of chunks) {
      const embedding = await this.geminiService.generateEmbedding(chunk);

      // Create resource chunk
      const chunkId = randomUUID();
      await this.db.query(
        `INSERT INTO "ResourceChunk" (id, "resourceId", content) VALUES ($1, $2, $3)`,
        [chunkId, resourceId, chunk]
      );

      // Update vector embedding in DB using Raw SQL
      const vectorStr = `[${embedding.join(',')}]`;
      await this.db.query(
        `UPDATE "ResourceChunk" SET embedding = $1::vector WHERE id = $2`,
        [vectorStr, chunkId]
      );
    }

    // Fetch and return the completed resource record
    const res = await this.db.query('SELECT * FROM "Resource" WHERE id = $1', [resourceId]);
    const resource = res.rows[0];
    if (resource) {
      const chunksRes = await this.db.query('SELECT id, content FROM "ResourceChunk" WHERE "resourceId" = $1', [resourceId]);
      resource.chunks = chunksRes.rows;
    }
    return resource;
  }

  async getAllResources(userId: string) {
    const res = await this.db.query(
      `SELECT r.*, 
         json_build_object('name', u.name, 'email', u.email) as "uploadedBy",
         EXISTS(SELECT 1 FROM "Bookmark" b WHERE b."resourceId" = r.id AND b."studentId" = $1) as "isBookmarked"
       FROM "Resource" r
       LEFT JOIN "User" u ON r."uploadedById" = u.id
       ORDER BY r."createdAt" DESC`,
      [userId]
    );
    return res.rows;
  }

  async semanticSearch(userId: string, query: string) {
    // Save search history
    const historyId = randomUUID();
    await this.db.query(
      `INSERT INTO "SearchHistory" (id, "studentId", query, "queryType", "createdAt") 
       VALUES ($1, $2, $3, $4, NOW())`,
      [historyId, userId, query, 'RESOURCE']
    );

    // Generate query embedding
    const queryEmbedding = await this.geminiService.generateEmbedding(query);
    const vectorStr = `[${queryEmbedding.join(',')}]`;

    // Query chunks matching cosine similarity
    const rawChunks = await this.db.query(
      `SELECT c.id, c."resourceId", c.content, (c.embedding <=> $1::vector) as distance
       FROM "ResourceChunk" c
       INNER JOIN "Resource" r ON c."resourceId" = r.id
       ORDER BY distance ASC
       LIMIT 10`,
      [vectorStr]
    );

    if (rawChunks.rows.length === 0) {
      return [];
    }

    // De-duplicate resources and assign scores
    const resourceMap = new Map<string, { chunk: string; score: number }>();
    rawChunks.rows.forEach((chunk: any) => {
      const score = Math.max(0, Math.min(100, Math.round((1 - chunk.distance) * 100)));
      if (!resourceMap.has(chunk.resourceId)) {
        resourceMap.set(chunk.resourceId, { chunk: chunk.content, score });
      }
    });

    const resourceIds = Array.from(resourceMap.keys());
    if (resourceIds.length === 0) return [];

    const resourcesRes = await this.db.query(
      `SELECT r.*, 
         json_build_object('name', u.name, 'email', u.email) as "uploadedBy",
         EXISTS(SELECT 1 FROM "Bookmark" b WHERE b."resourceId" = r.id AND b."studentId" = $1) as "isBookmarked"
       FROM "Resource" r
       LEFT JOIN "User" u ON r."uploadedById" = u.id
       WHERE r.id = ANY($2)`,
      [userId, resourceIds]
    );

    return resourcesRes.rows.map((res: any) => ({
      ...res,
      relevanceScore: resourceMap.get(res.id)?.score || 0,
      matchedChunk: resourceMap.get(res.id)?.chunk || '',
    })).sort((a: any, b: any) => b.relevanceScore - a.relevanceScore);
  }

  async toggleBookmark(userId: string, resourceId: string) {
    try {
      // Try to create the bookmark first
      const bookmarkId = randomUUID();
      await this.db.query(
        'INSERT INTO "Bookmark" (id, "studentId", "resourceId", "createdAt") VALUES ($1, $2, $3, NOW())',
        [bookmarkId, userId, resourceId]
      );
      return { bookmarked: true };
    } catch (e: any) {
      // Unique constraint violation (23505) in Postgres
      if (e.code === '23505') {
        try {
          await this.db.query(
            'DELETE FROM "Bookmark" WHERE "studentId" = $1 AND "resourceId" = $2',
            [userId, resourceId]
          );
          return { bookmarked: false };
        } catch (delError: any) {
          throw delError;
        }
      }
      throw e;
    }
  }

  async getBookmarkedResources(userId: string) {
    const res = await this.db.query(
      `SELECT r.*, json_build_object('name', u.name, 'email', u.email) as "uploadedBy"
       FROM "Bookmark" b
       INNER JOIN "Resource" r ON b."resourceId" = r.id
       LEFT JOIN "User" u ON r."uploadedById" = u.id
       WHERE b."studentId" = $1
       ORDER BY b."createdAt" DESC`,
      [userId]
    );
    return res.rows;
  }
}
