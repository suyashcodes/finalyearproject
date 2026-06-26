'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import API from '@/lib/api';
import { useAuth } from '@/context/auth-context';
import {
  MessageSquare,
  Search,
  Plus,
  Users,
  UserPlus,
  UserCheck,
  Tag,
  Clock,
  MessageCircle,
  X,
  Lock,
  ArrowRight,
  Filter,
  CheckCircle,
} from 'lucide-react';

interface PreviewReply {
  id: string;
  content: string;
  isAnonymous: boolean;
  createdAt: string;
  authorName: string;
  authorRole: string;
}

interface Thread {
  id: string;
  authorId: string | null;
  parentId: string | null;
  title: string | null;
  content: string;
  isAnonymous: boolean;
  category: string;
  createdAt: string;
  updatedAt: string;
  authorName: string;
  authorRole: string;
  authorEmail: string | null;
  replyCount: number;
  isFollowingAuthor: boolean;
  previewReplies?: PreviewReply[];
}


export default function DiscussionBoard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [feedType, setFeedType] = useState<'all' | 'following'>('all');
  const [category, setCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Form states
  const [createForm, setCreateForm] = useState({
    title: '',
    content: '',
    category: 'GENERAL',
    isAnonymous: false,
  });
  const [createError, setCreateError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Get following list to quickly render connection counts/toggles
  const { data: threads = [], isLoading } = useQuery<Thread[]>({
    queryKey: ['threads', feedType, category],
    queryFn: async () => {
      const res = await API.get('/discussion', {
        params: {
          category,
          feedType,
        },
      });
      return res.data;
    },
  });

  // Follow/Unfollow Mutation
  const followMutation = useMutation({
    mutationFn: async (authorId: string) => {
      await API.post(`/discussion/follow/${authorId}`);
    },
    onSuccess: () => {
      // Invalidate both feeds
      queryClient.invalidateQueries({ queryKey: ['threads'] });
    },
  });

  // Create Thread Mutation
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    setSubmitting(true);

    if (!createForm.title.trim()) {
      setCreateError('Question Title is required.');
      setSubmitting(false);
      return;
    }
    if (!createForm.content.trim()) {
      setCreateError('Description details are required.');
      setSubmitting(false);
      return;
    }

    try {
      await API.post('/discussion', createForm);
      setShowCreateModal(false);
      // Reset form
      setCreateForm({
        title: '',
        content: '',
        category: 'GENERAL',
        isAnonymous: false,
      });
      queryClient.invalidateQueries({ queryKey: ['threads'] });
    } catch (err: any) {
      setCreateError(err.response?.data?.message || 'Failed to post question.');
    } finally {
      setSubmitting(false);
    }
  };

  const getAuthorBadge = (role: string) => {
    if (role === 'FACULTY') {
      return (
        <span className="inline-flex items-center rounded-md bg-amber-50 dark:bg-amber-950/30 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-amber-600 dark:text-amber-400 border border-amber-100/30 dark:border-amber-900/40">
          Faculty
        </span>
      );
    }
    if (role === 'ADMIN') {
      return (
        <span className="inline-flex items-center rounded-md bg-rose-50 dark:bg-rose-955/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-rose-650 dark:text-rose-400 border border-rose-100/30 dark:border-rose-900/40">
          Admin
        </span>
      );
    }
    return (
      <span className="inline-flex items-center rounded-md bg-blue-50 dark:bg-blue-955/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-blue-600 dark:text-blue-400 border border-blue-100/30 dark:border-blue-900/40">
        Student
      </span>
    );
  };

  // Filter threads by search query locally for smooth UX
  const filteredThreads = threads.filter((t) => {
    const titleMatch = t.title?.toLowerCase().includes(searchQuery.toLowerCase());
    const contentMatch = t.content.toLowerCase().includes(searchQuery.toLowerCase());
    const authorMatch = t.authorName.toLowerCase().includes(searchQuery.toLowerCase());
    return titleMatch || contentMatch || authorMatch;
  });

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/50 dark:border-slate-850 pb-3">
        <div>
          <h1 className="text-2xl font-black text-slate-850 dark:text-white tracking-tight">Q&A Discussion Forum</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ask placement queries, share study resources, and get help from seniors, peers, and faculty members
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition"
        >
          <Plus className="h-4 w-4 mr-1" />
          <span>Ask a Question</span>
        </button>
      </div>

      {/* Filter and Search controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-[#111827] p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-850/80 shadow-2xs">
        {/* Feed tabs: All vs Following */}
        <div className="flex space-x-1 bg-slate-50 dark:bg-slate-900/60 p-0.5 rounded-lg w-fit border border-slate-100 dark:border-slate-850">
          <button
            onClick={() => setFeedType('all')}
            className={`rounded px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider transition ${
              feedType === 'all'
                ? 'bg-white dark:bg-[#1e293b] text-indigo-600 dark:text-indigo-400 shadow-2xs border border-slate-200/20'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-850 dark:hover:text-slate-200'
            }`}
          >
            All Threads
          </button>
          <button
            onClick={() => setFeedType('following')}
            className={`rounded px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider transition flex items-center gap-1 ${
              feedType === 'following'
                ? 'bg-white dark:bg-[#1e293b] text-indigo-600 dark:text-indigo-400 shadow-2xs border border-slate-200/20'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-850 dark:hover:text-slate-200'
            }`}
          >
            <Users className="h-3 w-3 inline" />
            Following Feed
          </button>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5 items-center">
          {['ALL', 'GENERAL', 'PLACEMENTS', 'RESOURCES'].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-2.5 py-1 rounded-md text-[9px] font-bold uppercase tracking-wider transition border ${
                category === cat
                  ? 'bg-indigo-50 border-indigo-200 dark:bg-indigo-950/20 dark:border-indigo-900 text-indigo-600 dark:text-indigo-400 font-extrabold'
                  : 'bg-white border-slate-200 dark:bg-[#1f2937] dark:border-slate-800 text-slate-500 dark:text-slate-450 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full lg:max-w-xs">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder="Search discussion threads..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-800 pl-9 pr-3 py-2 text-xs font-medium focus:border-indigo-500 focus:outline-none bg-slate-50/50 dark:bg-slate-900/40 hover:bg-slate-50 dark:hover:bg-slate-900 transition text-slate-900 dark:text-slate-100"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Feed list */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
        </div>
      ) : filteredThreads.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-250 dark:border-slate-800 bg-white dark:bg-[#111827] p-10 text-center max-w-sm mx-auto space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/20 text-indigo-500">
            <MessageSquare className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <h3 className="text-xs font-bold text-slate-850 dark:text-slate-200">No threads found</h3>
            <p className="text-[10px] text-slate-450 dark:text-slate-500 max-w-xs mx-auto leading-normal">
              {feedType === 'following'
                ? 'Follow peers or faculty members to see their questions here.'
                : 'Be the first one to ask a query or share information!'}
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredThreads.map((thread) => {
            const dateStr = new Date(thread.createdAt).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });
            const isOwnThread = user && thread.authorId === user.id;

            return (
              <div
                key={thread.id}
                className="premium-card flex flex-col justify-between rounded-xl p-5 hover:border-indigo-200 dark:hover:border-indigo-900/60 transition group"
              >
                <div>
                  {/* Top line metadata */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-850 pb-2.5 mb-3">
                    <div className="flex items-center space-x-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-350 font-bold text-[10px]">
                        {thread.isAnonymous ? '👤' : thread.authorName.split(' ').map((n) => n[0]).slice(0,2).join('').toUpperCase()}
                      </div>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                          <span className="font-extrabold text-[11px] text-slate-850 dark:text-slate-200 leading-none">
                            {thread.authorName}
                          </span>
                          {getAuthorBadge(thread.authorRole)}
                        </div>
                        <span className="text-[9px] text-slate-450 dark:text-slate-550 mt-0.5 flex items-center gap-1 font-bold">
                          <Clock className="h-3 w-3 shrink-0" />
                          {dateStr}
                        </span>
                      </div>
                    </div>

                    {/* Follow connection trigger (hide for own threads or anonymous threads) */}
                    {!thread.isAnonymous && !isOwnThread && (
                      <button
                        disabled={followMutation.isPending}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (thread.authorId) {
                            followMutation.mutate(thread.authorId);
                          }
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[9px] font-extrabold uppercase tracking-wider transition disabled:opacity-50 ${
                          thread.isFollowingAuthor
                            ? 'bg-slate-100 hover:bg-rose-50 text-indigo-600 hover:text-rose-600 border border-slate-200 hover:border-rose-200 dark:bg-slate-850 dark:border-slate-800 dark:hover:bg-rose-950/20 dark:text-indigo-400 dark:hover:text-rose-400'
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-3xs'
                        }`}
                      >
                        {thread.isFollowingAuthor ? (
                          <>
                            <UserCheck className="h-3 w-3 shrink-0" />
                            <span>Following</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="h-3 w-3 shrink-0" />
                            <span>Follow</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Title & Body */}
                  <Link href={`/discussion/${thread.id}`} className="block focus:outline-none">
                    <h2 className="text-sm font-black text-slate-855 dark:text-white leading-tight group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition cursor-pointer">
                      {thread.title}
                    </h2>
                    <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2 cursor-pointer">
                      {thread.content}
                    </p>
                  </Link>

                  {/* Preview Replies Section */}
                  {thread.previewReplies && thread.previewReplies.filter((r) => r.id).length > 0 && (
                    <div className="mt-4 pl-3.5 border-l-2 border-slate-200 dark:border-slate-800 space-y-3 py-1 bg-slate-50/10 dark:bg-slate-900/10 rounded-r-lg">
                      {thread.previewReplies
                        .filter((r) => r.id)
                        .map((reply) => {
                          const replyDate = new Date(reply.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          });
                          return (
                            <div key={reply.id} className="text-[11px] space-y-0.5">
                              <div className="flex items-center gap-1.5">
                                <span className="font-extrabold text-[10px] text-slate-700 dark:text-slate-350">
                                  {reply.authorName}
                                </span>
                                {getAuthorBadge(reply.authorRole)}
                                <span className="text-[8px] text-slate-400 dark:text-slate-550 font-bold ml-auto shrink-0">
                                  {replyDate}
                                </span>
                              </div>
                              <p className="text-slate-550 dark:text-slate-400 font-medium leading-relaxed">
                                {reply.content}
                              </p>
                            </div>
                          );
                        })}

                      {thread.replyCount > 2 && (
                        <div className="pt-0.5">
                          <Link
                            href={`/discussion/${thread.id}`}
                            className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition"
                          >
                            <span>View all {thread.replyCount} replies</span>
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Footer details */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-850 flex items-center justify-between text-[10px] text-slate-455 dark:text-slate-500 font-bold">
                  <span className="inline-flex items-center rounded bg-slate-100 dark:bg-slate-900 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-widest text-slate-500 border border-slate-200/40 dark:border-slate-800">
                    {thread.category}
                  </span>

                  <Link
                    href={`/discussion/${thread.id}`}
                    className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 font-extrabold cursor-pointer"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>{thread.replyCount} {thread.replyCount === 1 ? 'Reply' : 'Replies'}</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-0.5 transition group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Ask Question modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 dark:bg-slate-950/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-3">
              <div className="flex items-center space-x-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400">
                  <Plus className="h-4.5 w-4.5" />
                </div>
                <h2 className="text-sm font-black text-slate-900 dark:text-white">Ask a Question</h2>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-655 transition"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {createError && (
              <div className="rounded-lg bg-rose-50 dark:bg-rose-955/20 p-2.5 text-xs font-semibold text-rose-650 border border-rose-100 dark:border-rose-900">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-3.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <div>
                <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-455 mb-1">
                  Question Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Tips for Eightfold AI technical round interview?"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-xs font-medium focus:border-indigo-500 focus:outline-none transition bg-slate-50/20 dark:bg-slate-900/40 text-slate-900 dark:text-slate-100"
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-455 mb-1">
                    Category Tag
                  </label>
                  <select
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 px-2.5 py-2 text-xs font-medium bg-white dark:bg-[#1f2937] text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none transition"
                    value={createForm.category}
                    onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                  >
                    <option value="GENERAL">General</option>
                    <option value="PLACEMENTS">Placements</option>
                    <option value="RESOURCES">Resources</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-455 mb-1">
                    Anonymity Option
                  </label>
                  <div className="flex items-center h-9">
                    <label className="inline-flex items-center cursor-pointer select-none">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={createForm.isAnonymous}
                        onChange={(e) => setCreateForm({ ...createForm, isAnonymous: e.target.checked })}
                      />
                      <div className="relative w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full dark:bg-slate-700 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-350 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-indigo-600"></div>
                      <span className="ml-2 text-xs font-bold text-slate-600 dark:text-slate-350 flex items-center gap-1">
                        {createForm.isAnonymous && <Lock className="h-3 w-3 text-indigo-500 shrink-0" />}
                        <span>Ask Anonymously</span>
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-455 mb-1">
                  Describe what you want to ask
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Provide context, details, and what resources/information you are seeking..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-850 px-3 py-2 text-xs font-medium focus:border-indigo-500 focus:outline-none transition bg-slate-50/20 dark:bg-slate-900/40 text-slate-900 dark:text-slate-100 resize-none"
                  value={createForm.content}
                  onChange={(e) => setCreateForm({ ...createForm, content: e.target.value })}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center rounded-lg bg-indigo-600 hover:bg-indigo-700 py-2.5 text-xs font-semibold text-white shadow-xs transition"
              >
                {submitting ? 'Posting Question...' : 'Post Question'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
