'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import API from '@/lib/api';
import { useAuth } from '@/context/auth-context';
import {
  ArrowLeft,
  MessageCircle,
  Clock,
  UserPlus,
  UserCheck,
  CornerDownRight,
  Send,
  Lock,
  X,
  Plus,
} from 'lucide-react';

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
  isFollowingAuthor: boolean;
}

interface ThreadNode extends Thread {
  replies: ThreadNode[];
}

export default function ThreadDetail() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Target parent node for replying (null means replying to root thread question)
  const [replyTarget, setReplyTarget] = useState<{ id: string; name: string } | null>(null);

  // Form states
  const [replyContent, setReplyContent] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Fetch thread details and its complete flat list of replies
  const { data, isLoading } = useQuery<{ thread: Thread; replies: Thread[] }>({
    queryKey: ['thread-detail', id],
    queryFn: async () => {
      const res = await API.get(`/discussion/${id}`);
      return res.data;
    },
  });

  // Follow/Unfollow Mutation
  const followMutation = useMutation({
    mutationFn: async (authorId: string) => {
      await API.post(`/discussion/follow/${authorId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['thread-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['threads'] });
    },
  });

  // Post Reply Mutation
  const replyMutation = useMutation({
    mutationFn: async (payload: { content: string; parentId: string; isAnonymous: boolean }) => {
      return API.post('/discussion', payload);
    },
    onSuccess: () => {
      setReplyContent('');
      setReplyTarget(null);
      queryClient.invalidateQueries({ queryKey: ['thread-detail', id] });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-xl text-center py-12 space-y-4">
        <p className="text-sm font-bold text-slate-500">Thread not found or deleted.</p>
        <button
          onClick={() => router.push('/discussion')}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
        >
          Back to Discussions
        </button>
      </div>
    );
  }

  const { thread, replies } = data;

  // Build the hierarchical tree in-memory
  const buildTree = (nodes: Thread[], rootId: string): ThreadNode[] => {
    const map = new Map<string, ThreadNode>();
    const roots: ThreadNode[] = [];

    // Prepopulate map with children placeholders
    nodes.forEach((n) => {
      map.set(n.id, { ...n, replies: [] });
    });

    nodes.forEach((n) => {
      const node = map.get(n.id)!;
      if (n.parentId && n.parentId !== rootId && map.has(n.parentId)) {
        map.get(n.parentId)!.replies.push(node);
      } else {
        roots.push(node);
      }
    });

    return roots;
  };

  const treeReplies = buildTree(replies, thread.id);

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

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!replyContent.trim()) return;

    setSubmitting(true);
    try {
      const parentId = replyTarget ? replyTarget.id : thread.id;
      await replyMutation.mutateAsync({
        content: replyContent,
        parentId,
        isAnonymous,
      });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to post reply.');
    } finally {
      setSubmitting(false);
    }
  };

  // Recursive Reply Node Renderer
  const renderReplyNode = (node: ThreadNode, depth = 0) => {
    const isOwnNode = user && node.authorId === user.id;
    const dateStr = new Date(node.createdAt).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    // Cap horizontal line indentation to 5 levels to avoid off-screen overflow
    const capDepth = Math.min(depth, 5);

    return (
      <div key={node.id} className="relative mt-4">
        {/* Thread connecting line (only rendered if there is depth) */}
        {capDepth > 0 && (
          <div
            className="absolute bg-slate-200 dark:bg-slate-800"
            style={{
              left: `-${capDepth * 16}px`,
              top: '-16px',
              bottom: '50%',
              width: '1.5px',
            }}
          />
        )}
        {capDepth > 0 && (
          <div
            className="absolute bg-slate-200 dark:bg-slate-800"
            style={{
              left: `-${capDepth * 16}px`,
              top: '50%',
              width: `${capDepth * 16}px`,
              height: '1.5px',
            }}
          />
        )}

        <div
          className="premium-card rounded-xl p-4 space-y-2 border border-slate-200/50 dark:border-slate-850 hover:border-indigo-100/70 dark:hover:border-indigo-900/40 transition"
          style={{ marginLeft: `${capDepth * 4}px` }}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-855 pb-2">
            <div className="flex items-center space-x-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-350 font-bold text-[9px]">
                {node.isAnonymous ? '👤' : node.authorName.split(' ').map((n) => n[0]).slice(0,2).join('').toUpperCase()}
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-[10px] text-slate-800 dark:text-slate-200 leading-none">
                    {node.authorName}
                  </span>
                  {getAuthorBadge(node.authorRole)}
                </div>
                <span className="text-[8px] text-slate-400 dark:text-slate-550 font-bold mt-0.5">{dateStr}</span>
              </div>
            </div>

            {/* Follow/Unfollow & Reply buttons */}
            <div className="flex items-center space-x-2">
              {!node.isAnonymous && !isOwnNode && (
                <button
                  disabled={followMutation.isPending}
                  onClick={() => node.authorId && followMutation.mutate(node.authorId)}
                  className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-wide transition disabled:opacity-50 ${
                    node.isFollowingAuthor
                      ? 'bg-slate-100 text-indigo-600 border border-slate-200 dark:bg-slate-850 dark:border-slate-800 dark:text-indigo-400'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700'
                  }`}
                >
                  {node.isFollowingAuthor ? 'Following' : '+ Follow'}
                </button>
              )}
            </div>
          </div>

          {/* Content */}
          <p className="text-xs leading-relaxed text-slate-655 dark:text-slate-350">{node.content}</p>

          {/* Action Row */}
          <div className="flex justify-end pt-1">
            <button
              onClick={() => setReplyTarget({ id: node.id, name: node.authorName })}
              className="inline-flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 transition"
            >
              <CornerDownRight className="h-3.5 w-3.5" />
              <span>Reply</span>
            </button>
          </div>
        </div>

        {/* Render child replies */}
        {node.replies.map((reply) => renderReplyNode(reply, depth + 1))}
      </div>
    );
  };

  const rootDateStr = new Date(thread.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const isOwnRoot = user && thread.authorId === user.id;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 pb-8">
      {/* Back Button */}
      <button
        onClick={() => router.push('/discussion')}
        className="inline-flex items-center text-xs font-bold text-slate-550 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition"
      >
        <ArrowLeft className="h-4 w-4 mr-1.5" />
        <span>Back to Discussions</span>
      </button>

      {/* Root Thread Question Card */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200/60 dark:border-slate-850/80 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
        {/* Author Metadata */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-3">
          <div className="flex items-center space-x-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-350 font-black text-xs">
              {thread.isAnonymous ? '👤' : thread.authorName.split(' ').map((n) => n[0]).slice(0,2).join('').toUpperCase()}
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-xs text-slate-850 dark:text-slate-200 leading-tight">
                  {thread.authorName}
                </span>
                {getAuthorBadge(thread.authorRole)}
              </div>
              <span className="text-[9px] text-slate-455 dark:text-slate-500 font-bold mt-0.5 flex items-center gap-1">
                <Clock className="h-3 w-3 inline shrink-0" />
                Posted on {rootDateStr}
              </span>
            </div>
          </div>

          {!thread.isAnonymous && !isOwnRoot && (
            <button
              disabled={followMutation.isPending}
              onClick={() => thread.authorId && followMutation.mutate(thread.authorId)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[9px] font-extrabold uppercase tracking-widest transition border disabled:opacity-50 ${
                thread.isFollowingAuthor
                  ? 'bg-slate-50 border-slate-250 text-indigo-600 dark:bg-slate-900 dark:border-slate-800 dark:text-indigo-400'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white border-transparent'
              }`}
            >
              {thread.isFollowingAuthor ? (
                <>
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Following</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Follow Author</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Title and Detail Content */}
        <div className="space-y-2">
          <span className="inline-flex items-center rounded bg-indigo-50 dark:bg-indigo-950/20 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 border border-indigo-100/30">
            {thread.category}
          </span>
          <h1 className="text-base sm:text-lg font-black text-slate-855 dark:text-white leading-tight">
            {thread.title}
          </h1>
          <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-350 whitespace-pre-wrap">
            {thread.content}
          </p>
        </div>
      </div>

      {/* Discussion Replies Tree Header */}
      <div className="pt-2">
        <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-455 dark:text-slate-500 flex items-center gap-1.5">
          <MessageCircle className="h-4 w-4 text-indigo-500" />
          <span>Responses Tree ({replies.length})</span>
        </h3>
      </div>

      {/* Indented Replies Section */}
      {replies.length === 0 ? (
        <div className="bg-slate-50/50 dark:bg-slate-900/10 rounded-xl p-8 border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs font-bold text-slate-400">
          No replies yet. Be the first one to start the conversation!
        </div>
      ) : (
        <div className="space-y-4 pl-4 border-l border-slate-200/60 dark:border-slate-800/80">
          {treeReplies.map((reply) => renderReplyNode(reply))}
        </div>
      )}

      {/* Sticky Bottom Reply Editor Box */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200/60 dark:border-slate-850/80 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3.5">
        {error && (
          <div className="rounded-lg bg-rose-50 dark:bg-rose-955/20 p-2.5 text-xs font-semibold text-rose-650 border border-rose-100">
            {error}
          </div>
        )}

        {replyTarget && (
          <div className="rounded-lg bg-indigo-50/50 dark:bg-indigo-950/20 p-2 flex items-center justify-between text-[10px] font-bold text-indigo-650 dark:text-indigo-400 border border-indigo-100/30">
            <span className="flex items-center gap-1">
              <CornerDownRight className="h-3.5 w-3.5 text-indigo-500" />
              Replying to <span className="font-black">@{replyTarget.name}</span>'s reply
            </span>
            <button
              onClick={() => setReplyTarget(null)}
              className="text-slate-400 hover:text-slate-655"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <form onSubmit={handleReplySubmit} className="space-y-3 text-xs font-semibold text-slate-500 dark:text-slate-450">
          <div>
            <textarea
              required
              rows={3}
              placeholder={
                replyTarget
                  ? `Write your reply to @${replyTarget.name}...`
                  : 'Share your advice, answers, or comments to this question...'
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-3 text-xs font-medium focus:border-indigo-500 focus:outline-none transition bg-slate-50/20 dark:bg-slate-900/40 text-slate-900 dark:text-slate-100 resize-none"
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            {/* Toggle Anonymous */}
            <label className="inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
              />
              <div className="relative w-8 h-4.5 bg-slate-200 peer-focus:outline-none rounded-full dark:bg-slate-700 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all dark:border-gray-650 peer-checked:bg-indigo-600"></div>
              <span className="ml-2 text-[10px] font-bold text-slate-600 dark:text-slate-350 flex items-center gap-1">
                {isAnonymous && <Lock className="h-3 w-3 text-indigo-500" />}
                <span>Reply Anonymously</span>
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting || !replyContent.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-4.5 py-2 text-xs font-bold text-white shadow-xs transition disabled:opacity-50"
            >
              {submitting ? 'Posting...' : 'Send Reply'}
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
