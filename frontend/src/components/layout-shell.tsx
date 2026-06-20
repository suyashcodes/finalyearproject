'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { 
  Compass, 
  BookOpen, 
  BarChart2, 
  MessageSquare, 
  MessageCircle,
  Award, 
  User, 
  LogOut, 
  Menu, 
  X, 
  Bell, 
  ChevronRight, 
  GraduationCap,
  Sun,
  Moon
} from 'lucide-react';

export default function LayoutShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  // Handle dark mode initialization
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
    setTheme(initialTheme);
    if (initialTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  // Toggle Theme function
  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const getPageTitle = () => {
    switch (pathname) {
      case '/dashboard': return 'Dashboard';
      case '/resources': return 'Resources';
      case '/discussion': return 'Campus Threads';
      case '/resume': return 'Resume Analyzer';
      case '/interview': return 'Diaries Feed';
      case '/mock': return 'Mock Interviews';
      case '/profile': return 'Profile Settings';
      default: return 'Student Portal';
    }
  };

  const navItems = [
    { name: 'Dashboard', href: '/dashboard', icon: Compass, description: 'Dashboard & status check' },
    { name: 'Resource Discovery', href: '/resources', icon: BookOpen, description: 'Study notes & search' },
    { name: 'Campus Threads', href: '/discussion', icon: MessageCircle, description: 'Q&A forum & connections' },
    { name: 'Resume Analyzer', href: '/resume', icon: BarChart2, description: 'CV analysis & rating' },
    { name: 'Placement Diaries', href: '/interview', icon: MessageSquare, description: 'Shared interview logs' },
    { name: 'Mock Interviews', href: '/mock', icon: Award, description: 'Interview prep practice' },
    { name: 'My Profile', href: '/profile', icon: User, description: 'Manage student settings' },
  ];

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 transition duration-150">
        <div className="text-center space-y-3">
          <div className="relative flex items-center justify-center">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-indigo-600/20 border-t-indigo-600"></div>
            <GraduationCap className="absolute h-5 w-5 text-indigo-600" />
          </div>
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 tracking-wider">Loading student workspace...</p>
        </div>
      </div>
    );
  }

  // Initials for avatar
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  // 1. Guest Layout
  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
        <header className="sticky top-0 z-40 border-b border-slate-100 dark:border-slate-900 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
            <Link href="/" className="flex items-center space-x-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 shadow-sm">
                <GraduationCap className="h-4.5 w-4.5 text-white" />
              </div>
              <span className="text-lg font-bold tracking-tight">
                Edu<span className="text-indigo-600">Link</span>
              </span>
            </Link>
            <div className="flex items-center space-x-4">
              <button
                onClick={toggleTheme}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-450 hover:bg-slate-50 dark:hover:bg-slate-900 transition"
                title="Toggle Theme"
              >
                {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </button>
              <Link href="/login" className="text-xs font-bold text-slate-655 dark:text-slate-400 hover:text-slate-955 transition">
                Sign In
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-indigo-600 hover:bg-indigo-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition"
              >
                Register
              </Link>
            </div>
          </div>
        </header>
        <main className="flex-1 flex flex-col">{children}</main>
      </div>
    );
  }

  // 2. Authenticated Dashboard Layout
  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex transition-colors duration-250">
      
      {/* DESKTOP SIDEBAR */}
      <aside className="hidden md:flex md:w-60 md:flex-col md:fixed md:inset-y-0 z-30 bg-white dark:bg-[#0c1322] text-slate-600 dark:text-slate-400 border-r border-slate-200/80 dark:border-slate-900 shadow-xs">
        {/* Brand Logo */}
        <div className="flex h-14 items-center px-5 border-b border-slate-200/80 dark:border-slate-900 bg-slate-50 dark:bg-slate-950/20">
          <Link href="/dashboard" className="flex items-center space-x-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 shadow-sm shadow-indigo-500/10 transition hover:scale-105">
              <GraduationCap className="h-4.5 w-4.5 text-white" />
            </div>
            <span className="text-base font-extrabold tracking-wider text-slate-900 dark:text-white">
              EDU<span className="text-indigo-550 dark:text-indigo-400">LINK</span>
            </span>
          </Link>
        </div>

        {/* Links */}
        <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`group flex items-center space-x-3 rounded-lg px-3 py-2 text-xs font-bold transition-all duration-200 ease-out hover:translate-x-1.5 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-900/60 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className={`h-4.5 w-4.5 shrink-0 ${isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white'}`} />
                <div className="flex flex-col">
                  <span className="leading-tight">{item.name}</span>
                  <span className={`text-[9px] ${isActive ? 'text-indigo-200' : 'text-slate-450 dark:text-slate-550 group-hover:text-slate-600 dark:group-hover:text-slate-450'} font-normal mt-0.5`}>
                    {item.description}
                  </span>
                </div>
              </Link>
            );
          })}
        </nav>

        {/* User Badge bottom */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-900 bg-slate-50 dark:bg-slate-950/10">
          <div className="flex items-center space-x-2.5 p-2 rounded-lg bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800/25 mb-2.5 shadow-3xs hover:border-slate-300 dark:hover:border-slate-700 transition">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-indigo-600 text-white font-bold text-xs">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-800 dark:text-white truncate">{user.name}</p>
              <p className="text-[10px] text-slate-455 dark:text-slate-500 truncate leading-none mt-0.5">{user.email}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center space-x-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 py-2 text-xs font-bold text-slate-600 dark:text-slate-350 hover:text-slate-900 dark:hover:text-white transition duration-150"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MOBILE COLLAPSIBLE DRAWER */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden bg-slate-950/60 backdrop-blur-xs">
          <div className="relative flex w-full max-w-xs flex-1 flex-col bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400">
            {/* Close */}
            <div className="absolute right-4 top-4">
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-455 hover:text-slate-955 dark:hover:text-white"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Logo */}
            <div className="flex h-14 items-center px-5 border-b border-slate-200 dark:border-slate-900 bg-slate-50 dark:bg-slate-900/60">
              <div className="flex items-center space-x-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
                  <GraduationCap className="h-4.5 w-4.5 text-white" />
                </div>
                <span className="text-base font-extrabold tracking-wider text-slate-900 dark:text-white">EDU<span className="text-indigo-500">LINK</span></span>
              </div>
            </div>

            {/* Nav */}
            <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center space-x-3 rounded-lg px-3.5 py-2.5 text-xs font-bold transition hover:translate-x-1.5 duration-200 ${
                      isActive ? 'bg-indigo-600 text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5 shrink-0" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Bottom Logout */}
            <div className="p-3 border-t border-slate-200 dark:border-slate-900">
              <div className="flex items-center space-x-2.5 p-2 bg-slate-50 dark:bg-slate-850 rounded-lg mb-2.5 shadow-3xs">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-indigo-600 text-white font-bold text-xs">
                  {getInitials(user.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-800 dark:text-white truncate">{user.name}</p>
                  <p className="text-[10px] text-slate-450 dark:text-slate-500 truncate mt-0.5">{user.email}</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="w-full flex items-center justify-center space-x-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 py-2 text-xs font-bold text-slate-655 dark:text-slate-350 hover:text-slate-900 dark:hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WORKSPACE AREA */}
      <div className="flex-1 flex flex-col md:pl-60 min-w-0">
        
        {/* COMPACT TOP HEADER */}
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-slate-200/60 dark:border-slate-850/80 bg-white/70 dark:bg-slate-950/70 backdrop-blur-md px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-655 hover:bg-slate-50 dark:hover:bg-slate-900 md:hidden transition"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <div className="hidden sm:flex items-center space-x-2 text-[10px] text-slate-400 dark:text-slate-550 font-bold uppercase tracking-wider">
              <span>EduLink</span>
              <ChevronRight className="h-3 w-3" />
              <span className="text-indigo-600 dark:text-indigo-405 font-black">{getPageTitle()}</span>
            </div>
          </div>

          <div className="flex items-center space-x-3.5">
            {/* Quick Department Stats badge (Green dot removed) */}
            <div className="hidden lg:flex items-center space-x-2 rounded-lg border border-slate-200/50 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 px-2.5 py-1 transition hover:bg-slate-100 dark:hover:bg-slate-800">
              <span className="text-[10px] font-extrabold text-slate-600 dark:text-slate-450 tracking-wider">
                {user.profile?.department ? user.profile.department.replace('Engineering', '') : 'Engineering'}
              </span>
            </div>

            {/* Toggle Theme Button */}
            <button
              onClick={toggleTheme}
              className="flex h-8.5 w-8.5 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-450 hover:bg-slate-55 dark:hover:bg-slate-900 hover:text-slate-800 dark:hover:text-white transition-all duration-200 hover:scale-105"
              title="Toggle Theme"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            {/* Notifications button */}
            <button className="relative flex h-8.5 w-8.5 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-450 hover:bg-slate-55 dark:hover:bg-slate-900 transition-all duration-200 hover:scale-105">
              <Bell className="h-4 w-4" />
              <span className="absolute right-2.5 top-2.5 h-1 w-1 rounded-full bg-indigo-600 animate-pulse"></span>
            </button>
          </div>
        </header>

        {/* WORKSPACE CONTENT */}
        <main className="flex-1 flex flex-col pb-10 overflow-y-auto px-4 sm:px-6 py-4">
          {children}
        </main>
      </div>
    </div>
  );
}
