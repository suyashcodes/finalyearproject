import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { randomUUID } from 'crypto';
import { IsString, IsNotEmpty, IsOptional, IsBoolean } from 'class-validator';

export class CreatePostDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsNotEmpty()
  content: string;

  @IsString()
  @IsOptional()
  parentId?: string;

  @IsBoolean()
  @IsOptional()
  isAnonymous?: boolean;

  @IsString()
  @IsOptional()
  category?: string;
}

@Injectable()
export class DiscussionService {
  constructor(private db: DatabaseService) {}

  /**
   * Create a new thread post (question or reply)
   */
  async createPost(userId: string, data: CreatePostDto) {
    if (!data.content || data.content.trim().length === 0) {
      throw new BadRequestException('Content is required');
    }

    const id = randomUUID();
    const parentId = data.parentId || null;
    const isAnonymous = data.isAnonymous === true;
    const category = data.category || 'GENERAL';

    // Verify parent exists if parentId is supplied
    if (parentId) {
      const parentCheck = await this.db.query(
        'SELECT id FROM "Thread" WHERE id = $1',
        [parentId]
      );
      if (parentCheck.rows.length === 0) {
        throw new NotFoundException('Parent thread not found');
      }
    }

    await this.db.query(
      `INSERT INTO "Thread" (id, "authorId", "parentId", title, content, "isAnonymous", category, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())`,
      [id, userId, parentId, data.title || null, data.content, isAnonymous, category]
    );

    // Fetch the newly created post
    const res = await this.db.query(
      `SELECT t.*, u.name as "authorName", u.role as "authorRole", u.email as "authorEmail"
       FROM "Thread" t
       LEFT JOIN "User" u ON t."authorId" = u.id
       WHERE t.id = $1`,
      [id]
    );

    const post = res.rows[0];
    if (post && post.isAnonymous) {
      post.authorName = post.authorRole === 'FACULTY' ? 'Anonymous Faculty' : 'Anonymous Student';
      post.authorEmail = null;
      post.authorId = null;
    }
    return post;
  }

  /**
   * Get top-level questions/threads with pagination and filters
   */
  async getThreads(userId: string, filters: { category?: string; feedType?: string }) {
    let queryParams: any[] = [userId];
    let queryText = `
      SELECT t.*, 
             u.name as "authorName", 
             u.role as "authorRole", 
             u.email as "authorEmail",
             (SELECT COUNT(*)::int FROM "Thread" r WHERE r."parentId" = t.id) as "replyCount",
             (CASE WHEN f.id IS NOT NULL THEN true ELSE false END) as "isFollowingAuthor",
             rep."previewReplies"
      FROM "Thread" t
      LEFT JOIN "User" u ON t."authorId" = u.id
      LEFT JOIN "Follow" f ON t."authorId" = f."followingId" AND f."followerId" = $1
      LEFT JOIN LATERAL (
        SELECT COALESCE(json_agg(r_data), '[]'::json) as "previewReplies"
        FROM (
          SELECT sub_r.id, sub_r.content, sub_r."isAnonymous", sub_r."createdAt",
                 CASE WHEN sub_r."isAnonymous" THEN 
                   CASE WHEN ru.role = 'FACULTY' THEN 'Anonymous Faculty' ELSE 'Anonymous Student' END
                 ELSE ru.name END as "authorName",
                 ru.role as "authorRole"
          FROM "Thread" sub_r
          LEFT JOIN "User" ru ON sub_r."authorId" = ru.id
          WHERE sub_r."parentId" = t.id
          ORDER BY sub_r."createdAt" ASC
          LIMIT 2
        ) r_data
      ) rep ON true
      WHERE t."parentId" IS NULL
    `;

    let paramIndex = 2;

    if (filters.category && filters.category !== 'ALL') {
      queryText += ` AND t.category = $${paramIndex}`;
      queryParams.push(filters.category.toUpperCase());
      paramIndex++;
    }

    if (filters.feedType === 'following') {
      // Filter for posts only from followed users
      queryText += ` AND t."authorId" IN (SELECT "followingId" FROM "Follow" WHERE "followerId" = $1)`;
    }

    // Sort: Followed users' threads first, then chronological
    queryText += `
      ORDER BY (CASE WHEN f.id IS NOT NULL THEN 1 ELSE 0 END) DESC, t."createdAt" DESC
    `;

    const res = await this.db.query(queryText, queryParams);

    // Mask anonymous authors
    return res.rows.map((row: any) => {
      if (row.isAnonymous) {
        return {
          ...row,
          authorName: row.authorRole === 'FACULTY' ? 'Anonymous Faculty' : 'Anonymous Student',
          authorEmail: null,
          authorId: null,
          isFollowingAuthor: false,
        };
      }
      return row;
    });
  }

