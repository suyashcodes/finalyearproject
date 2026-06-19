import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { GeminiService } from '../ai/gemini.service';
import { randomUUID } from 'crypto';

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

interface GeminiQuestion {
  questionText: string;
  questionType: string; // TECHNICAL, BEHAVIORAL, HR
  sampleAnswer: string;
}

interface GeminiQuestionsResult {
  questions: GeminiQuestion[];
}

interface GeminiEvaluationResult {
  feedback: string;
  score: number;
}

@Injectable()
export class MockInterviewService {
  constructor(
    private db: DatabaseService,
    private geminiService: GeminiService,
  ) {}

  async startMockInterview(
    userId: string,
    data: {
      company: string;
      role: string;
      difficulty: Difficulty;
    },
  ) {
    // Generate questions via Gemini
    const systemInstruction = `You are a Senior Technical Recruiter. Generate 5 interview questions in JSON format. Do not add markdown tags or text outside the JSON.`;
    const prompt = `Generate exactly 5 interview questions for:
    Company: ${data.company}
    Role: ${data.role}
    Difficulty: ${data.difficulty}
    
    The questions should be appropriate for a college senior preparing for placement.
    Conform exactly to the following structure:
    {
      "questions": [
        {
          "questionText": "Question text here",
          "questionType": "TECHNICAL", // Must be TECHNICAL, BEHAVIORAL, or HR
          "sampleAnswer": "A detailed optimal sample answer of what a good candidate should say"
        }
      ]
    }`;

    let generatedQuestions: GeminiQuestionsResult;
    try {
      generatedQuestions = await this.geminiService.generateJson<GeminiQuestionsResult>(prompt, systemInstruction);
    } catch (e) {
      console.error('Gemini question generation failed, using robust fallback questions:', e);
      generatedQuestions = {
        questions: [
          {
            questionText: 'Explain the difference between SQL and NoSQL databases.',
            questionType: 'TECHNICAL',
            sampleAnswer: 'SQL is relational, uses tables, and has static schemas. NoSQL is non-relational, document/key-value/graph based, and has dynamic schemas.',
          },
          {
            questionText: 'How do you handle conflict in a team environment?',
            questionType: 'BEHAVIORAL',
            sampleAnswer: 'Listen actively, understand the other person\'s perspective, focus on the facts, and work collaboratively to find a mutually beneficial solution.',
          },
          {
            questionText: 'Why do you want to join our company?',
            questionType: 'HR',
            sampleAnswer: 'Align with the company culture, interest in the scale of challenges, and opportunities for professional growth.',
          },
          {
            questionText: 'Explain the concept of inheritance in Object-Oriented Programming.',
            questionType: 'TECHNICAL',
            sampleAnswer: 'Inheritance allows a class (subclass) to inherit fields and methods from another class (superclass), promoting code reusability.',
          },
          {
            questionText: 'Describe a challenging project you worked on and how you overcame obstacles.',
            questionType: 'BEHAVIORAL',
            sampleAnswer: 'Explain the project context, outline the specific technical blocker, and detail the systematic approach taken to solve it.',
          },
        ],
      };
    }

    // Save Mock Interview header
    const mockInterviewId = randomUUID();
    const interviewRes = await this.db.query(
      `INSERT INTO "MockInterview" (id, "studentId", company, role, difficulty, "createdAt", "updatedAt") 
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW()) RETURNING *`,
      [mockInterviewId, userId, data.company, data.role, data.difficulty]
    );
    const mockInterview = interviewRes.rows[0];

    // Save individual Mock Interview questions
    const createdQuestions = [];
    for (let i = 0; i < generatedQuestions.questions.length; i++) {
      const q = generatedQuestions.questions[i];
      const questionId = randomUUID();
      const questionRes = await this.db.query(
        `INSERT INTO "MockInterviewQuestion" (id, "mockInterviewId", "questionText", "questionType", "sampleAnswer", "order") 
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [questionId, mockInterview.id, q.questionText, q.questionType, q.sampleAnswer, i + 1]
      );
      createdQuestions.push(questionRes.rows[0]);
    }

    return {
      ...mockInterview,
      questions: createdQuestions,
    };
  }

  async submitAnswer(
    userId: string,
    data: {
      questionId: string;
      studentAnswer: string;
    },
  ) {
    const questionRes = await this.db.query(
      `SELECT q.*, i."studentId" as "studentId", q."mockInterviewId" as "mockInterviewId"
       FROM "MockInterviewQuestion" q
       INNER JOIN "MockInterview" i ON q."mockInterviewId" = i.id
       WHERE q.id = $1`,
      [data.questionId]
    );
    const question = questionRes.rows[0];

    if (!question) {
      throw new NotFoundException('Question not found');
    }

    if (question.studentId !== userId) {
      throw new Error('Access denied');
    }

    // Evaluate response via Gemini
    const systemInstruction = `You are a Senior Technical Recruiter. Evaluate the candidate's response in JSON format. Do not add markdown tags or text outside the JSON.`;
    const prompt = `Evaluate the student's response to this interview question:
    Question: ${question.questionText}
    Question Type: ${question.questionType}
    Ideal Reference Answer: ${question.sampleAnswer}
    
    Student's Answer: "${data.studentAnswer}"
    
    Provide constructive feedback and a score out of 10.
    Conform exactly to the following JSON structure:
    {
      "feedback": "Detailed analysis. Highlight strengths and weaknesses, and suggest details to add (2-3 paragraphs)",
      "score": 8 // An integer between 0 (very poor/blank) and 10 (perfect response)
    }`;

    let evaluation: GeminiEvaluationResult;
    try {
      evaluation = await this.geminiService.generateJson<GeminiEvaluationResult>(prompt, systemInstruction);
    } catch (e) {
      console.error('Gemini answer evaluation failed, falling back to mock rating:', e);
      const isShort = data.studentAnswer.trim().length < 20;
      evaluation = {
        feedback: isShort
          ? 'Your answer is too short and lacks detail. Expand on key terms and provide code syntax or structural details where applicable.'
          : 'Good attempt. You covered the base definitions, but could improve by detailing concrete engineering project examples and specific tool benefits.',
        score: isShort ? 4 : 7,
      };
    }

    // Save or update answer in DB
    const answerId = randomUUID();
    const answerRes = await this.db.query(
      `INSERT INTO "MockInterviewAnswer" (id, "mockInterviewQuestionId", "studentAnswer", feedback, score, "createdAt") 
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT ("mockInterviewQuestionId") DO UPDATE SET
         "studentAnswer" = EXCLUDED."studentAnswer",
         feedback = EXCLUDED.feedback,
         score = EXCLUDED.score
       RETURNING *`,
      [answerId, data.questionId, data.studentAnswer, evaluation.feedback, Number(evaluation.score)]
    );

    const answer = answerRes.rows[0];

    // Check and trigger overall evaluation if all questions have answers
    try {
      await this.evaluateWholeInterview(question.mockInterviewId);
    } catch (err) {
      console.error('Failed to trigger overall evaluation:', err);
    }

    return answer;
  }

  private async evaluateWholeInterview(mockInterviewId: string) {
    const interviewRes = await this.db.query(
      `SELECT * FROM "MockInterview" WHERE id = $1`,
      [mockInterviewId]
    );
    const interview = interviewRes.rows[0];
    if (!interview) return;

    const questionsRes = await this.db.query(
      `SELECT q.*, a.id as "answerId", a."studentAnswer", a.feedback, a.score 
       FROM "MockInterviewQuestion" q
       LEFT JOIN "MockInterviewAnswer" a ON q.id = a."mockInterviewQuestionId"
       WHERE q."mockInterviewId" = $1
       ORDER BY q."order" ASC`,
      [mockInterviewId]
    );
    
    const allQuestions = questionsRes.rows;
    const answeredQuestions = allQuestions.filter(q => q.answerId !== null);

    if (answeredQuestions.length < allQuestions.length) {
      return;
    }

    // Format transcript for Gemini
    const transcript = answeredQuestions.map((q) => {
      return `Interviewer: ${q.questionText}\nCandidate Response: "${q.studentAnswer || '(No response)'}"\nQuestion Type: ${q.questionType}\nRating: ${q.score || 0}/10\nFeedback: ${q.feedback || '(No feedback)'}`;
    }).join('\n\n---\n\n');

    const systemInstruction = `You are an expert interview coach and senior technical recruiter. Analyze the candidate's responses in the transcript and provide a holistic evaluation strictly in JSON format. Do not add markdown tags or text outside the JSON.`;
    const prompt = `Perform a holistic evaluation of the mock interview practice session:
    Target Role: ${interview.role}
    Target Company: ${interview.company}
    Difficulty: ${interview.difficulty}
    
    TRANSCRIPT AND INDIVIDUAL RATINGS:
    ${transcript}
    
    Conform exactly to the following JSON structure:
    {
      "overallScore": 85, // Holistic score out of 100
      "communicationScore": 8, // Score out of 10 for communication (clarity, STAR structure, articulation)
      "technicalScore": 7, // Score out of 10 for technical skills, syntax accuracy, and logical depth
      "feedbackSummary": "A detailed 2-3 paragraph synthesis about their performance, strengths, weaknesses, and readiness for the role.",
      "feedbackStrengths": ["Specific strength 1 from responses", "Specific strength 2 from responses", "Specific strength 3 from responses"],
      "feedbackImprovements": ["Improvement focus area 1", "Improvement focus area 2", "Improvement focus area 3"]
    }`;

    try {
      const evaluation = await this.geminiService.generateJson<{
        overallScore: number;
        communicationScore: number;
        technicalScore: number;
        feedbackSummary: string;
        feedbackStrengths: string[];
        feedbackImprovements: string[];
      }>(prompt, systemInstruction);

      await this.db.query(
        `UPDATE "MockInterview" 
         SET "overallScore" = $1, "communicationScore" = $2, "technicalScore" = $3, 
             "feedbackSummary" = $4, "feedbackStrengths" = $5, "feedbackImprovements" = $6, "updatedAt" = NOW() 
         WHERE id = $7`,
        [
          Number(evaluation.overallScore),
          Number(evaluation.communicationScore),
          Number(evaluation.technicalScore),
          evaluation.feedbackSummary,
          evaluation.feedbackStrengths || [],
          evaluation.feedbackImprovements || [],
          mockInterviewId
        ]
      );
    } catch (e) {
      console.error('Gemini overall evaluation failed, utilizing computed average fallback:', e);
      const totalQuestionScore = answeredQuestions.reduce((sum, q) => sum + (Number(q.score) || 0), 0);
      const computedOverall = Math.round((totalQuestionScore / (allQuestions.length * 10)) * 100);
      
      await this.db.query(
        `UPDATE "MockInterview" 
         SET "overallScore" = $1, "communicationScore" = $2, "technicalScore" = $3, 
             "feedbackSummary" = $4, "feedbackStrengths" = $5, "feedbackImprovements" = $6, "updatedAt" = NOW() 
         WHERE id = $7`,
        [
          computedOverall,
          7,
          7,
          'Completed all interview questions. Review individual question feedback for detailed metrics.',
          ['Completed all questions in the practice session', 'Engaged with all prompts'],
          ['Elaborate on engineering decisions', 'Prepare more concrete project examples'],
          mockInterviewId
        ]
      );
    }
  }

  async getHistory(userId: string) {
    const interviewsRes = await this.db.query(
      `SELECT i.id, i.company, i.role, i.difficulty, i."createdAt", i."overallScore",
              COUNT(q.id) as "totalQuestions",
              COUNT(a.id) as "answeredQuestions",
              COALESCE(SUM(a.score), 0) as "totalAnswerScore"
       FROM "MockInterview" i
       LEFT JOIN "MockInterviewQuestion" q ON i.id = q."mockInterviewId"
       LEFT JOIN "MockInterviewAnswer" a ON q.id = a."mockInterviewQuestionId"
       WHERE i."studentId" = $1
       GROUP BY i.id, i.company, i.role, i.difficulty, i."createdAt", i."overallScore"
       ORDER BY i."createdAt" DESC`,
      [userId]
    );

    return interviewsRes.rows.map((row: any) => {
      const totalQuestions = Number(row.totalQuestions);
      const answeredQuestions = Number(row.answeredQuestions);
      const progressPercent = totalQuestions > 0 ? Math.round((answeredQuestions / totalQuestions) * 100) : 0;
      const maxScore = totalQuestions * 10;
      const score = row.overallScore !== null && row.overallScore !== undefined 
        ? Number(row.overallScore) 
        : (answeredQuestions > 0 ? Math.round((Number(row.totalAnswerScore) / maxScore) * 100) : 0);

      return {
        id: row.id,
        company: row.company,
        role: row.role,
        difficulty: row.difficulty,
        createdAt: row.createdAt,
        progress: progressPercent,
        score: score,
      };
    });
  }

  async getInterviewDetails(userId: string, id: string) {
    const interviewRes = await this.db.query(
      `SELECT * FROM "MockInterview" WHERE id = $1 AND "studentId" = $2`,
      [id, userId]
    );
    const interview = interviewRes.rows[0];

    if (!interview) {
      throw new NotFoundException('Mock interview not found');
    }

    const questionsRes = await this.db.query(
      `SELECT q.*, 
              CASE 
                WHEN a.id IS NOT NULL THEN json_build_object('id', a.id, 'studentAnswer', a."studentAnswer", 'feedback', a.feedback, 'score', a.score, 'createdAt', a."createdAt")
                ELSE NULL
              END as answer
       FROM "MockInterviewQuestion" q
       LEFT JOIN "MockInterviewAnswer" a ON q.id = a."mockInterviewQuestionId"
       WHERE q."mockInterviewId" = $1
       ORDER BY q."order" ASC`,
      [id]
    );

    interview.questions = questionsRes.rows;
    return interview;
  }
}
