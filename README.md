# EduLink
### AI-Powered Campus Resource Discovery and Personalized Placement Preparation Platform

EduLink is a modern, light-themed engineering final year project designed for college students to share academic study notes, search resources using concept similarity, analyze their CVs with detailed feedback, and practice simulated mock interviews with instant grading.

---

## 🚀 Key Features
1. **Semantic Search**: Powered by `pgvector` and Gemini `text-embedding-004` to locate materials based on concept query similarity.
2. **AI Resume Analyzer**: Parses PDF CVs using Gemini 1.5 Flash to highlight strengths, improvement advice, missing skills, and calculate match percentage ratings for common job roles.
3. **AI Mock Interviews**: Select a target company, role, and difficulty level. Recruiter AI generates a custom 5-question interview session and evaluates student replies with detailed feedback and grades.
4. **Placement Diaries Feed**: Student-submitted interview logs with AI-summarized FAQs, tags, and semantic recommendations for similar interview experiences.
5. **Personalized Dashboard**: Fetches welcome widgets, recent logs, bookmarked resources, and personalized study tips tailored to student skills.

---

## 🛠 Tech Stack
- **Frontend**: Next.js App Router, TypeScript, Tailwind CSS, TanStack Query, Axios, Lucide Icons.
- **Backend**: NestJS, TypeScript, JWT auth guards, Multer file upload, pdf-parse.
- **Database**: PostgreSQL with `pgvector` extension, Prisma ORM.
- **AI Integrations**: Google Gemini API SDK (text-embedding-004, gemini-2.5-flash).

---

## 📂 Project Structure
```
/FinalYearProject
  ├── docker-compose.yml     - PostgreSQL + pgvector container config
  ├── README.md              - Project documentation
  ├── backend/               - NestJS application folder
  │   ├── prisma/            - Prisma schema & migration files
  │   ├── src/               - Backend source files (auth, resources, resume, mock, etc.)
  │   └── .env               - Backend environment variables
  └── frontend/              - Next.js application folder
      ├── src/               - Frontend source files (app views, components, services, api)
      └── package.json       - Frontend dependencies
```

---

## ⚙️ Local Development Setup

### Prerequisite
1. **NodeJS**: Version 20 or higher.
2. **PostgreSQL**: Local PostgreSQL running or Docker Desktop installed.

### Step 1: Run the Database
If you have Docker running, start the pre-configured database instance with `pgvector` pre-installed:
```bash
docker compose up -d
```
*Note: If you are running PostgreSQL locally on your system instead of Docker, ensure the `vector` extension is installed and run `CREATE EXTENSION IF NOT EXISTS vector;` in your PostgreSQL console.*

### Step 2: Configure & Start the Backend
1. Navigate to `/backend`:
   ```bash
   cd backend
   ```
2. Inspect or configure the environment variables in `/backend/.env`:
   ```env
   PORT=5000
   DATABASE_URL="postgresql://postgres:edulinkpassword@localhost:5432/edulink?schema=public"
   JWT_SECRET="edulink_jwt_secret_key_for_final_year_project_2026"
   GEMINI_API_KEY="YOUR_GEMINI_API_KEY_HERE"
   ```
3. Run the database migrations to create the tables, vector columns, and HNSW cosine similarity indexes:
   ```bash
   npx prisma db push
   ```
4. Seed the database with initial mock accounts, academic materials, and interview experiences:
   ```bash
   npx prisma db seed
   ```
5. Launch the NestJS development server:
   ```bash
   npm run start:dev
   ```
The backend will launch at: `http://localhost:5000`

### Step 3: Start the Frontend
1. Open a new terminal and navigate to `/frontend`:
   ```bash
   cd frontend
   ```
2. Launch the Next.js development server:
   ```bash
   npm run dev
   ```
The frontend portal will launch at: `http://localhost:3000`

---

## 🔑 Default Accounts (Seeded)
You can log in immediately using the pre-seeded credentials:
- **Student Account**:
  - **Email**: `student@college.edu`
  - **Password**: `student123`
- **Admin/Lecturer Account**:
  - **Email**: `admin@college.edu`
  - **Password**: `student123`
