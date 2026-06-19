'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/auth-context';
import { Loader2, Compass, GraduationCap, Award, BookOpen, ChevronRight } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await login();
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Google authentication failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-slate-50 dark:bg-[#0a0f1d] px-4 py-12 sm:px-6 lg:px-8 font-sans transition-colors duration-300">
      {/* Background Decorative Gradients */}
      <div className="absolute top-[-20%] left-[-10%] h-[600px] w-[600px] rounded-full bg-gradient-to-tr from-blue-600/10 to-purple-600/10 dark:from-blue-600/20 dark:to-purple-600/20 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] h-[600px] w-[600px] rounded-full bg-gradient-to-tr from-teal-500/5 to-indigo-600/10 dark:from-teal-500/10 dark:to-indigo-600/20 blur-[120px] pointer-events-none" />

      <div className="relative w-full max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-8 items-center z-10">
        {/* Left Side: Brand Value Presentation */}
        <div className="text-left space-y-8 pr-0 md:pr-8 hidden md:block">
          <div className="flex items-center space-x-3 text-blue-600 dark:text-blue-400 font-semibold tracking-wider text-sm uppercase">
            <Compass className="h-6 w-6 animate-pulse" />
            <span>EduLink Platform</span>
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
              Elevate Your <br />
              <span className="bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600 dark:from-blue-400 dark:via-indigo-300 dark:to-purple-400 bg-clip-text text-transparent">
                Placement Journey
              </span>
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-base max-w-md leading-relaxed">
              An intelligent, end-to-end portal designed to accelerate student preparation, streamline resource discovery, and provide interactive mock reviews.
            </p>
          </div>

          {/* Key Features List */}
          <div className="space-y-4 pt-4">
            <div className="flex items-start space-x-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600/5 dark:bg-blue-600/10 border border-blue-500/10 dark:border-blue-500/20 text-blue-600 dark:text-blue-400">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 dark:text-gray-200 text-sm">AI Interview Simulator</h3>
                <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">Real-time voice evaluations, dynamic wave models, and scorecard insights.</p>
              </div>
            </div>

            <div className="flex items-start space-x-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600/5 dark:bg-indigo-600/10 border border-indigo-500/10 dark:border-indigo-500/20 text-indigo-600 dark:text-indigo-400">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 dark:text-gray-200 text-sm">Smart Resume Analysis</h3>
                <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">AI-driven technology keyword validation and customized missing-skill scores.</p>
              </div>
            </div>

            <div className="flex items-start space-x-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-600/5 dark:bg-teal-600/10 border border-teal-500/10 dark:border-teal-500/20 text-teal-600 dark:text-teal-400">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 dark:text-gray-200 text-sm">Semantic Resource Search</h3>
                <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">RAG vector embeddings mapping concept matches across lecture slides and notes.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Google Login Card with Glassmorphism */}
        <div className="w-full max-w-md mx-auto bg-white/70 dark:bg-white/[0.03] backdrop-blur-xl border border-slate-200/60 dark:border-white/[0.08] p-8 sm:p-10 rounded-3xl shadow-xl dark:shadow-2xl flex flex-col justify-between">
          <div>
            <div className="text-center md:text-left mb-8">
              {/* Logo block for mobile viewport */}
              <div className="flex md:hidden justify-center mb-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-600 dark:text-blue-400">
                  <Compass className="h-7 w-7" />
                </div>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Student Access Portal</h2>
              <p className="text-slate-500 dark:text-gray-400 text-xs sm:text-sm mt-2">
                Sign in with your campus Google account to unlock materials, practice sessions, and profiles.
              </p>
            </div>

            {error && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-4 text-xs sm:text-sm font-medium text-red-600 dark:text-red-400 mb-6">
                {error}
              </div>
            )}

            <button
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full flex items-center justify-center rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-gray-900 py-3.5 px-4 text-sm font-semibold hover:bg-slate-800 dark:hover:bg-gray-100 disabled:opacity-50 transition duration-300 shadow-md cursor-pointer hover:scale-[1.01]"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin text-white dark:text-gray-900 mr-2" />
              ) : (
                <svg className="mr-3 h-5 w-5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              )}
              {loading ? 'Authenticating...' : 'Sign In with Google'}
            </button>
          </div>

          <div className="mt-12 pt-6 border-t border-slate-100 dark:border-white/[0.06] text-center">
            <span className="text-slate-400 dark:text-gray-500 text-xs flex items-center justify-center space-x-1">
              <span>Secure authentication managed by Supabase</span>
              <ChevronRight className="h-3 w-3" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
