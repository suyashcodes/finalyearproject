-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Create Enums if they do not exist
DO $$ BEGIN
  CREATE TYPE "Role" AS ENUM ('STUDENT', 'ADMIN', 'FACULTY');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'FACULTY';


DO $$ BEGIN
  CREATE TYPE "Difficulty" AS ENUM ('EASY', 'MEDIUM', 'HARD');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "ResourceType" AS ENUM ('PDF', 'DOCX', 'NOTES', 'LINK');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create Tables

CREATE TABLE IF NOT EXISTS "User" (
  "id" TEXT PRIMARY KEY,
  "email" TEXT UNIQUE NOT NULL,
  "password" TEXT, -- Nullable for Google Auth users
  "name" TEXT NOT NULL,
  "role" "Role" DEFAULT 'STUDENT',
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "StudentProfile" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT UNIQUE NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "department" TEXT NOT NULL,
  "year" INTEGER NOT NULL,
  "skills" TEXT[] DEFAULT '{}',
  "resumeUrl" TEXT,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Resource" (
  "id" TEXT PRIMARY KEY,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "semester" INTEGER NOT NULL,
  "tags" TEXT[] DEFAULT '{}',
  "fileUrl" TEXT NOT NULL,
  "fileType" "ResourceType" NOT NULL,
  "summary" TEXT,
  "isPlacement" BOOLEAN DEFAULT FALSE,
  "uploadedById" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "ResourceChunk" (
  "id" TEXT PRIMARY KEY,
  "resourceId" TEXT NOT NULL REFERENCES "Resource"("id") ON DELETE CASCADE,
  "content" TEXT NOT NULL,
  "embedding" vector(768)
);

CREATE TABLE IF NOT EXISTS "InterviewExperience" (
  "id" TEXT PRIMARY KEY,
  "studentId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "companyName" TEXT NOT NULL,
  "role" TEXT NOT NULL,
  "experience" TEXT NOT NULL,
  "difficulty" "Difficulty" NOT NULL,
  "questionsAsked" TEXT NOT NULL,
  "summary" TEXT,
  "keyTopics" TEXT[] DEFAULT '{}',
  "faq" JSONB,
  "tags" TEXT[] DEFAULT '{}',
  "embedding" vector(768),
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "ResumeAnalysis" (
  "id" TEXT PRIMARY KEY,
  "studentId" TEXT UNIQUE NOT NULL,
  "skills" TEXT[] DEFAULT '{}',
  "projects" TEXT[] DEFAULT '{}',
  "technologies" TEXT[] DEFAULT '{}',
  "strengths" TEXT NOT NULL,
  "weaknesses" TEXT NOT NULL,
  "missingSkills" TEXT[] DEFAULT '{}',
  "suggestions" TEXT NOT NULL,
  "roleMatching" JSONB NOT NULL,
  "score" INTEGER NOT NULL,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "MockInterview" (
  "id" TEXT PRIMARY KEY,
  "studentId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "company" TEXT NOT NULL,
  "role" TEXT NOT NULL,
  "difficulty" "Difficulty" NOT NULL,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  "overallScore" INTEGER,
  "communicationScore" INTEGER,
  "technicalScore" INTEGER,
  "feedbackSummary" TEXT,
  "feedbackStrengths" TEXT[] DEFAULT '{}',
  "feedbackImprovements" TEXT[] DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS "MockInterviewQuestion" (
  "id" TEXT PRIMARY KEY,
  "mockInterviewId" TEXT NOT NULL REFERENCES "MockInterview"("id") ON DELETE CASCADE,
  "questionText" TEXT NOT NULL,
  "questionType" TEXT NOT NULL,
  "sampleAnswer" TEXT,
  "order" INTEGER NOT NULL,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "MockInterviewAnswer" (
  "id" TEXT PRIMARY KEY,
  "mockInterviewQuestionId" TEXT UNIQUE NOT NULL REFERENCES "MockInterviewQuestion"("id") ON DELETE CASCADE,
  "studentAnswer" TEXT NOT NULL,
  "feedback" TEXT NOT NULL,
  "score" INTEGER NOT NULL,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Bookmark" (
  "id" TEXT PRIMARY KEY,
  "studentId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "resourceId" TEXT NOT NULL REFERENCES "Resource"("id") ON DELETE CASCADE,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("studentId", "resourceId")
);

CREATE TABLE IF NOT EXISTS "SearchHistory" (
  "id" TEXT PRIMARY KEY,
  "studentId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "query" TEXT NOT NULL,
  "queryType" TEXT NOT NULL,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Connections / Followers Table
CREATE TABLE IF NOT EXISTS "Follow" (
  "id" TEXT PRIMARY KEY,
  "followerId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "followingId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("followerId", "followingId")
);

-- Discussion Threads Table
CREATE TABLE IF NOT EXISTS "Thread" (
  "id" TEXT PRIMARY KEY,
  "authorId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "parentId" TEXT REFERENCES "Thread"("id") ON DELETE CASCADE,
  "title" TEXT,
  "content" TEXT NOT NULL,
  "isAnonymous" BOOLEAN DEFAULT FALSE,
  "category" TEXT DEFAULT 'GENERAL',
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS "idx_thread_parent" ON "Thread"("parentId");
CREATE INDEX IF NOT EXISTS "idx_thread_author" ON "Thread"("authorId");
CREATE INDEX IF NOT EXISTS "idx_follow_follower" ON "Follow"("followerId");
CREATE INDEX IF NOT EXISTS "idx_follow_following" ON "Follow"("followingId");

