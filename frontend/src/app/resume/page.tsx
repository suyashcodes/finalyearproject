'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import API from '@/lib/api';
import { 
  FileText, 
  Upload, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  Brain, 
  Award,
  RefreshCw,
  Trophy,
  Activity,
  ChevronRight,
  Info
} from 'lucide-react';

interface ResumeAnalysis {
  id: string;
  skills: string[];
  projects: string[];
  technologies: string[];
  strengths: string;
  weaknesses: string;
  missingSkills: string[];
  suggestions: string;
  roleMatching: Record<string, number>;
  score: number;
  resumeUrl?: string;
}

export default function ResumeAnalyzer() {
  const queryClient = useQueryClient();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState('');

  // Fetch current analysis
  const { data: analysis, isLoading, isError } = useQuery<ResumeAnalysis>({
    queryKey: ['resume-analysis'],
    queryFn: async () => {
      const res = await API.get('/resume/analysis');
      return res.data;
    },
    retry: false, // Don't keep retrying if it's 404 (means they haven't uploaded yet)
  });

  // Upload mutation
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const res = await API.post('/resume/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return res.data;
    },
    onSuccess: () => {
      setSelectedFile(null);
      setError('');
      queryClient.invalidateQueries({ queryKey: ['resume-analysis'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || 'Failed to process resume file.');
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setError('');
    }
  };

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    uploadMutation.mutate(selectedFile);
  };

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center py-20 bg-slate-50/10 dark:bg-slate-900/10">
        <div className="text-center space-y-3">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent shadow-2xs"></div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Loading analysis reports...</p>
        </div>
      </div>
    );
  }

  const showUpload = !analysis || uploadMutation.isPending;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      {/* Header */}
      <div className="border-b border-slate-200/50 dark:border-slate-850 pb-3">
        <h1 className="text-2xl font-black text-slate-850 dark:text-white tracking-tight">Resume Analyzer</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Verify resume criteria for placements and identify skills alignment parameters
        </p>
      </div>

      {/* Analysis pending status page */}
      {uploadMutation.isPending && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 text-center max-w-md mx-auto shadow-sm space-y-4">
          <div className="mx-auto flex h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent shadow-xs"></div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Analyzing Resume Document...</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500">Checking skills matrix and compiling results.</p>
          </div>
        </div>
      )}

      {/* Upload layout form */}
      {showUpload && !uploadMutation.isPending && (
        <div className="max-w-md mx-auto bg-white dark:bg-[#111827] p-5 sm:p-6 rounded-2xl border border-slate-200/60 dark:border-slate-850/80 shadow-2xs space-y-4">
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400">
              <FileText className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Upload your Resume</h3>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 max-w-xs mx-auto leading-normal">
              Upload a standard PDF resume file. Text details will be processed automatically to verify skills mapping.
            </p>
          </div>

          {error && (
            <div className="rounded-lg bg-rose-50 dark:bg-rose-950/20 p-2.5 text-xs font-semibold text-rose-605 border border-rose-100 dark:border-rose-900">
              {error}
            </div>
          )}

          <form onSubmit={handleUpload} className="space-y-4">
            <div className="flex items-center justify-center w-full">
              <label className="flex flex-col items-center justify-center w-full h-28 border border-slate-250 dark:border-slate-800 border-dashed rounded-xl cursor-pointer bg-slate-50/20 dark:bg-slate-900/10 hover:bg-slate-50 dark:hover:bg-slate-900/40 hover:border-indigo-550 transition text-center px-4 relative">
                <div className="py-4">
                  <Upload className="w-6 h-6 text-indigo-500 mx-auto mb-1" />
                  <span className="text-[11px] font-bold text-slate-650 dark:text-slate-350 block">
                    {selectedFile ? selectedFile.name : 'Select Resume File'}
                  </span>
                  <span className="text-[9px] text-slate-400 block mt-0.5">PDF format (Max 5MB)</span>
                </div>
                <input type="file" accept="application/pdf" className="hidden" onChange={handleFileChange} />
              </label>
            </div>

            <button
              type="submit"
              disabled={!selectedFile}
              className="w-full flex items-center justify-center rounded-lg bg-indigo-600 hover:bg-indigo-700 py-2.5 text-xs font-semibold text-white transition duration-150"
            >
              Analyze Resume
            </button>
          </form>
        </div>
      )}

      {/* Analysis reports details panels */}
      {analysis && !uploadMutation.isPending && (
        <div className="space-y-4 animate-fade-in text-xs font-semibold text-slate-600 dark:text-slate-400">
          {/* Top summary dashboard */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
            {/* Radial score index */}
            <div className="rounded-2xl border border-slate-200/60 dark:border-slate-850/80 bg-white dark:bg-[#111827] p-5 shadow-2xs flex flex-col items-center justify-center text-center">
              <h2 className="text-[10px] font-extrabold text-slate-450 dark:text-slate-500 uppercase tracking-wider mb-2">Resume Score</h2>
              
              <div className="relative flex items-center justify-center h-24 w-24">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    className="text-slate-100 dark:text-slate-800"
                    strokeWidth="8"
                    stroke="currentColor"
                    fill="transparent"
                    r="40"
                    cx="50"
                    cy="50"
                  />
                  <circle
                    className="text-indigo-600 dark:text-indigo-500"
                    strokeWidth="8"
                    strokeDasharray={2 * Math.PI * 40}
                    strokeDashoffset={2 * Math.PI * 40 - (analysis.score / 100) * (2 * Math.PI * 40)}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="transparent"
                    r="40"
                    cx="50"
                    cy="50"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-black text-slate-800 dark:text-white tracking-tighter">{analysis.score}</span>
                  <span className="text-[9px] font-bold text-slate-400">Rating</span>
                </div>
              </div>

              <div className="mt-3.5 flex flex-col items-center space-y-2">
                {analysis.resumeUrl && (
                  <a
                    href={analysis.resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center rounded bg-indigo-50 dark:bg-indigo-950/20 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 border border-indigo-100/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition"
                  >
                    <FileText className="mr-1 h-3 w-3" /> View Uploaded Resume
                  </a>
                )}
                <button
                  onClick={() => queryClient.setQueryData(['resume-analysis'], null)}
                  className="inline-flex items-center space-x-1 text-[10px] font-extrabold text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Re-upload CV</span>
                </button>
              </div>
            </div>

            {/* Role alignment graphs */}
            <div className="lg:col-span-3 rounded-2xl border border-slate-200/60 dark:border-slate-850/80 bg-white dark:bg-[#111827] p-5 shadow-2xs space-y-3.5">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-2">
                <div>
                  <h2 className="text-xs font-extrabold text-slate-855 dark:text-slate-200">Placement Role Fit</h2>
                  <p className="text-[9px] text-slate-400 dark:text-slate-500 font-bold leading-none mt-0.5">Estimated mapping comparison</p>
                </div>
                <Trophy className="h-4.5 w-4.5 text-indigo-500" />
              </div>
              
              <div className="space-y-2.5">
                {Object.entries(analysis.roleMatching).map(([role, pct]) => (
                  <div key={role} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-750 dark:text-slate-300">{role}</span>
                      <span className="font-extrabold text-indigo-600 dark:text-indigo-400">{pct}% Match</span>
                    </div>
                    <div className="h-2 w-full bg-slate-50 dark:bg-slate-900 rounded-full overflow-hidden border border-slate-100 dark:border-slate-800">
                      <div 
                        className="h-full bg-gradient-to-r from-indigo-500 to-cyan-500 rounded-full" 
                        style={{ width: `${pct}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Extracted details */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Skills */}
            <div className="rounded-2xl border border-slate-200/60 dark:border-slate-850/80 bg-white dark:bg-[#111827] p-4.5 shadow-2xs space-y-2.5">
              <h2 className="text-[10px] font-extrabold text-slate-450 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1 border-b border-slate-50 dark:border-slate-850 pb-1.5">
                <Award className="h-4 w-4 text-indigo-500" /> Skills Extracted
              </h2>
              <div className="flex flex-wrap gap-1">
                {analysis.skills.map((skill) => (
                  <span key={skill} className="rounded bg-indigo-50 dark:bg-indigo-950/20 px-2 py-0.5 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 border border-indigo-100/30 dark:border-indigo-900/30">
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {/* Technologies */}
            <div className="rounded-2xl border border-slate-200/60 dark:border-slate-850/80 bg-white dark:bg-[#111827] p-4.5 shadow-2xs space-y-2.5">
              <h2 className="text-[10px] font-extrabold text-slate-455 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1 border-b border-slate-50 dark:border-slate-850 pb-1.5">
                <Activity className="h-4 w-4 text-cyan-500" /> Technologies Detected
              </h2>
              <div className="flex flex-wrap gap-1">
                {analysis.technologies.map((tech) => (
                  <span key={tech} className="rounded bg-cyan-50 dark:bg-cyan-950/20 px-2 py-0.5 text-[10px] font-bold text-cyan-800 dark:text-cyan-400 border border-cyan-100/30 dark:border-cyan-900/30">
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            {/* Projects */}
            <div className="rounded-2xl border border-slate-200/60 dark:border-slate-850/80 bg-white dark:bg-[#111827] p-4.5 shadow-2xs space-y-2.5">
              <h2 className="text-[10px] font-extrabold text-slate-455 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1 border-b border-slate-50 dark:border-slate-850 pb-1.5">
                <FileText className="h-4 w-4 text-emerald-500" /> Key Projects
              </h2>
              <div className="flex flex-wrap gap-1">
                {analysis.projects.map((proj) => (
                  <span key={proj} className="rounded bg-emerald-50 dark:bg-emerald-950/20 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-450 border border-emerald-100/30 dark:border-emerald-900/30">
                    {proj}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Strengths & Weaknesses */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/60 dark:border-slate-850/80 bg-white dark:bg-[#111827] p-5 shadow-2xs space-y-2">
              <h2 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-2 border-b border-slate-50 dark:border-slate-850 pb-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                <span>Core Strengths</span>
              </h2>
              <p className="text-[11px] leading-relaxed text-slate-650 dark:text-slate-400 whitespace-pre-line pl-3 border-l border-slate-200 dark:border-slate-850">
                {analysis.strengths}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/60 dark:border-slate-850/80 bg-white dark:bg-[#111827] p-5 shadow-2xs space-y-2">
              <h2 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-2 border-b border-slate-50 dark:border-slate-850 pb-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500"></span>
                <span>Areas for Improvement</span>
              </h2>
              <p className="text-[11px] leading-relaxed text-slate-650 dark:text-slate-400 whitespace-pre-line pl-3 border-l border-slate-200 dark:border-slate-850">
                {analysis.weaknesses}
              </p>
            </div>
          </div>

          {/* Suggestions & Missing Skills */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Advice suggestions */}
            <div className="lg:col-span-2 rounded-2xl border border-slate-200/60 dark:border-slate-850/80 bg-white dark:bg-[#111827] p-5 shadow-2xs space-y-2">
              <h2 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 border-b border-slate-50 dark:border-slate-850 pb-1.5 flex items-center gap-1.5">
                <Info className="h-4 w-4 text-indigo-500" />
                <span>Preparation Checklist Suggestions</span>
              </h2>
              <div className="text-[11px] leading-relaxed text-slate-650 dark:text-slate-400 whitespace-pre-line pl-1">
                {analysis.suggestions}
              </div>
            </div>

            {/* Missing Skills */}
            <div className="rounded-2xl border border-slate-200/60 dark:border-slate-850/80 bg-white dark:bg-[#111827] p-5 shadow-2xs space-y-3">
              <h2 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 border-b border-slate-50 dark:border-slate-850 pb-1.5">
                Missing Career Skills
              </h2>
              {analysis.missingSkills.length === 0 ? (
                <div className="flex items-center space-x-2 text-emerald-650 dark:text-emerald-400 text-xs font-semibold bg-emerald-50/20 dark:bg-emerald-950/10 p-3 rounded-xl border border-emerald-100 dark:border-emerald-900/30 animate-fade-in">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Ready for applications.</span>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {analysis.missingSkills.map((skill) => (
                    <div key={skill} className="flex items-start space-x-2 text-[11px] text-slate-650 dark:text-slate-400 bg-slate-50/50 dark:bg-slate-900/30 px-3 py-2 rounded-xl border border-slate-100 dark:border-slate-850">
                      <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
                      <span className="font-bold">{skill}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
