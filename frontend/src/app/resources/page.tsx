'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import API from '@/lib/api';
import { 
  BookOpen, 
  Search, 
  Upload, 
  Bookmark, 
  Plus, 
  FileText, 
  ExternalLink, 
  X, 
  Tag, 
  Info,
  Calendar,
  Link2,
  FileUp,
  CornerDownRight
} from 'lucide-react';

interface Resource {
  id: string;
  title: string;
  description: string;
  subject: string;
  semester: number;
  tags: string[];
  fileUrl: string;
  fileType: string;
  summary: string | null;
  isPlacement: boolean;
  relevanceScore?: number;
  matchedChunk?: string;
  uploadedBy: { name: string };
}

export default function Resources() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'academic' | 'placement' | 'bookmarks'>('academic');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);

  // Form states
  const [uploadForm, setUploadForm] = useState({
    title: '',
    description: '',
    subject: '',
    semester: '1',
    tags: '',
    fileType: 'PDF',
    fileUrl: '',
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);

  // Queries
  const { data: resources = [], isLoading } = useQuery<Resource[]>({
    queryKey: ['resources', tab, isSearching ? searchQuery : ''],
    queryFn: async () => {
      if (tab === 'bookmarks') {
        const res = await API.get('/resources/bookmarks');
        return res.data;
      }
      if (isSearching && searchQuery.trim().length > 0) {
        const res = await API.get('/resources/search', {
          params: {
            q: searchQuery,
            isPlacement: tab === 'placement',
          },
        });
        return res.data;
      }
      const res = await API.get('/resources', {
        params: {
          isPlacement: tab === 'placement',
        },
      });
      return res.data;
    },
  });

  // Toggle Bookmark mutation
  const bookmarkMutation = useMutation({
    mutationFn: async (id: string) => {
      await API.post(`/resources/${id}/bookmark`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resources'] });
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearching(true);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setIsSearching(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError('');
    setUploading(true);

    if (uploadForm.fileType !== 'LINK' && !selectedFile) {
      setUploadError('Please select a local file to upload.');
      setUploading(false);
      return;
    }

    try {
      const formData = new FormData();
      formData.append('title', uploadForm.title);
      formData.append('description', uploadForm.description);
      formData.append('subject', uploadForm.subject);
      formData.append('semester', uploadForm.semester);
      formData.append('tags', uploadForm.tags);
      formData.append('fileType', uploadForm.fileType);
      formData.append('isPlacement', tab === 'placement' ? 'true' : 'false');
      
      if (uploadForm.fileType === 'LINK') {
        formData.append('fileUrl', uploadForm.fileUrl);
      } else if (selectedFile) {
        formData.append('file', selectedFile);
      }

      await API.post('/resources', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setShowUploadModal(false);
      // Reset form
      setUploadForm({
        title: '',
        description: '',
        subject: '',
        semester: '1',
        tags: '',
        fileType: 'PDF',
        fileUrl: '',
      });
      setSelectedFile(null);
      queryClient.invalidateQueries({ queryKey: ['resources'] });
    } catch (err: any) {
      setUploadError(err.response?.data?.message || 'Failed to upload resource.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      {/* Header with Upload Trigger */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/50 dark:border-slate-850 pb-3">
        <div>
          <h1 className="text-2xl font-black text-slate-850 dark:text-white tracking-tight">Resource Discovery</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Access study folders, notes, and placement materials shared by peers
          </p>
        </div>
        <button
          onClick={() => setShowUploadModal(true)}
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition"
        >
          <Plus className="h-4 w-4 mr-1" />
          <span>Upload Material</span>
        </button>
      </div>

      {/* Tabs & Search controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-[#111827] p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-850/80 shadow-2xs">
        {/* Modern tabs */}
        <div className="flex space-x-1 bg-slate-50 dark:bg-slate-900/60 p-0.5 rounded-lg w-fit border border-slate-100 dark:border-slate-850">
          {(['academic', 'placement', 'bookmarks'] as const).map((t) => (
            <button
              key={t}
              onClick={() => {
                setTab(t);
                handleClearSearch();
              }}
              className={`rounded px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider transition ${
                tab === t
                  ? 'bg-white dark:bg-[#1e293b] text-indigo-600 dark:text-indigo-400 shadow-2xs border-slate-200/20 border'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {t} Materials
            </button>
          ))}
        </div>

        {tab !== 'bookmarks' && (
          <form onSubmit={handleSearch} className="flex flex-1 max-w-md items-center gap-1.5">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                placeholder="Concept search (e.g. Memory allocation OS)..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-800 pl-9 pr-3 py-2 text-xs font-medium focus:border-indigo-500 focus:outline-none bg-slate-50/50 dark:bg-slate-900/40 hover:bg-slate-50 dark:hover:bg-slate-900 transition"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white transition"
            >
              Search
            </button>
            {isSearching && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-2.5 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 transition"
              >
                Reset
              </button>
            )}
          </form>
        )}
      </div>

      {/* Main resource lists */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
        </div>
      ) : resources.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-250 dark:border-slate-800 bg-white dark:bg-[#111827] p-10 text-center max-w-sm mx-auto space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/20 text-indigo-500">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">No resources found</h3>
            <p className="text-[10px] text-slate-450 dark:text-slate-500 max-w-xs mx-auto leading-normal">
              {tab === 'bookmarks'
                ? 'You have not bookmarked any study materials yet.'
                : 'Upload notes or guides to share them with other students.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resources.map((res) => (
            <div
              key={res.id}
              className="premium-card flex flex-col justify-between rounded-xl p-5 relative overflow-hidden"
            >
              <div>
                {/* Badge tags */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center rounded-md bg-indigo-50 dark:bg-indigo-950/30 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-indigo-600 dark:text-indigo-400 border border-indigo-100/30 dark:border-indigo-900/40">
                      Sem {res.semester}
                    </span>
                    <span className="inline-flex items-center rounded-md bg-slate-50 dark:bg-slate-900 px-1.5 py-0.5 text-[9px] font-bold text-slate-500 dark:text-slate-450 border border-slate-150 dark:border-slate-800">
                      {res.fileType}
                    </span>
                  </div>
                  
                  <div className="flex items-center space-x-1.5">
                    {res.relevanceScore !== undefined && (
                      <span className="text-[9px] font-extrabold text-emerald-600 dark:text-emerald-450 bg-emerald-50 dark:bg-emerald-950/20 px-1.5 py-0.5 rounded border border-emerald-100 dark:border-emerald-900/40">
                        {res.relevanceScore}% Match
                      </span>
                    )}

                    <button
                      onClick={() => bookmarkMutation.mutate(res.id)}
                      className="text-slate-350 hover:text-indigo-600 transition"
                    >
                      <Bookmark className={`h-4 w-4 ${tab === 'bookmarks' ? 'fill-indigo-600 text-indigo-600' : ''}`} />
                    </button>
                  </div>
                </div>

                <h3 className="text-sm font-extrabold text-slate-850 dark:text-slate-200 line-clamp-1 leading-snug">{res.title}</h3>
                <p className="mt-0.5 text-[10px] text-slate-400 dark:text-slate-500 font-bold">{res.subject}</p>

                <p className="mt-2.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2">{res.description}</p>

                {res.summary && (
                  <div className="mt-3 rounded-lg bg-indigo-50/20 dark:bg-indigo-950/10 p-3 text-xs border border-indigo-50/40 dark:border-indigo-900/30 space-y-0.5">
                    <p className="font-extrabold text-indigo-950 dark:text-indigo-350 flex items-center gap-1">
                      <Info className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                      <span>Document Key Summary</span>
                    </p>
                    <p className="text-slate-600 dark:text-slate-450 leading-relaxed italic">{res.summary}</p>
                  </div>
                )}

                {res.matchedChunk && (
                  <div className="mt-3 rounded-lg bg-emerald-50/10 dark:bg-emerald-950/10 p-2.5 text-[11px] border border-emerald-100/30 dark:border-emerald-900/30">
                    <p className="font-bold text-emerald-800 dark:text-emerald-450 flex items-center gap-1">
                      <CornerDownRight className="h-3 w-3 text-emerald-600 dark:text-emerald-450" /> Matched content snippet:
                    </p>
                    <p className="text-slate-600 dark:text-slate-450 italic line-clamp-2 leading-normal mt-0.5">...{res.matchedChunk}...</p>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-850 flex items-center justify-between">
                <div className="text-[9px] text-slate-400 dark:text-slate-500 font-bold">
                  By <span className="font-bold text-slate-600 dark:text-slate-400">{res.uploadedBy.name}</span>
                </div>
                <a
                  href={res.fileUrl.startsWith('http') ? res.fileUrl : `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}${res.fileUrl}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center space-x-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-850"
                >
                  <span>Open URL</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 dark:bg-slate-950/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-3">
              <div className="flex items-center space-x-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400">
                  <Plus className="h-4.5 w-4.5" />
                </div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Share Resource</h2>
              </div>
              <button 
                onClick={() => setShowUploadModal(false)} 
                className="text-slate-400 hover:text-slate-600 transition"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {uploadError && (
              <div className="rounded-lg bg-rose-50 dark:bg-rose-950/20 p-2.5 text-xs font-semibold text-rose-600 border border-rose-100 dark:border-rose-900">
                {uploadError}
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="space-y-3.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <div>
                <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-450 mb-1">
                  Resource Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Compiler Design Unit 1 Reference Notes"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-xs font-medium focus:border-indigo-500 focus:outline-none transition bg-slate-50/20 dark:bg-slate-900/40 text-slate-900 dark:text-slate-100"
                  value={uploadForm.title}
                  onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-450 mb-1">
                  Subject / Area
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Theoretical Computer Science"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-xs font-medium focus:border-indigo-500 focus:outline-none transition bg-slate-50/20 dark:bg-slate-900/40 text-slate-900 dark:text-slate-100"
                  value={uploadForm.subject}
                  onChange={(e) => setUploadForm({ ...uploadForm, subject: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-450 mb-1">
                    Semester
                  </label>
                  <select
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 px-2 py-2 text-xs font-medium bg-white dark:bg-[#1f2937] text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none transition"
                    value={uploadForm.semester}
                    onChange={(e) => setUploadForm({ ...uploadForm, semester: e.target.value })}
                  >
                    {Array.from({ length: 8 }, (_, i) => String(i + 1)).map((sem) => (
                      <option key={sem} value={sem}>
                        Semester {sem}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-450 mb-1">
                    Sharing Method
                  </label>
                  <select
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 px-2 py-2 text-xs font-medium bg-white dark:bg-[#1f2937] text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none transition"
                    value={uploadForm.fileType}
                    onChange={(e) => setUploadForm({ ...uploadForm, fileType: e.target.value })}
                  >
                    <option value="PDF">Local PDF File</option>
                    <option value="DOCX">Local TXT / Notes File</option>
                    <option value="LINK">External Link / Drive URL</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-450 mb-1">
                  Description
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="Summarize what this document covers..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs font-medium focus:border-indigo-500 focus:outline-none transition bg-slate-50/20 dark:bg-slate-900/40 text-slate-900 dark:text-slate-100 resize-none"
                  value={uploadForm.description}
                  onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-450 mb-1">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. paging, placement"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-xs font-medium focus:border-indigo-500 focus:outline-none transition bg-slate-50/20 dark:bg-slate-900/40 text-slate-900 dark:text-slate-100"
                  value={uploadForm.tags}
                  onChange={(e) => setUploadForm({ ...uploadForm, tags: e.target.value })}
                />
              </div>

              {uploadForm.fileType === 'LINK' ? (
                <div>
                  <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-450 mb-1 flex items-center gap-1">
                    <Link2 className="h-3 w-3 text-indigo-500" /> Link URL
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="https://drive.google.com/..."
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-xs font-medium focus:border-indigo-500 focus:outline-none transition bg-slate-50/20 dark:bg-slate-900/40 text-slate-900 dark:text-slate-100"
                    value={uploadForm.fileUrl}
                    onChange={(e) => setUploadForm({ ...uploadForm, fileUrl: e.target.value })}
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-450 mb-1 flex items-center gap-1">
                    <FileUp className="h-3 w-3 text-indigo-500" /> Upload Local Document
                  </label>
                  <div className="flex items-center justify-center w-full">
                    <label className="flex flex-col items-center justify-center w-full h-20 border border-slate-200 dark:border-slate-800 border-dashed rounded-lg cursor-pointer bg-slate-50/20 dark:bg-slate-900/20 hover:bg-slate-50/50 dark:hover:bg-slate-900/50 transition">
                      <div className="flex flex-col items-center justify-center py-3">
                        <span className="text-[10px] font-bold text-slate-550 dark:text-slate-450">
                          {selectedFile ? selectedFile.name : 'Choose File'}
                        </span>
                      </div>
                      <input 
                        type="file" 
                        required
                        className="hidden" 
                        accept={uploadForm.fileType === 'PDF' ? 'application/pdf' : '*/*'}
                        onChange={handleFileChange} 
                      />
                    </label>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={uploading}
                className="w-full flex items-center justify-center rounded-lg bg-indigo-600 hover:bg-indigo-700 py-2.5 text-xs font-semibold text-white transition disabled:opacity-50"
              >
                {uploading ? 'Processing File...' : 'Upload Resource'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
