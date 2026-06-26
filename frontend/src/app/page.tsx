'use client';

import React from 'react';
import Link from 'next/link';
import { Compass, BookOpen, BarChart2, Award, MessageSquare, Shield } from 'lucide-react';

export default function Home() {
  const features = [
    {
      name: 'Semantic Resource Search',
      description: 'Search academic files, notes, and drive links conceptually. Get relevant matches even without matching exact keywords.',
      icon: BookOpen,
      color: 'text-red-700 bg-red-50',
    },
    {
      name: 'AI Resume Analyzer',
      description: 'Upload your resume and receive immediate constructive reviews. Identify missing skills, check strengths, and match placement roles.',
      icon: BarChart2,
      color: 'text-red-700 bg-red-50',
    },
    {
      name: 'Interactive Mock Interviews',
      description: 'Select your target company and role. Practice with tailored technical, behavioral, and HR questions with instant AI grading and feedback.',
      icon: Award,
      color: 'text-red-700 bg-red-50',
    },
    {
      name: 'Placement Experiences Feed',
      description: 'Browse interview diaries shared by fellow students. Detect similar preparation logs automatically using vector similarity.',
      icon: MessageSquare,
      color: 'text-red-700 bg-red-50',
    },
  ];

  return (
    <div className="flex flex-col bg-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-red-50/40 via-white to-white py-20 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="mx-auto flex max-w-fit items-center space-x-2 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-750 border border-red-100">
              <span>Dr. D. Y. Patil Institute of Technology</span>
            </div>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-gray-900 sm:text-6xl">
              Discover Campus Resources & <br />
              <span className="text-red-750">Prepare for Placements</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-gray-600">
              This specialized platform utilizes advanced AI models to organize academic notes, review resumes instantly, recommend relevant documents, and simulate mock interviews to prepare you for career success.
            </p>
            <div className="mt-10 flex justify-center gap-4">
              <Link
                href="/register"
                className="rounded-xl bg-red-700 px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-red-800 transition"
              >
                Create Student Account
              </Link>
              <Link
                href="/login"
                className="rounded-xl border border-gray-200 bg-white px-6 py-3 text-base font-semibold text-gray-700 hover:bg-gray-50 transition"
              >
                Student Login
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="border-t border-gray-100 bg-gray-50/30 py-20 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              All-In-One Placement Preparation Console
            </h2>
            <p className="mt-4 text-base text-gray-600">
              Designed specifically for our engineering students to centralize study resource sharing and automate practice sessions.
            </p>
          </div>

          <div className="mx-auto mt-16 max-w-5xl sm:mt-20 lg:mt-24">
            <dl className="grid max-w-xl grid-cols-1 gap-x-8 gap-y-10 lg:max-w-none lg:grid-cols-2 lg:gap-y-16">
              {features.map((feature) => (
                <div key={feature.name} className="relative flex flex-col items-start bg-white p-6 rounded-2xl border border-gray-100 shadow-sm animate-fade-in">
                  <dt className="flex items-center gap-x-3 text-base font-semibold leading-7 text-gray-900">
                    <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${feature.color}`}>
                      <feature.icon className="h-6 w-6" aria-hidden="true" />
                    </span>
                    {feature.name}
                  </dt>
                  <dd className="mt-4 flex flex-auto flex-col text-sm leading-relaxed text-gray-500">
                    <p className="flex-auto">{feature.description}</p>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Info Banner */}
      <section className="bg-red-750 py-16 text-white text-center">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Are you ready to land your dream campus placement offer?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm text-red-100">
            Sign up now, upload your notes, search placement questionnaires, upload your resume, and practice mocks until you succeed.
          </p>
          <div className="mt-8">
            <Link
              href="/register"
              className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 transition"
            >
              Get Started for Free
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
