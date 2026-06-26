'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import API from '@/lib/api';
import { 
  MessageSquare, 
  Plus, 
  Search, 
  ChevronRight, 
  X, 
  Loader2, 
  BookOpen, 
  AlertCircle, 
  HelpCircle,
  Award,
  Calendar,
  Layers,
  ArrowUpRight,
  Info
} from 'lucide-react';

interface Interview {
  id: string;
  companyName: string;
  role: string;
  difficulty: string;
  createdAt: string;
  summary: string | null;
  student: { name: string };
}

interface InterviewDetail extends Interview {
  experience: string;
  questionsAsked: string;
  keyTopics: string[];
  faq: { question: string; answer: string }[] | null;
  tags: string[];
  similar: {
    id: string;
    companyName: string;
    role: string;
    difficulty: string;
    summary: string | null;
    similarity: number;
  }[];
}

export default function InterviewExperiences() {
  const queryClient = useQueryClient();
  const [filterCompany, setFilterCompany] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);

  // Form states
  const [form, setForm] = useState({
    companyName: '',
    role: '',
    difficulty: 'MEDIUM',
    experience: '',
    questionsAsked: '',
  });
  const [formError, setFormError] = useState('');

  // Queries
  const { data: experiences = [], isLoading } = useQuery<Interview[]>({
    queryKey: ['interviews', filterCompany],
    queryFn: async () => {
      const res = await API.get('/interview', {
        params: filterCompany ? { company: filterCompany } : {},
      });
      return res.data;
    },
  });

  const { data: detail, isLoading: isLoadingDetail } = useQuery<InterviewDetail>({
    queryKey: ['interview-detail', selectedId],
    queryFn: async () => {
      if (!selectedId) return null;
      const res = await API.get(`/interview/${selectedId}`);
      return res.data;
    },
    enabled: !!selectedId,
  });

  // Share Mutation
  const shareMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      const res = await API.post('/interview', data);
      return res.data;
    },
    onSuccess: (newRecord) => {
      setShowShareModal(false);
      setForm({
        companyName: '',
        role: '',
        difficulty: 'MEDIUM',
        experience: '',
        questionsAsked: '',
      });
      setFormError('');
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
      setSelectedId(newRecord.id); 
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.message || 'Failed to share experience.');
    },
  });

  const handleShareSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (form.experience.length < 50) {
      setFormError('Please write a slightly more detailed experience narrative.');
      return;
    }
    shareMutation.mutate(form);
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/50 dark:border-slate-850 pb-3">
        <div>
          <h1 className="text-2xl font-black text-slate-850 dark:text-white tracking-tight">Placement Diaries</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Read interview experiences shared by students or upload your personal entry
          </p>
        </div>
        <button
          onClick={() => setShowShareModal(true)}
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition"
        >
          <Plus className="h-4 w-4 mr-1" />
          <span>Write Entry</span>
        </button>
      </div>

      {/* Split screen content layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Left Side: Search list */}
        <div className="lg:col-span-1 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-550" />
            <input
              type="text"
              placeholder="Search company (e.g. Google)..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 pl-9 pr-3 py-2 text-xs font-semibold focus:border-indigo-500 focus:outline-none bg-white dark:bg-[#111827] shadow-3xs transition"
              value={filterCompany}
              onChange={(e) => setFilterCompany(e.target.value)}
            />
          </div>

          {/* List display */}
          {isLoading ? (
            <div className="flex justify-center py-10">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent"></div>
            </div>
          ) : experiences.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 text-center text-slate-400 font-medium">
              No interview diaries found.
            </div>
          ) : (
            <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
              {experiences.map((exp) => (
                <button
                  key={exp.id}
                  onClick={() => setSelectedId(exp.id)}
                  className={`w-full text-left rounded-xl border p-3.5 transition flex justify-between items-start ${
                    selectedId === exp.id
                      ? 'border-indigo-500 bg-indigo-50/15 dark:bg-indigo-950/20'
                      : 'border-slate-200/60 dark:border-slate-850/80 bg-white dark:bg-[#111827] hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="space-y-1 pr-3">
                    <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 line-clamp-1 leading-tight">{exp.companyName}</h3>
                    <p className="text-[10px] text-slate-450 dark:text-slate-500 font-bold line-clamp-1 leading-none">{exp.role}</p>
                    <p className="text-[9px] text-slate-400 dark:text-slate-500 font-bold pt-1">
                      By {exp.student.name} &bull; {new Date(exp.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`shrink-0 text-[8px] font-extrabold px-1.5 py-0.5 rounded border uppercase tracking-wider ${
                    exp.difficulty === 'EASY' ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/50' :
                    exp.difficulty === 'MEDIUM' ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900/50' : 'bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-455 border-rose-100 dark:border-rose-900/50'
                  }`}>
                    {exp.difficulty}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Side: Diary review */}
        <div className="lg:col-span-2">
          {!selectedId ? (
            <div className="h-60 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-500 space-y-2.5 shadow-3xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30 text-indigo-500">
                <MessageSquare className="h-5 w-5" />
              </div>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-350">Select an experience card</p>
              <p className="text-[10px] max-w-xs leading-normal text-slate-450 dark:text-slate-500">
                Click any interview record on the left to read details.
              </p>
            </div>
          ) : isLoadingDetail ? (
            <div className="h-60 bg-white dark:bg-[#111827] rounded-2xl border border-slate-100 dark:border-slate-850 shadow-3xs flex items-center justify-center">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent"></div>
            </div>
          ) : detail ? (
            <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/60 dark:border-slate-850/80 p-5 sm:p-6 shadow-xs space-y-5 max-h-[80vh] overflow-y-auto animate-fade-in text-xs font-semibold text-slate-600 dark:text-slate-400">
              {/* Card header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-3.5 gap-4">
                <div>
                  <h2 className="text-lg font-black text-slate-850 dark:text-white tracking-tight">{detail.companyName}</h2>
                  <p className="text-xs text-slate-450 dark:text-slate-500 font-bold mt-0.5">{detail.role}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <span className={`text-[8px] font-extrabold px-2.5 py-0.5 rounded border uppercase tracking-wider ${
                    detail.difficulty === 'EASY' ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/50' :
                    detail.difficulty === 'MEDIUM' ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900/50' : 'bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-455 border-rose-100 dark:border-rose-900/50'
                  }`}>
                    {detail.difficulty} Difficulty
                  </span>
                </div>
              </div>

              {/* Summary box */}
              {detail.summary && (
                <div className="rounded-xl bg-indigo-50/20 dark:bg-indigo-950/15 p-4 border border-indigo-50/40 dark:border-indigo-900/30 space-y-1">
                  <h3 className="text-[9px] font-extrabold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                    <Info className="h-3.5 w-3.5" />
                    <span>Experience Summary</span>
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-350 font-medium italic">{detail.summary}</p>
                </div>
              )}

              {/* Candidate Experience Narrative */}
              <div className="space-y-2">
                <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                  <Layers className="h-4 w-4 text-slate-400" />
                  <span>Timeline & Rounds</span>
                </h3>
                <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400 whitespace-pre-line bg-slate-50/45 dark:bg-slate-900/30 p-4 rounded-xl border border-slate-100 dark:border-slate-850">
                  {detail.experience}
                </p>
              </div>

              {/* Questions asked */}
              <div className="space-y-2">
                <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                  <Award className="h-4 w-4 text-slate-400" />
                  <span>Questions Asked</span>
                </h3>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-300 p-4 border border-slate-200 dark:border-slate-800 text-[11px] leading-relaxed font-mono whitespace-pre-line">
                  {detail.questionsAsked}
                </div>
              </div>

              {/* FAQs */}
              {detail.faq && detail.faq.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200">Interview Q&As Guide</h3>
                  <div className="space-y-2">
                    {detail.faq.map((f, i) => (
                      <div key={i} className="rounded-xl border border-slate-150 dark:border-slate-850 p-4 space-y-1.5 bg-slate-50/30 dark:bg-slate-900/10">
                        <p className="text-[11px] font-bold text-slate-800 dark:text-slate-250 flex items-start">
                          <HelpCircle className="h-4 w-4 text-indigo-600 mr-2 mt-0.5 shrink-0" />
                          <span>{f.question}</span>
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-450 pl-6 leading-relaxed font-medium">{f.answer}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Similar experiences */}
              {detail.similar && detail.similar.length > 0 && (
                <div className="border-t border-slate-100 dark:border-slate-850 pt-5 space-y-3.5">
                  <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <BookOpen className="h-4.5 w-4.5 text-indigo-600" /> 
                    <span>Similar Experiences</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {detail.similar.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => setSelectedId(s.id)}
                        className="rounded-xl border border-slate-200/60 dark:border-slate-850/80 p-3 text-left hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs transition bg-white dark:bg-slate-900 flex flex-col justify-between h-40"
                      >
                        <div className="space-y-1">
                          <div className="flex justify-between items-center text-[8px] font-extrabold text-indigo-600 dark:text-indigo-400">
                            <span className="truncate max-w-[70px]">{s.companyName}</span>
                            <span className="text-emerald-655 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 px-1 py-0.2 rounded border border-emerald-100 dark:border-emerald-900/40">{s.similarity}% Match</span>
                          </div>
                          <p className="text-[9px] font-bold text-slate-800 dark:text-slate-250 line-clamp-1 mt-0.5">{s.role}</p>
                          <p className="text-[9px] text-slate-400 dark:text-slate-500 font-bold line-clamp-2 mt-0.5 leading-normal">{s.summary}</p>
                        </div>
                        <span className="text-[8px] font-extrabold text-indigo-600 dark:text-indigo-400 mt-2 block self-end flex items-center gap-0.5">
                          <span>View Entry</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 dark:bg-slate-950/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-850 bg-white dark:bg-[#111827] p-5 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-3">
              <div className="flex items-center space-x-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400">
                  <Plus className="h-4.5 w-4.5" />
                </div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Share Experience</h2>
              </div>
              <button 
                onClick={() => setShowShareModal(false)} 
                className="text-slate-400 hover:text-slate-600 transition"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {formError && (
              <div className="rounded-lg bg-rose-50 dark:bg-rose-950/20 p-2.5 text-xs font-semibold text-rose-605 border border-rose-100 dark:border-rose-900">
                {formError}
              </div>
            )}

            <form onSubmit={handleShareSubmit} className="space-y-3.5 text-xs font-semibold text-slate-550 dark:text-slate-400">
              <div>
                <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-450 mb-1">
                  Company Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Google, Microsoft"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-xs font-medium focus:border-indigo-500 focus:outline-none transition bg-slate-50/20 dark:bg-slate-900/40 text-slate-900 dark:text-slate-100"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-450 mb-1">
                    Role / Position
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Developer Intern"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-xs font-medium focus:border-indigo-500 focus:outline-none transition bg-slate-50/20 dark:bg-slate-900/40 text-slate-900 dark:text-slate-100"
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-450 mb-1">
                    Difficulty Level
                  </label>
                  <select
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 px-2 py-2 text-xs font-medium bg-white dark:bg-[#1f2937] text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none transition"
                    value={form.difficulty}
                    onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                  >
                    <option value="EASY">Easy</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HARD">Hard</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-450 mb-1">
                  Questions Asked
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Paste or list questions from Coding Rounds, Technical Rounds..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs font-medium focus:border-indigo-500 focus:outline-none transition bg-slate-50/20 dark:bg-slate-900/40 text-slate-900 dark:text-slate-100 resize-none font-mono"
                  value={form.questionsAsked}
                  onChange={(e) => setForm({ ...form, questionsAsked: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-450 mb-1">
                  Journey Narrative (min 50 chars)
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Detail round formats, preparation tips, and overall journey..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs font-medium focus:border-indigo-500 focus:outline-none transition bg-slate-50/20 dark:bg-slate-900/40 text-slate-900 dark:text-slate-100 resize-none"
                  value={form.experience}
                  onChange={(e) => setForm({ ...form, experience: e.target.value })}
                />
              </div>

              <button
                type="submit"
                disabled={shareMutation.isPending}
                className="w-full flex items-center justify-center rounded-lg bg-indigo-600 hover:bg-indigo-700 py-2.5 text-xs font-semibold text-white transition disabled:opacity-50"
              >
                {shareMutation.isPending ? 'Publishing Entry...' : 'Publish Entry'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
