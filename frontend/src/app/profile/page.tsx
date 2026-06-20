'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/auth-context';
import { User, Loader2, Save, CheckCircle, Code2 } from 'lucide-react';
import API from '@/lib/api';

export default function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    role: 'STUDENT',
    department: '',
    year: 1,
    skills: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const departments = [
    'Computer Science & Engineering',
    'Information Technology',
    'Electronics & Communication Engineering',
    'Electrical & Electronics Engineering',
    'Mechanical Engineering',
    'Civil Engineering',
    'Chemical Engineering',
  ];

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name,
        role: user.role || 'STUDENT',
        department: user.profile?.department || 'Computer Science & Engineering',
        year: user.profile?.year || 1,
        skills: user.profile?.skills ? user.profile.skills.join(', ') : '',
      });
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const skillsArray = formData.skills
        ? formData.skills.split(',').map((s) => s.trim()).filter((s) => s.length > 0)
        : [];

      await API.put('/auth/profile', {
        name: formData.name,
        role: formData.role,
        department: formData.department,
        year: Number(formData.year),
        skills: skillsArray,
      });

      await refreshProfile();
      setSuccess('Profile configuration saved successfully.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update profile settings.');
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return null;
  }

  // Parse skill string into tags
  const liveSkills = formData.skills
    ? formData.skills.split(',').map((s) => s.trim()).filter((s) => s.length > 0)
    : [];

  return (
    <div className="mx-auto w-full max-w-xl py-6">
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/60 dark:border-slate-850/80 p-5 sm:p-6 shadow-2xs space-y-4 animate-fade-in text-xs font-semibold text-slate-500 dark:text-slate-400">
        
        {/* Header */}
        <div className="flex items-center space-x-3 border-b border-slate-100 dark:border-slate-850 pb-3.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 shadow-3xs">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-850 dark:text-white leading-tight">Student Profile Settings</h2>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold mt-0.5">Configure study settings and placement tags</p>
          </div>
        </div>

        {error && (
          <div className="rounded-lg bg-rose-50 dark:bg-rose-955/20 p-2.5 text-xs font-semibold text-rose-650 border border-rose-100 dark:border-rose-900/50 animate-fade-in">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/20 p-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/50 flex items-center gap-1.5 animate-fade-in">
            <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 font-semibold text-slate-500 dark:text-slate-400">
          <div>
            <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-455 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              className="w-full rounded-lg border border-slate-200 dark:border-slate-850 px-3.5 py-2 text-xs font-medium focus:border-indigo-500 focus:outline-none transition bg-slate-50/20 dark:bg-slate-900/40 text-slate-900 dark:text-slate-100"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-455 mb-1">
              Email Address (Read-only)
            </label>
            <input
              type="email"
              disabled
              className="w-full rounded-lg border border-slate-200 dark:border-slate-850 px-3.5 py-2 text-xs font-medium bg-slate-50/60 dark:bg-slate-900/20 text-slate-400 focus:outline-none cursor-not-allowed border-dashed"
              value={user.email}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-455 mb-1">
                User Role
              </label>
              <select
                className="w-full rounded-lg border border-slate-200 dark:border-slate-850 px-2.5 py-2 text-xs font-medium bg-white dark:bg-[#1f2937] text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none transition"
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              >
                <option value="STUDENT">Student</option>
                <option value="FACULTY">Faculty Member</option>
              </select>
            </div>

            <div>
              <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-455 mb-1">
                Department
              </label>
              <select
                className="w-full rounded-lg border border-slate-200 dark:border-slate-850 px-2.5 py-2 text-xs font-medium bg-white dark:bg-[#1f2937] text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none transition"
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              >
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-455 mb-1">
                Study Year (Students)
              </label>
              <select
                disabled={formData.role === 'FACULTY'}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-850 px-2.5 py-2 text-xs font-medium bg-white dark:bg-[#1f2937] text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none transition disabled:opacity-50 disabled:cursor-not-allowed"
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: Number(e.target.value) })}
              >
                {[1, 2, 3, 4].map((y) => (
                  <option key={y} value={y}>
                    Year {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-450 mb-1">
              Skills (comma-separated list)
            </label>
            <input
              type="text"
              placeholder="e.g. React, C++, AWS, SQL"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-850 px-3.5 py-2 text-xs font-medium focus:border-indigo-500 focus:outline-none transition bg-slate-50/20 dark:bg-slate-900/40 text-slate-900 dark:text-slate-100"
              value={formData.skills}
              onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
            />
          </div>

          {/* Tag cloud preview */}
          {liveSkills.length > 0 && (
            <div className="rounded-xl border border-slate-200/50 dark:border-slate-850 bg-slate-50/30 dark:bg-slate-900/10 p-3.5 space-y-1.5">
              <span className="text-[9px] font-extrabold uppercase tracking-widest text-slate-455 dark:text-slate-500 flex items-center gap-1 leading-none">
                <Code2 className="h-3.5 w-3.5 text-indigo-500" />
                <span>Skills Tag Cloud</span>
              </span>
              <div className="flex flex-wrap gap-1 pt-1">
                {liveSkills.map((tag, idx) => (
                  <span 
                    key={`${tag}-${idx}`}
                    className="inline-flex items-center rounded bg-indigo-50 dark:bg-indigo-950/20 px-2 py-0.5 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 border border-indigo-100/30 dark:border-indigo-900/30"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full flex items-center justify-center rounded-lg bg-indigo-600 hover:bg-indigo-700 py-2.5 text-xs font-semibold text-white shadow-xs transition"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
            ) : (
              <Save className="h-4 w-4 mr-1.5" />
            )}
            <span>Save Profile Configurations</span>
          </button>
        </form>
      </div>
    </div>
  );
}
