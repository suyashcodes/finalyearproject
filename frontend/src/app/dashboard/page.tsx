'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import API from '@/lib/api';
import Link from 'next/link';
import { 
  Compass, 
  BookOpen, 
  MessageSquare, 
  FileText, 
  ChevronRight, 
  Award, 
  Star, 
  ArrowRight,
  TrendingUp,
  GraduationCap
} from 'lucide-react';

interface Resource {
  id: string;
  title: string;
  subject: string;
  semester: number;
  fileUrl: string;
  fileType: string;
  uploadedBy: { name: string };
}

interface Interview {
  id: string;
  companyName: string;
  role: string;
  difficulty: string;
  student: { name: string };
}

interface DashboardData {
  welcome: {
    name: string;
    department: string;
    year: number;
    skills: string[];
  };
  resumeStatus: {
    uploaded: boolean;
    score: number;
    date: string | null;
  };
  recentUploads: Resource[];
  recentInterviews: Interview[];
  recommendedResources: Resource[];
  aiSuggestions: string;
}

export default function Dashboard() {
  const { data, isLoading, error } = useQuery<DashboardData>({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const res = await API.get('/dashboard');
      return res.data;
    },
  });

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center py-16 bg-slate-50/10 dark:bg-slate-900/10">
        <div className="text-center space-y-3">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent shadow-xs"></div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Loading placement data...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-5xl py-12 text-center space-y-3">
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-rose-50 dark:bg-rose-950/20 text-rose-500 border border-rose-100 dark:border-rose-900">
          <span className="font-bold">!</span>
        </div>
        <p className="text-rose-600 dark:text-rose-450 text-xs font-bold">Failed to load dashboard data. Please try again later.</p>
      </div>
    );
  }

  const { welcome, resumeStatus, recentInterviews, recommendedResources, aiSuggestions } = data;

  // Circle path math for SVG gauge
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - ((resumeStatus?.score || 0) / 100) * circumference;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      
      {/* 1. WELCOME CARD (Clean Slate styling, no bubbles/sparkles) */}
      <div className="rounded-2xl bg-slate-900 dark:bg-slate-950 px-5 py-6 text-white border border-slate-800 dark:border-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-sm">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500/10 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-300 border border-indigo-500/20 uppercase tracking-wider">
            Student Overview
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Welcome, <span className="text-indigo-400">{welcome.name}</span>!
            </h1>
            <p className="text-xs text-slate-400 font-medium">
              {welcome.department} &bull; Year {welcome.year} student
            </p>
          </div>
          
          {welcome.skills.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1 max-w-xl">
              {welcome.skills.slice(0, 8).map((skill) => (
                <span
                  key={skill}
                  className="rounded-md bg-slate-800/80 px-2 py-0.5 text-[10px] font-bold text-indigo-300 border border-slate-700/30"
                >
                  {skill}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="shrink-0">
          <Link
            href="/profile"
            className="inline-flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-750 px-4 py-2 text-xs font-bold text-white border border-slate-700 transition"
          >
            <span>Settings</span>
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* 2. MAIN GRID (Compact spacing) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Placement Guidance Panel */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200/60 dark:border-slate-850/80 bg-white dark:bg-[#111827] p-5 shadow-xs flex flex-col justify-between">
          <div className="space-y-3.5">
            <div className="flex items-center space-x-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60 text-indigo-600 dark:text-indigo-500">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-100">Placement Advisory Desk</h2>
                <p className="text-[10px] text-slate-400 dark:text-slate-500">Constructive feedback based on profile settings</p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50/50 dark:bg-slate-900/30 p-4 border border-slate-150 dark:border-slate-850">
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 font-medium italic">
                &ldquo;{aiSuggestions}&rdquo;
              </p>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-850 flex flex-wrap gap-4">
            <Link 
              href="/mock" 
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center transition"
            >
              <span>Practice Mock Interview</span>
              <ChevronRight className="h-3.5 w-3.5 ml-0.5" />
            </Link>
            <Link 
              href="/resume" 
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center transition"
            >
              <span>Verify Resume</span>
              <ChevronRight className="h-3.5 w-3.5 ml-0.5" />
            </Link>
          </div>
        </div>

        {/* Resume Index Radial Gauge */}
        <div className="rounded-2xl border border-slate-200/60 dark:border-slate-850/80 bg-white dark:bg-[#111827] p-5 shadow-xs flex flex-col items-center justify-center text-center">
          <h2 className="text-[10px] font-extrabold text-slate-450 dark:text-slate-500 uppercase tracking-widest mb-3">Resume Scorecard</h2>
          
          {resumeStatus.uploaded ? (
            <div className="space-y-3 w-full">
              {/* Circular SVG Gauge */}
              <div className="relative flex items-center justify-center h-24 w-24 mx-auto">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    className="text-slate-100 dark:text-slate-800"
                    strokeWidth="8"
                    stroke="currentColor"
                    fill="transparent"
                    r={radius}
                    cx="50"
                    cy="50"
                  />
                  <circle
                    className="text-indigo-600 dark:text-indigo-500"
                    strokeWidth="8"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="transparent"
                    r={radius}
                    cx="50"
                    cy="50"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-black text-slate-850 dark:text-white tracking-tighter">{resumeStatus.score}</span>
                  <span className="text-[8px] font-extrabold text-slate-400 uppercase">Rating</span>
                </div>
              </div>

              <div>
                <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                  Verified {resumeStatus.date ? new Date(resumeStatus.date).toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'}) : ''}
                </p>
                <Link
                  href="/resume"
                  className="mt-2.5 inline-block rounded-lg bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/50 dark:border-slate-800 px-3 py-1.5 text-[10px] font-bold text-slate-700 dark:text-slate-300 transition"
                >
                  Analysis Report
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-3 py-2 w-full">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-slate-55 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 text-slate-400">
                <FileText className="h-5 w-5" />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-slate-855 dark:text-slate-200">No Resume Uploaded</p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 max-w-[180px] mx-auto leading-relaxed">
                  Upload your CV to verify matching skills and target positions.
                </p>
              </div>
              <Link
                href="/resume"
                className="inline-block rounded-lg bg-indigo-600 hover:bg-indigo-700 px-3 py-2 text-[10px] font-bold text-white transition"
              >
                Upload Resume
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* 3. FEEDS GRID (Compact spacing) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recommended Resources List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Star className="h-4.5 w-4.5 text-amber-500 fill-amber-400" />
              <span>Recommended Materials</span>
            </h2>
            <Link 
              href="/resources" 
              className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center"
            >
              <span>Explore All</span>
              <ChevronRight className="h-3 w-3 ml-0.5" />
            </Link>
          </div>

          <div className="space-y-2">
            {recommendedResources.slice(0, 3).map((res) => (
              <div
                key={res.id}
                className="rounded-xl border border-slate-200/60 dark:border-slate-850/80 bg-white dark:bg-[#111827] p-4 flex items-center justify-between gap-4 shadow-2xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[8px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 px-1.5 py-0.5 rounded">
                      Sem {res.semester}
                    </span>
                    <span className="text-[8px] font-extrabold uppercase tracking-wider text-slate-500 bg-slate-50 dark:bg-slate-900 px-1.5 py-0.5 rounded">
                      {res.fileType}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-850 dark:text-slate-200 line-clamp-1 leading-snug">{res.title}</h3>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold leading-none">{res.subject}</p>
                  </div>
                </div>

                <a
                  href={res.fileUrl.startsWith('http') ? res.fileUrl : `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}${res.fileUrl}`}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-indigo-500 px-3 py-2 text-[10px] font-bold text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50/20 dark:hover:bg-indigo-950/20 transition"
                >
                  Access
                </a>
              </div>
            ))}
          </div>
        </div>

        {/* Latest Placement Diaries Feed */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <TrendingUp className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
              <span>Interview Diaries</span>
            </h2>
            <Link 
              href="/interview" 
              className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center"
            >
              <span>View Experience Feed</span>
              <ChevronRight className="h-3 w-3 ml-0.5" />
            </Link>
          </div>

          <div className="space-y-2">
            {recentInterviews.slice(0, 3).map((exp) => (
              <Link
                href={`/interview`}
                key={exp.id}
                className="block rounded-xl border border-slate-200/60 dark:border-slate-850/80 bg-white dark:bg-[#111827] p-4 shadow-2xs hover:border-slate-300 dark:hover:border-slate-750 transition"
              >
                <div className="flex justify-between items-start mb-1.5 gap-4">
                  <div>
                    <h3 className="text-xs font-bold text-slate-850 dark:text-slate-200 leading-tight">
                      {exp.companyName}
                    </h3>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold leading-none mt-0.5">{exp.role}</p>
                  </div>
                  <span className={`shrink-0 text-[8px] font-extrabold px-2 py-0.5 rounded border uppercase tracking-wider ${
                    exp.difficulty === 'EASY' 
                      ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/50' 
                      : exp.difficulty === 'MEDIUM' 
                        ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900/50' 
                        : 'bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-455 border-rose-100 dark:border-rose-900/50'
                  }`}>
                    {exp.difficulty}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-850 flex items-center justify-between text-[9px] text-slate-400 dark:text-slate-500 font-bold">
                  <span>Shared by {exp.student.name}</span>
                  <span className="text-indigo-600 dark:text-indigo-400">Read entry &rarr;</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
