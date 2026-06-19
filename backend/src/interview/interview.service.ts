import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { GeminiService } from '../ai/gemini.service';
import { randomUUID } from 'crypto';

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

interface GeminiInterviewSummaryResult {
  summary: string;
  keyTopics: string[];
  faq: { question: string; answer: string }[];
  tags: string[];
}

@Injectable()
export class InterviewService {
  constructor(
    private db: DatabaseService,
    private geminiService: GeminiService,
  ) {}

  async createExperience(
    userId: string,
    data: {
      companyName: string;
      role: string;
      experience: string;
      difficulty: Difficulty;
      questionsAsked: string;
    },
  ) {
    // Call Gemini to generate a summary, key topics, FAQs, and tags in JSON format
    const systemInstruction = `You are an expert interview preparation advisor. Summarize the interview experience and structure details into JSON format. Do not write markdown tags or text outside the JSON.`;
    const prompt = `Analyze this student interview experience:
    Company: ${data.companyName}
    Role: ${data.role}
    Difficulty: ${data.difficulty}
    Questions Asked: ${data.questionsAsked}
    Narrative Experience: ${data.experience}
    
    Return a JSON object conforming exactly to this structure:
    {
      "summary": "Detailed summary of the candidate's journey, interview rounds, and tips...",
      "keyTopics": ["OOP", "System Design", "HR Questions"],
      "faq": [
        { "question": "Question asked", "answer": "Suggested optimal answer based on typical norms" }
      ],
      "tags": ["Software Engineer", "Amazon", "System Design"]
    }`;

    let aiResult: GeminiInterviewSummaryResult;
    try {
      aiResult = await this.geminiService.generateJson<GeminiInterviewSummaryResult>(prompt, systemInstruction);
    } catch (e) {
      console.error('Gemini interview summarization failed, falling back to mock details:', e);
      aiResult = {
        summary: `Interview at ${data.companyName} for ${data.role}. Difficulty was ${data.difficulty}.`,
        keyTopics: [data.role, 'Interview Prep'],
        faq: [
          {
            question: 'What was a key question asked?',
            answer: 'Refer to the detailed questions list: ' + data.questionsAsked.slice(0, 100) + '...',
          },
        ],
        tags: [data.companyName, data.role],
      };
    }

    // Save initial DB record (without embedding)
    const recordId = randomUUID();
    const experienceRes = await this.db.query(
      `INSERT INTO "InterviewExperience" (
         id, "studentId", "companyName", role, experience, difficulty, "questionsAsked", summary, "keyTopics", faq, tags, "createdAt", "updatedAt"
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW(), NOW()) RETURNING *`,
      [
        recordId,
        userId,
        data.companyName,
        data.role,
        data.experience,
        data.difficulty,
        data.questionsAsked,
        aiResult.summary,
        aiResult.keyTopics || [],
        JSON.stringify(aiResult.faq),
        aiResult.tags || []
      ]
    );
    const experienceRecord = experienceRes.rows[0];

    // Generate text embedding of full experience
    const fullTextForEmbedding = `${data.companyName} ${data.role} ${data.experience} ${data.questionsAsked}`;
    const embedding = await this.geminiService.generateEmbedding(fullTextForEmbedding);

    // Save vector embedding using Raw SQL
    const vectorStr = `[${embedding.join(',')}]`;
    await this.db.query(
      `UPDATE "InterviewExperience" SET embedding = $1::vector WHERE id = $2`,
      [vectorStr, experienceRecord.id]
    );

    const finalRes = await this.db.query('SELECT * FROM "InterviewExperience" WHERE id = $1', [experienceRecord.id]);
    return finalRes.rows[0];
  }

  async getExperiences(companyName?: string) {
    let query = `
      SELECT ie.*, json_build_object('name', u.name, 'email', u.email) as student
      FROM "InterviewExperience" ie
      LEFT JOIN "User" u ON ie."studentId" = u.id
    `;
    const params: any[] = [];
    if (companyName) {
      query += ` WHERE ie."companyName" ILIKE $1`;
      params.push(`%${companyName}%`);
    }
    query += ` ORDER BY ie."createdAt" DESC`;

    const res = await this.db.query(query, params);
    return res.rows;
  }

  async getExperienceById(id: string) {
    const experienceRes = await this.db.query(
      `SELECT ie.*, json_build_object('name', u.name, 'email', u.email) as student
       FROM "InterviewExperience" ie
       LEFT JOIN "User" u ON ie."studentId" = u.id
       WHERE ie.id = $1`,
      [id]
    );
    const experience = experienceRes.rows[0];

    if (!experience) {
      throw new NotFoundException('Interview experience not found');
    }

    // Find similar interview experiences using pgvector Cosine Distance (<=>)
    let similarExperiences: any[] = [];
    try {
      const vectorRes = await this.db.query(
        'SELECT embedding::text FROM "InterviewExperience" WHERE id = $1',
        [id]
      );
      const vectorStr = vectorRes.rows[0]?.embedding;

      if (vectorStr) {
        const similarRes = await this.db.query(
          `SELECT ie.id, ie."companyName", ie.role, ie.difficulty, ie.summary, (ie.embedding <=> $1::vector) as distance
           FROM "InterviewExperience" ie
           WHERE ie.id != $2 AND ie.embedding IS NOT NULL
           ORDER BY distance ASC
           LIMIT 3`,
          [vectorStr, id]
        );
        similarExperiences = similarRes.rows;
      }
    } catch (err) {
      console.error('Failed to fetch similar experiences:', err);
    }

    return {
      ...experience,
      similar: similarExperiences.map((s) => ({
        id: s.id,
        companyName: s.companyName,
        role: s.role,
        difficulty: s.difficulty,
        summary: s.summary,
        similarity: Math.max(0, Math.min(100, Math.round((1 - s.distance) * 100))),
      })),
    };
  }
}
