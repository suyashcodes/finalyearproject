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
        <header className="sticky top-0 z-40 border-b border-slate-100 dark:border-slate-900 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
          <div className="mx-auto flex h-16 md:h-20 max-w-7xl items-center justify-between px-4 sm:px-6">
            <Link href="/" className="flex items-center">
              <img 
                src="/dit-logo1.png" 
                alt="Dr. D. Y. Patil Institute of Technology" 
                className="h-10 sm:h-12 md:h-14 w-auto object-contain bg-white rounded p-0.5" 
              />
            </Link>
            
            {/* Center: Guest links */}
            <div className="hidden md:flex items-center space-x-4">
              <a
                href="https://engg.dypvp.edu.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-slate-600 hover:text-red-750 transition"
              >
                Institute Web
              </a>
              <a
                href="https://engg.dypdpuerp.in/Login.aspx"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-slate-600 hover:text-red-750 transition"
              >
                ERP Portal
              </a>
              <a
                href="https://engg.dypvp.edu.in/syllabus.aspx"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-slate-600 hover:text-red-750 transition"
              >
                Syllabus
              </a>
            </div>

            <div className="flex items-center space-x-4">
              <button
                onClick={toggleTheme}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-450 hover:bg-slate-50 dark:hover:bg-slate-900 transition"
                title="Toggle Theme"
              >
                {theme === 'light' ? <Moon className="h-4.5 w-4.5" /> : <Sun className="h-4.5 w-4.5" />}
              </button>
              <Link href="/login" className="text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-955 transition">
                Sign In
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-red-700 hover:bg-red-800 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition"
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
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col transition-colors duration-250">
      
      {/* TOP NAVBAR */}
      <header className="sticky top-0 z-45 border-b border-slate-200/60 dark:border-slate-900 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 md:h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          
          {/* Left: Mobile Menu & Logo */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-655 hover:bg-slate-55 dark:hover:bg-slate-900 md:hidden transition"
              title="Open Navigation Menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link href="/dashboard" className="flex items-center">
              <img 
                src="/dit-logo1.png" 
                alt="Dr. D. Y. Patil Institute of Technology" 
                className="h-10 sm:h-12 md:h-14 w-auto object-contain bg-white rounded p-0.5" 
              />
            </Link>
          </div>

          {/* Right: Desktop Navigation Buttons */}
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-2">
            <a
              href="https://engg.dypvp.edu.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1 rounded-lg px-2.5 py-2 text-xs font-bold text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-900/60 hover:text-slate-900 dark:hover:text-white transition"
            >
              <span>Institute Web</span>
            </a>
            <a
              href="https://engg.dypdpuerp.in/Login.aspx"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1 rounded-lg px-3 py-2 text-xs font-bold text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-900/60 hover:text-slate-900 dark:hover:text-white transition"
            >
              <span>ERP Portal</span>
            </a>
            <a
              href="https://engg.dypvp.edu.in/syllabus.aspx"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1 rounded-lg px-3 py-2 text-xs font-bold text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-900/60 hover:text-slate-900 dark:hover:text-white transition"
            >
              <span>Syllabus</span>
            </a>
            <a
              href="https://engg.dypvp.edu.in/Acadmic-Calender.aspx"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1 rounded-lg px-3 py-2 text-xs font-bold text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-900/60 hover:text-slate-900 dark:hover:text-white transition"
            >
              <span>Academic Calendar</span>
            </a>
            <a
              href="https://engg.dypvp.edu.in/about-t-and-p.aspx"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1 rounded-lg px-3 py-2 text-xs font-bold text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-900/60 hover:text-slate-900 dark:hover:text-white transition"
            >
              <span>T&P</span>
            </a>
            <a
              href="https://dpuunitech.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1 rounded-lg px-3 py-2 text-xs font-bold text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-900/60 hover:text-slate-900 dark:hover:text-white transition"
            >
              <span>Incubation</span>
            </a>
            <Link
              href="/dashboard"
              className="flex items-center space-x-1 rounded-lg px-3 py-2 text-xs font-bold bg-red-700 text-white shadow-sm hover:bg-red-800 transition"
            >
              <span>DIT Prep</span>
            </Link>
          </nav>

        </div>
      </header>

      {/* FLOATING SIDEBAR (Desktop Only) */}
      <aside className="hidden md:flex md:w-60 md:flex-col fixed left-4 top-24 bottom-4 z-30 bg-white dark:bg-[#0c1322] border border-slate-200/80 dark:border-slate-900 rounded-2xl shadow-md p-4 transition-colors duration-250">
        
        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto pr-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`group flex items-center space-x-3 rounded-xl px-3 py-2 text-xs font-bold transition-all duration-200 ease-out hover:translate-x-1 ${
                  isActive
                    ? 'bg-red-700 text-white shadow-sm shadow-red-500/10'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-900/60 hover:text-slate-900 dark:hover:text-white text-slate-655 dark:text-slate-400'
                }`}
              >
                <Icon className={`h-4.5 w-4.5 shrink-0 ${isActive ? 'text-white' : 'text-slate-500 dark:text-slate-450 group-hover:text-slate-900 dark:group-hover:text-white'}`} />
                <div className="flex flex-col">
                  <span className="leading-tight">{item.name}</span>
                  <span className={`text-[9px] ${isActive ? 'text-red-200' : 'text-slate-450 dark:text-slate-550 group-hover:text-slate-600 dark:group-hover:text-slate-450'} font-normal mt-0.5`}>
                    {item.description}
                  </span>
                </div>
              </Link>
            );
          })}
        </nav>

        {/* User badge and Logout */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-900 mt-2">
          <div className="flex items-center space-x-2.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-150 dark:border-slate-850/80 mb-2.5 shadow-3xs hover:border-slate-350 dark:hover:border-slate-700 transition">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-700 text-white font-bold text-xs">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-800 dark:text-white truncate">{user.name}</p>
              <p className="text-[9px] text-slate-450 dark:text-slate-500 truncate leading-none mt-0.5">{user.email}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center space-x-2 rounded-xl border border-slate-250 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-350 hover:text-slate-955 dark:hover:text-white transition"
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
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-455 hover:text-slate-955 dark:hover:text-white"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Logo */}
            <div className="flex h-16 items-center px-5 border-b border-slate-200 dark:border-slate-900 bg-slate-50 dark:bg-slate-900/60">
              <div className="flex items-center">
                <img 
                  src="/dit-logo1.png" 
                  alt="Dr. D. Y. Patil Institute of Technology" 
                  className="h-10 w-auto object-contain bg-white rounded p-0.5" 
                />
              </div>
            </div>

            {/* Nav */}
            <nav className="flex-1 space-y-4 px-3 py-4 overflow-y-auto">
              
              {/* Institution Section */}
              <div className="space-y-1">
                <p className="px-3.5 text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Institution Links</p>
                <a
                  href="https://engg.dypvp.edu.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-3 rounded-lg px-3.5 py-2 text-xs font-bold text-slate-600 dark:text-slate-350 hover:bg-slate-105 hover:text-slate-900"
                >
                  <span>Institute Web</span>
                </a>
                <a
                  href="https://engg.dypdpuerp.in/Login.aspx"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-3 rounded-lg px-3.5 py-2 text-xs font-bold text-slate-600 dark:text-slate-350 hover:bg-slate-105 hover:text-slate-900"
                >
                  <span>ERP Portal</span>
                </a>
                <a
                  href="https://engg.dypvp.edu.in/syllabus.aspx"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-3 rounded-lg px-3.5 py-2 text-xs font-bold text-slate-600 dark:text-slate-350 hover:bg-slate-105 hover:text-slate-900"
                >
                  <span>Syllabus</span>
                </a>
                <a
                  href="https://engg.dypvp.edu.in/Acadmic-Calender.aspx"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-3 rounded-lg px-3.5 py-2 text-xs font-bold text-slate-600 dark:text-slate-350 hover:bg-slate-105 hover:text-slate-900"
                >
                  <span>Academic Calendar</span>
                </a>
                <a
                  href="https://engg.dypvp.edu.in/about-t-and-p.aspx"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-3 rounded-lg px-3.5 py-2 text-xs font-bold text-slate-600 dark:text-slate-350 hover:bg-slate-105 hover:text-slate-900"
                >
                  <span>T&P</span>
                </a>
                <a
                  href="https://dpuunitech.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-3 rounded-lg px-3.5 py-2 text-xs font-bold text-slate-600 dark:text-slate-350 hover:bg-slate-105 hover:text-slate-900"
                >
                  <span>Incubation</span>
                </a>
              </div>

              {/* Portal Section */}
              <div className="space-y-1">
                <p className="px-3.5 text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">DIT Prep Console</p>
                {navItems.map((item) => {
                  const isActive = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center space-x-3 rounded-lg px-3.5 py-2.5 text-xs font-bold transition hover:translate-x-1 duration-200 ${
                        isActive ? 'bg-red-700 text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-955 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="h-5 w-5 shrink-0" />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </div>
            </nav>

            {/* Bottom Logout */}
            <div className="p-3 border-t border-slate-200 dark:border-slate-900">
              <div className="flex items-center space-x-2.5 p-2 bg-slate-50 dark:bg-slate-850 rounded-lg mb-2.5 shadow-3xs">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-red-700 text-white font-bold text-xs">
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
      <div className="flex-1 flex flex-col md:pl-[17rem] md:pr-4 lg:pr-8 min-w-0">
        {/* Breadcrumb banner */}
        <div className="hidden sm:flex items-center space-x-2 text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider px-6 lg:px-8 py-2 bg-slate-50 dark:bg-slate-950/20 border-b border-slate-100 dark:border-slate-900">
          <span>DYP DPU Campus Portal</span>
          <ChevronRight className="h-3 w-3" />
          <span className="text-red-700 dark:text-red-500 font-black">{getPageTitle()}</span>
        </div>

        {/* WORKSPACE CONTENT */}
        <main className="flex-1 flex flex-col pb-10 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