  /**
   * Fetch a single thread and all its nested reply tree items using a Recursive CTE
   */
  async getThreadDetail(userId: string, threadId: string) {
    const rootCheck = await this.db.query(
      `SELECT t.*, u.name as "authorName", u.role as "authorRole", u.email as "authorEmail",
              (CASE WHEN f.id IS NOT NULL THEN true ELSE false END) as "isFollowingAuthor"
       FROM "Thread" t
       LEFT JOIN "User" u ON t."authorId" = u.id
       LEFT JOIN "Follow" f ON t."authorId" = f."followingId" AND f."followerId" = $2
       WHERE t.id = $1`,
      [threadId, userId]
    );

    if (rootCheck.rows.length === 0) {
      throw new NotFoundException('Thread not found');
    }

    const rootNode = rootCheck.rows[0];
    if (rootNode.isAnonymous) {
      rootNode.authorName = rootNode.authorRole === 'FACULTY' ? 'Anonymous Faculty' : 'Anonymous Student';
      rootNode.authorEmail = null;
      rootNode.authorId = null;
      rootNode.isFollowingAuthor = false;
    }

    // Fetch all descendants in the conversation
    const descendantsRes = await this.db.query(
      `WITH RECURSIVE thread_tree AS (
         SELECT t.*, u.name as "authorName", u.role as "authorRole", u.email as "authorEmail"
         FROM "Thread" t
         LEFT JOIN "User" u ON t."authorId" = u.id
         WHERE t."parentId" = $1
         
         UNION ALL
         
         SELECT t.*, u.name as "authorName", u.role as "authorRole", u.email as "authorEmail"
         FROM "Thread" t
         LEFT JOIN "User" u ON t."authorId" = u.id
         INNER JOIN thread_tree tt ON t."parentId" = tt.id
       )
       SELECT tt.*, 
              (CASE WHEN f.id IS NOT NULL THEN true ELSE false END) as "isFollowingAuthor"
       FROM thread_tree tt
       LEFT JOIN "Follow" f ON tt."authorId" = f."followingId" AND f."followerId" = $2
       ORDER BY tt."createdAt" ASC`,
      [threadId, userId]
    );

    const replies = descendantsRes.rows.map((row: any) => {
      if (row.isAnonymous) {
        return {
          ...row,
          authorName: row.authorRole === 'FACULTY' ? 'Anonymous Faculty' : 'Anonymous Student',
          authorEmail: null,
          authorId: null,
          isFollowingAuthor: false,
        };
      }
      return row;
    });

    return {
      thread: rootNode,
      replies: replies,
    };
  }

  /**
   * Follow or Unfollow another user
   */
  async toggleFollow(followerId: string, followingId: string) {
    if (followerId === followingId) {
      throw new BadRequestException('You cannot follow yourself');
    }

    // Check if following target exists
    const userCheck = await this.db.query(
      'SELECT id FROM "User" WHERE id = $1',
      [followingId]
    );
    if (userCheck.rows.length === 0) {
      throw new NotFoundException('Target user not found');
    }

    // Check if connection already exists
    const checkRes = await this.db.query(
      'SELECT id FROM "Follow" WHERE "followerId" = $1 AND "followingId" = $2',
      [followerId, followingId]
    );

    if (checkRes.rows.length > 0) {
      // Unfollow
      await this.db.query(
        'DELETE FROM "Follow" WHERE "followerId" = $1 AND "followingId" = $2',
        [followerId, followingId]
      );
      return { followed: false };
    } else {
      // Follow
      const followId = randomUUID();
      await this.db.query(
        'INSERT INTO "Follow" (id, "followerId", "followingId", "createdAt") VALUES ($1, $2, $3, NOW())',
        [followId, followerId, followingId]
      );
      return { followed: true };
    }
  }

  /**
   * Get list of following user IDs
   */
  async getFollowingList(followerId: string): Promise<string[]> {
    const res = await this.db.query(
      'SELECT "followingId" FROM "Follow" WHERE "followerId" = $1',
      [followerId]
    );
    return res.rows.map((row: any) => row.followingId);
  }
}
