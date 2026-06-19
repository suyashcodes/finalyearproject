import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { GeminiService } from '../ai/gemini.service';

@Injectable()
export class DashboardService {
  constructor(
    private db: DatabaseService,
    private geminiService: GeminiService,
  ) {}

  async getDashboardData(userId: string) {
    // 1. Fetch user profile
    const userRes = await this.db.query(
      'SELECT id, email, name, role FROM "User" WHERE id = $1',
      [userId]
    );
    const user = userRes.rows[0];

    if (!user) {
      throw new Error('User not found');
    }

    const profileRes = await this.db.query(
      'SELECT department, year, skills, "resumeUrl" FROM "StudentProfile" WHERE "userId" = $1',
      [userId]
    );
    const profile = profileRes.rows[0] || null;
    user.profile = profile;

    const name = user.name;

    // 2. Fetch latest uploads (last 5)
    const uploadsRes = await this.db.query(
      `SELECT r.*, json_build_object('name', u.name) as "uploadedBy"
       FROM "Resource" r
       LEFT JOIN "User" u ON r."uploadedById" = u.id
       WHERE r."isPlacement" = FALSE
       ORDER BY r."createdAt" DESC
       LIMIT 5`
    );
    const recentUploads = uploadsRes.rows;

    // 3. Fetch latest interview experiences (last 5)
    const interviewsRes = await this.db.query(
      `SELECT ie.*, json_build_object('name', u.name) as student
       FROM "InterviewExperience" ie
       LEFT JOIN "User" u ON ie."studentId" = u.id
       ORDER BY ie."createdAt" DESC
       LIMIT 5`
    );
    const recentInterviews = interviewsRes.rows;

    // 4. Fetch latest resume analysis score
    const resumeRes = await this.db.query(
      `SELECT score, "createdAt", skills 
       FROM "ResumeAnalysis" 
       WHERE "studentId" = $1`,
      [userId]
    );
    const resumeAnalysis = resumeRes.rows[0];

    // 5. Fetch recommended resources (based on profile skills and semester)
    let recommendedResources: any[] = [];
    if (profile) {
      const sem1 = profile.year * 2;
      const sem2 = profile.year * 2 - 1;
      const skills = profile.skills || [];

      const recommendedRes = await this.db.query(
        `SELECT r.*, json_build_object('name', u.name) as "uploadedBy"
         FROM "Resource" r
         LEFT JOIN "User" u ON r."uploadedById" = u.id
         WHERE r.semester = $1 OR r.semester = $2 OR r.tags && $3::text[]
         ORDER BY r."createdAt" DESC
         LIMIT 5`,
        [sem1, sem2, skills]
      );
      recommendedResources = recommendedRes.rows;
    }

    if (recommendedResources.length === 0) {
      const fallbackRes = await this.db.query(
        `SELECT r.*, json_build_object('name', u.name) as "uploadedBy"
         FROM "Resource" r
         LEFT JOIN "User" u ON r."uploadedById" = u.id
         ORDER BY r."createdAt" DESC
         LIMIT 5`
      );
      recommendedResources = fallbackRes.rows;
    }

    // 6. Generate AI suggestions on-the-fly using Gemini
    let aiSuggestions = 'Upload your resume and update your skills profile to receive personalized placement guidance.';
    if (profile && profile.skills && profile.skills.length > 0) {
      try {
        const skillsStr = profile.skills.join(', ');
        const prompt = `Student Name: ${name}
        Department: ${profile.department}
        Year: ${profile.year}
        Current Skills: ${skillsStr}
        Latest Resume Evaluation Score: ${resumeAnalysis ? resumeAnalysis.score : 'Not uploaded yet'}
        
        Provide a concise, motivating, and personalized 3-sentence recommendation for their studies and upcoming campus placements. Recommend 2 specific technologies to learn next. Do not return JSON, return plain text.`;
        
        aiSuggestions = await this.geminiService.generateText(
          prompt,
          'You are a friendly, experienced college placement officer.',
        );
      } catch (e) {
        aiSuggestions = `Based on your profile in ${profile.department} (Year ${profile.year}), we suggest focusing on mastering Core Data Structures, Database design, and building dynamic Full-Stack applications.`;
      }
    } else if (profile) {
      aiSuggestions = `Welcome! Complete your profile by listing your skills (e.g., Python, SQL, React) so our AI placement advisor can curate study resource recommendations tailored to your goals.`;
    }

    return {
      welcome: {
        name,
        department: profile?.department || '',
        year: profile?.year || 1,
        skills: profile?.skills || [],
      },
      resumeStatus: resumeAnalysis
        ? { uploaded: true, score: resumeAnalysis.score, date: resumeAnalysis.createdAt }
        : { uploaded: false, score: 0, date: null },
      recentUploads,
      recentInterviews,
      recommendedResources,
      aiSuggestions,
    };
  }
}
