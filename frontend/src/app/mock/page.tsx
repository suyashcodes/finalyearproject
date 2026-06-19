'use client';

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import API from '@/lib/api';
import { 
  Award, 
  Plus, 
  ChevronRight, 
  CornerDownRight, 
  Play, 
  CheckCircle2, 
  Star, 
  Brain, 
  ArrowLeft,
  X,
  Clock,
  ChevronLeft,
  Layers,
  Mic,
  MicOff,
  Volume2,
  VolumeX
} from 'lucide-react';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';

interface MockHistoryItem {
  id: string;
  company: string;
  role: string;
  difficulty: string;
  createdAt: string;
  progress: number;
  score: number;
}

interface MockQuestion {
  id: string;
  questionText: string;
  questionType: string;
  sampleAnswer: string | null;
  order: number;
  answer: {
    studentAnswer: string;
    feedback: string;
    score: number;
  } | null;
}

interface MockDetails {
  id: string;
  company: string;
  role: string;
  difficulty: string;
  questions: MockQuestion[];
  overallScore: number | null;
  communicationScore: number | null;
  technicalScore: number | null;
  feedbackSummary: string | null;
  feedbackStrengths: string[] | null;
  feedbackImprovements: string[] | null;
}

function WaveformVisualizer({ audioLevel = 0, isActive = false, isSpeaking = false }: { audioLevel: number; isActive: boolean; isSpeaking: boolean }) {
  const [animationTick, setAnimationTick] = useState(0);

  useEffect(() => {
    if (isSpeaking) {
      const interval = setInterval(() => {
        setAnimationTick((t) => t + 1);
      }, 50);
      return () => clearInterval(interval);
    }
  }, [isSpeaking]);

  const bars = 30;
  
  return (
    <div className="flex items-center justify-center gap-1.5 h-16 w-full max-w-md mx-auto my-3 bg-slate-50/5 dark:bg-slate-900/40 rounded-xl p-3 border border-slate-200/45 dark:border-slate-800/60 transition-all duration-300">
      {Array.from({ length: bars }).map((_, i) => {
        const baseHeight = 4;
        let heightMultiplier = 1;
        
        if (isActive) {
          heightMultiplier = 1 + (audioLevel / 10) * Math.sin((i / bars) * Math.PI) * (0.5 + Math.random() * 0.5);
        } else if (isSpeaking) {
          const time = animationTick * 0.15;
          heightMultiplier = 1 + 6 * Math.sin((i / bars) * Math.PI + time) * (0.8 + Math.random() * 0.2);
        } else {
          heightMultiplier = 0.5 + Math.random() * 0.5;
        }

        const height = Math.min(48, baseHeight * heightMultiplier);

        return (
          <div
            key={i}
            className={`w-1 rounded-full transition-all duration-150 ${
              isActive 
                ? 'bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.5)]' 
                : isSpeaking 
                  ? 'bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.5)]' 
                  : 'bg-slate-300 dark:bg-slate-700'
            }`}
            style={{ 
              height: `${height}px`,
              minHeight: '4px'
            }}
          />
        );
      })}
    </div>
  );
}

export default function MockInterviewPortal() {
  const queryClient = useQueryClient();
  const [activeInterviewId, setActiveInterviewId] = useState<string | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  
  // Setup forms
  const [isConfiguring, setIsConfiguring] = useState(false);
  const [setupForm, setSetupForm] = useState({
    company: '',
    role: '',
    difficulty: 'MEDIUM',
  });
  
  // Input answer
  const [studentAnswer, setStudentAnswer] = useState('');
  const [setupError, setSetupError] = useState('');

  // Speech Hooks
  const {
    isListening,
    transcript,
    interimTranscript,
    startListening,
    stopListening,
    resetTranscript,
    error: speechError,
    audioLevel,
  } = useSpeechRecognition();

  const {
    isSpeaking,
    speak,
    cancel,
  } = useSpeechSynthesis();

  const [autoSpeak, setAutoSpeak] = useState(false);

  // Queries
  const { data: history = [], isLoading: isLoadingHistory } = useQuery<MockHistoryItem[]>({
    queryKey: ['mock-history'],
    queryFn: async () => {
      const res = await API.get('/mock/history');
      return res.data;
    },
  });

  const { data: interviewDetail, isLoading: isLoadingDetails } = useQuery<MockDetails>({
    queryKey: ['mock-detail', activeInterviewId],
    queryFn: async () => {
      if (!activeInterviewId) return null;
      const res = await API.get(`/mock/${activeInterviewId}`);
      return res.data;
    },
    enabled: !!activeInterviewId,
  });

  const currentQuestion = interviewDetail?.questions[currentQuestionIndex];
  const questionText = currentQuestion?.questionText;

  // Speak question automatically if enabled
  useEffect(() => {
    if (questionText && autoSpeak) {
      speak(questionText);
    }
    return () => {
      cancel();
    };
  }, [questionText, autoSpeak, speak, cancel]);

  // Sync transcription with textarea answer input
  useEffect(() => {
    if (isListening) {
      const fullText = transcript + (interimTranscript ? ' ' + interimTranscript : '');
      if (fullText.trim()) {
        setStudentAnswer(fullText);
      }
    }
  }, [isListening, transcript, interimTranscript]);

  const handleSpeakQuestion = () => {
    if (isSpeaking) {
      cancel();
    } else if (questionText) {
      speak(questionText);
    }
  };

  const handleToggleListening = () => {
    if (isSpeaking) {
      cancel();
    }
    if (isListening) {
      stopListening();
    } else {
      resetTranscript();
      startListening();
    }
  };

  // Mutations
  const startMutation = useMutation({
    mutationFn: async (data: typeof setupForm) => {
      const res = await API.post('/mock/start', data);
      return res.data;
    },
    onSuccess: (newInterview) => {
      setIsConfiguring(false);
      setActiveInterviewId(newInterview.id);
      setCurrentQuestionIndex(0);
      setStudentAnswer('');
      queryClient.invalidateQueries({ queryKey: ['mock-history'] });
    },
    onError: (err: any) => {
      setSetupError(err.response?.data?.message || 'Failed to start interview.');
    },
  });

  const answerMutation = useMutation({
    mutationFn: async (data: { questionId: string; studentAnswer: string }) => {
      const res = await API.post('/mock/answer', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mock-detail', activeInterviewId] });
      queryClient.invalidateQueries({ queryKey: ['mock-history'] });
    },
  });

  const handleStartInterview = (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError('');
    startMutation.mutate(setupForm);
  };

  const handleAnswerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!interviewDetail) return;
    stopListening();
    cancel();
    const currentQ = interviewDetail.questions[currentQuestionIndex];
    answerMutation.mutate({
      questionId: currentQ.id,
      studentAnswer,
    });
  };

  const handleNext = () => {
    stopListening();
    cancel();
    setCurrentQuestionIndex((prev) => prev + 1);
    setStudentAnswer('');
  };

  const handleCloseInterview = () => {
    stopListening();
    cancel();
    setActiveInterviewId(null);
    queryClient.invalidateQueries({ queryKey: ['mock-history'] });
  };

  // Compute stats of active interview
  const answers = interviewDetail?.questions.map((q) => q.answer).filter((a) => a !== null) || [];
  const activeCumulativeScore = answers.reduce((sum, a) => sum + (a?.score || 0), 0);
  const totalPossible = (interviewDetail?.questions.length || 5) * 10;
  const aggregatePercentage = answers.length > 0 ? Math.round((activeCumulativeScore / totalPossible) * 100) : 0;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      {/* Header */}
      <div className="border-b border-slate-200/50 dark:border-slate-850 pb-3">
        <h1 className="text-2xl font-black text-slate-855 dark:text-white tracking-tight">Mock Interview Console</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Simulate standard corporate interviews and receive detailed scorecard evaluations
        </p>
      </div>

      {/* State 1: Active Interview Session */}
      {activeInterviewId && interviewDetail ? (
        <div className="space-y-4 animate-fade-in text-xs font-semibold text-slate-600 dark:text-slate-400">
          {/* Dashboard Header of Interview */}
          <div className="rounded-2xl border border-slate-200/65 dark:border-slate-850/80 bg-white dark:bg-[#111827] p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-4 shadow-2xs">
            <div>
              <button
                onClick={handleCloseInterview}
                className="flex items-center text-[10px] font-bold text-slate-400 hover:text-indigo-600 mb-1.5 transition"
              >
                <ArrowLeft className="h-3 w-3 mr-1" /> Return to Interview Hub
              </button>
              <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-250">
                {interviewDetail.company} &bull; <span className="text-indigo-600 dark:text-indigo-400">{interviewDetail.role}</span>
              </h2>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold leading-none mt-0.5">Difficulty: {interviewDetail.difficulty}</p>
            </div>
            
            {answers.length > 0 && (
              <div className="flex items-center space-x-2.5 bg-indigo-50/50 dark:bg-indigo-950/20 px-3.5 py-2 rounded-xl border border-indigo-100/50 dark:border-indigo-900/30">
                <Brain className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <div className="text-[10px] font-bold">
                  <span className="text-indigo-600 dark:text-indigo-400 block leading-none mb-0.5">Assessment Grade</span>
                  <span className="text-slate-800 dark:text-slate-200 font-black">{aggregatePercentage}% ({activeCumulativeScore}/{totalPossible})</span>
                </div>
              </div>
            )}
          </div>

          {/* Interview Question Wizard */}
          {currentQuestionIndex < interviewDetail.questions.length ? (
            (() => {
              const currentQuestion = interviewDetail.questions[currentQuestionIndex];
              const isSubmitted = !!currentQuestion.answer;

              return (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                  {/* Left panel: Active Question Card */}
                  <div className="lg:col-span-2 bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/65 dark:border-slate-850/80 p-5 sm:p-6 shadow-2xs space-y-4">
                    {/* Progress details */}
                    <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-850 pb-3">
                      <span className="text-[9px] font-extrabold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100/30 dark:border-indigo-900/30 px-2 py-0.5 rounded">
                        Question {currentQuestionIndex + 1} of {interviewDetail.questions.length}
                      </span>
                      <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500 bg-slate-50 dark:bg-slate-900 border border-slate-150 dark:border-slate-800 px-1.5 py-0.5 rounded">
                        {currentQuestion.questionType}
                      </span>
                    </div>

                    {/* Question text with Voice controls */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 leading-snug flex-1">
                        {currentQuestion.questionText}
                      </h3>
                      
                      {!isSubmitted && (
                        <div className="flex items-center gap-2 shrink-0">
                          {/* Auto Speak Toggle */}
                          <button
                            type="button"
                            onClick={() => setAutoSpeak(!autoSpeak)}
                            title={autoSpeak ? "Disable auto-read questions" : "Enable auto-read questions"}
                            className={`p-2 rounded-lg border transition ${
                              autoSpeak 
                                ? 'bg-indigo-50 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-900/50 text-indigo-600 dark:text-indigo-400' 
                                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-600'
                            }`}
                          >
                            {autoSpeak ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                          </button>

                          {/* Speak Manually Button */}
                          <button
                            type="button"
                            onClick={handleSpeakQuestion}
                            title={isSpeaking ? "Stop reading" : "Read question aloud"}
                            className={`p-2 rounded-lg border transition ${
                              isSpeaking 
                                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/50 text-amber-600 dark:text-amber-400 animate-pulse' 
                                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-600'
                            }`}
                          >
                            <Volume2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Waveform Visualizer */}
                    {!isSubmitted && (
                      <WaveformVisualizer 
                        audioLevel={audioLevel} 
                        isActive={isListening} 
                        isSpeaking={isSpeaking} 
                      />
                    )}

                    {/* Student Response Form */}
                    {!isSubmitted ? (
                      <form onSubmit={handleAnswerSubmit} className="space-y-3.5">
                        <div>
                          <div className="flex justify-between items-center mb-1.5">
                            <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-450">
                              Your Response (Type or Speak)
                            </label>
                            
                            <button
                              type="button"
                              onClick={handleToggleListening}
                              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border transition ${
                                isListening
                                  ? 'bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 animate-pulse'
                                  : 'bg-indigo-50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-900/50 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100/30'
                              }`}
                            >
                              {isListening ? (
                                <>
                                  <MicOff className="h-3 w-3" />
                                  <span>Stop Recording</span>
                                </>
                              ) : (
                                <>
                                  <Mic className="h-3 w-3" />
                                  <span>Speak Response</span>
                                </>
                              )}
                            </button>
                          </div>
                          
                          {speechError && (
                            <div className="mb-2 text-[10px] font-bold text-rose-500">
                              {speechError}
                            </div>
                          )}

                          <textarea
                            required
                            rows={5}
                            placeholder="Type your detailed answer response..."
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 text-xs font-medium focus:border-indigo-500 focus:outline-none transition resize-none bg-slate-50/20 dark:bg-slate-900/40 text-slate-900 dark:text-slate-100"
                            value={studentAnswer}
                            onChange={(e) => setStudentAnswer(e.target.value)}
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={answerMutation.isPending}
                          className="w-full flex items-center justify-center rounded-lg bg-indigo-600 hover:bg-indigo-700 py-2.5 text-xs font-semibold text-white shadow-xs disabled:opacity-50 transition"
                        >
                          {answerMutation.isPending ? 'Evaluating answer...' : 'Submit Answer'}
                        </button>
                      </form>
                    ) : (
                      <div className="space-y-4 text-xs font-semibold text-slate-600 dark:text-slate-400 animate-fade-in">
                        {/* Student submitted text */}
                        <div className="space-y-1.5">
                          <h4 className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Your Response:</h4>
                          <p className="text-xs text-slate-650 dark:text-slate-400 bg-slate-50/50 dark:bg-slate-900/30 p-3 rounded-xl border border-slate-100 dark:border-slate-850">
                            {currentQuestion.answer?.studentAnswer}
                          </p>
                        </div>

                        {/* Recruiter feedback evaluation */}
                        <div className="rounded-xl border border-emerald-100 dark:border-emerald-900/40 bg-emerald-50/15 p-4 space-y-3">
                          <div className="flex items-center justify-between border-b border-emerald-100/40 dark:border-emerald-900/20 pb-2">
                            <h4 className="text-[9px] font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-450 flex items-center gap-1">
                              <Star className="h-3.5 w-3.5 fill-emerald-800 text-emerald-800" /> 
                              <span>Evaluation Feedback</span>
                            </h4>
                            <span className="text-xs font-black text-emerald-800 dark:text-emerald-450">
                              Score: {currentQuestion.answer?.score} / 10
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-350 whitespace-pre-line font-medium">
                            {currentQuestion.answer?.feedback}
                          </p>
                        </div>

                        {/* Navigation controls */}
                        <button
                          onClick={handleNext}
                          className="w-full flex items-center justify-center rounded-lg bg-indigo-600 hover:bg-indigo-700 py-2.5 text-xs font-semibold text-white shadow-xs transition"
                        >
                          <span>Proceed to Next Question</span>
                          <ChevronRight className="h-4 w-4 ml-0.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Right panel: Questions checklist */}
                  <div className="rounded-2xl border border-slate-200/65 dark:border-slate-850/80 bg-white dark:bg-[#111827] p-4.5 shadow-2xs space-y-3 h-fit">
                    <h3 className="text-[10px] font-bold text-slate-800 dark:text-slate-200 uppercase tracking-widest border-b border-slate-100 dark:border-slate-850 pb-1.5">Session Map</h3>
                    <div className="space-y-1.5">
                      {interviewDetail.questions.map((q, idx) => {
                        const isAccessible = idx <= answers.length;
                        return (
                          <button
                            key={q.id}
                            disabled={!isAccessible}
                            onClick={() => {
                              stopListening();
                              cancel();
                              setCurrentQuestionIndex(idx);
                            }}
                            className={`w-full flex items-start space-x-2 text-[10px] p-2 rounded-lg border text-left transition ${
                              idx === currentQuestionIndex 
                                ? 'bg-indigo-50/20 border-indigo-100/50 text-indigo-955 dark:text-indigo-400 font-extrabold' 
                                : 'border-transparent text-slate-450 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900/50'
                            } ${!isAccessible ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                          >
                            {q.answer ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                            ) : (
                              <Play className={`h-4 w-4 shrink-0 mt-0.5 ${idx === currentQuestionIndex ? 'text-indigo-600' : 'text-slate-300'}`} />
                            )}
                            <span className={`line-clamp-1 font-bold ${q.answer ? 'text-slate-405 line-through' : ''}`}>
                              {q.questionText}
                            </span>
                          </button>
                        );
                      })}

                      {answers.length === interviewDetail.questions.length && (
                        <button
                          onClick={() => {
                            stopListening();
                            cancel();
                            setCurrentQuestionIndex(interviewDetail.questions.length);
                          }}
                          className={`w-full flex items-start space-x-2 text-[10px] p-2 rounded-lg border text-left transition ${
                            currentQuestionIndex === interviewDetail.questions.length
                              ? 'bg-amber-50/25 border-amber-100/50 text-amber-955 dark:text-amber-400 font-extrabold'
                              : 'border-transparent text-slate-450 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900/50'
                          }`}
                        >
                          <Award className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                          <span className="font-bold">Overall Scorecard</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()
          ) : (
            /* Cumulative completion report */
            <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
              <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/65 dark:border-slate-850/80 p-6 shadow-md space-y-4">
                <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-850 pb-4">
                  <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/50 text-amber-500">
                    <Award className="h-6 w-6 fill-amber-100 dark:fill-amber-950/20" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-slate-900 dark:text-white">Interview Scorecard</h2>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold leading-none mt-0.5">
                      Session Completed &bull; Holistic AI recruiter feedback report
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
                  {/* Column 1: Ratings */}
                  <div className="space-y-4">
                    {/* Overall Score */}
                    <div className="rounded-2xl bg-indigo-50/20 dark:bg-indigo-950/10 border border-indigo-100/30 dark:border-indigo-900/30 p-5 text-center space-y-1.5 shadow-3xs">
                      <span className="text-[9px] font-extrabold uppercase tracking-widest text-indigo-650 dark:text-indigo-455 block leading-none">Holistic Score</span>
                      <span className="text-4xl font-black text-slate-800 dark:text-white tracking-tighter block">
                        {typeof interviewDetail.overallScore === 'number' ? `${interviewDetail.overallScore}%` : `${aggregatePercentage}%`}
                      </span>
                      <span className="text-[10px] text-slate-400 dark:text-slate-505 font-bold block">
                        Based on overall answers
                      </span>
                    </div>

                    {/* Communication & Technical Ratings */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-slate-200/60 dark:border-slate-850/80 bg-slate-50/20 dark:bg-slate-900/20 p-3.5 text-center">
                        <span className="text-[8px] font-extrabold uppercase tracking-wider text-slate-400 block mb-1">Communication</span>
                        <span className="text-lg font-black text-slate-850 dark:text-slate-200">
                          {typeof interviewDetail.communicationScore === 'number' ? `${interviewDetail.communicationScore}/10` : '—'}
                        </span>
                      </div>

                      <div className="rounded-xl border border-slate-200/60 dark:border-slate-850/80 bg-slate-50/20 dark:bg-slate-900/20 p-3.5 text-center">
                        <span className="text-[8px] font-extrabold uppercase tracking-wider text-slate-400 block mb-1">Technical</span>
                        <span className="text-lg font-black text-slate-850 dark:text-slate-200">
                          {typeof interviewDetail.technicalScore === 'number' ? `${interviewDetail.technicalScore}/10` : '—'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Column 2 & 3: Detailed Feedback Text */}
                  <div className="md:col-span-2 space-y-4">
                    {/* Summary text */}
                    {interviewDetail.feedbackSummary && (
                      <div className="space-y-1.5">
                        <h4 className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Holistic Synthesis Assessment:</h4>
                        <p className="text-xs leading-relaxed text-slate-650 dark:text-slate-350 whitespace-pre-line bg-slate-50/30 dark:bg-slate-900/20 p-4 rounded-xl border border-slate-100 dark:border-slate-850/50 font-medium">
                          {interviewDetail.feedbackSummary}
                        </p>
                      </div>
                    )}

                    {/* Strengths & Improvements lists */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Strengths list */}
                      {interviewDetail.feedbackStrengths && interviewDetail.feedbackStrengths.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="text-[9px] font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-455 flex items-center gap-1.5">
                            <Star className="h-3 w-3 fill-emerald-800 text-emerald-800" />
                            <span>Candidate Strengths</span>
                          </h4>
                          <ul className="space-y-1.5">
                            {interviewDetail.feedbackStrengths.map((str, idx) => (
                              <li key={idx} className="flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-400 leading-normal">
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                <span>{str}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Improvements list */}
                      {interviewDetail.feedbackImprovements && interviewDetail.feedbackImprovements.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="text-[9px] font-extrabold uppercase tracking-wider text-indigo-650 dark:text-indigo-400 flex items-center gap-1.5">
                            <Clock className="h-3 w-3 text-indigo-500" />
                            <span>Areas for Improvement</span>
                          </h4>
                          <ul className="space-y-1.5">
                            {interviewDetail.feedbackImprovements.map((imp, idx) => (
                              <li key={idx} className="flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-400 leading-normal">
                                <CornerDownRight className="h-3.5 w-3.5 text-indigo-500 shrink-0 mt-0.5" />
                                <span>{imp}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 dark:border-slate-850 pt-4 flex justify-between items-center">
                  <button
                    onClick={() => setCurrentQuestionIndex(0)}
                    className="flex items-center text-[10px] font-bold text-slate-400 hover:text-indigo-600 transition"
                  >
                    <ChevronLeft className="h-3.5 w-3.5 mr-0.5" /> Review Q&A Transcript
                  </button>

                  <button
                    onClick={handleCloseInterview}
                    className="inline-flex items-center justify-center rounded-lg bg-indigo-600 hover:bg-indigo-700 px-5 py-2 text-xs font-semibold text-white shadow-xs transition"
                  >
                    Return to Interview Hub
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* State 2: Configurations and past history logs */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Configure new session card */}
          <div className="lg:col-span-1">
            {!isConfiguring ? (
              <button
                onClick={() => setIsConfiguring(true)}
                className="w-full flex items-center justify-center rounded-2xl border border-dashed border-slate-250 dark:border-slate-800 p-6 text-center text-slate-500 hover:border-indigo-500 hover:text-indigo-600 transition bg-white dark:bg-[#111827] space-y-2.5 flex-col shadow-3xs"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 text-slate-400">
                  <Plus className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-xs font-bold block text-slate-800 dark:text-slate-200">Start Mock Interview</span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 block leading-normal">Generate custom interview rounds</span>
                </div>
              </button>
            ) : (
              <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/65 dark:border-slate-850/80 p-5 shadow-2xs space-y-4 animate-fade-in text-xs font-semibold text-slate-655 dark:text-slate-400">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-2">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">Setup Session</h3>
                  <button 
                    onClick={() => setIsConfiguring(false)} 
                    className="text-slate-400 hover:text-slate-600 transition"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {setupError && (
                  <div className="rounded-lg bg-rose-50 dark:bg-rose-950/20 p-2.5 text-xs font-semibold text-rose-600 border border-rose-100 dark:border-rose-900">
                    {setupError}
                  </div>
                )}

                <form onSubmit={handleStartInterview} className="space-y-3.5">
                  <div>
                    <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-450 mb-1">
                      Target Company
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Microsoft, TCS"
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-xs font-medium focus:border-indigo-500 focus:outline-none transition bg-slate-50/20 dark:bg-slate-900/40 text-slate-900 dark:text-slate-100"
                      value={setupForm.company}
                      onChange={(e) => setSetupForm({ ...setupForm, company: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-450 mb-1">
                      Job Position / Role
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Software Engineer"
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-xs font-medium focus:border-indigo-500 focus:outline-none transition bg-slate-50/20 dark:bg-slate-900/40 text-slate-900 dark:text-slate-100"
                      value={setupForm.role}
                      onChange={(e) => setSetupForm({ ...setupForm, role: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-450 mb-1">
                      Difficulty Level
                    </label>
                    <select
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-800 px-2 py-2 text-xs font-medium bg-white dark:bg-[#1f2937] text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none transition"
                      value={setupForm.difficulty}
                      onChange={(e) => setSetupForm({ ...setupForm, difficulty: e.target.value })}
                    >
                      <option value="EASY">Easy</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HARD">Hard</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={startMutation.isPending}
                    className="w-full flex items-center justify-center rounded-lg bg-indigo-600 hover:bg-indigo-700 py-2.5 text-xs font-semibold text-white shadow-xs transition"
                  >
                    {startMutation.isPending ? 'Generating rounds...' : 'Start Session'}
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* History Lists */}
          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 uppercase tracking-wider">
              <Award className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" /> 
              <span>Past Histories</span>
            </h2>
            
            {isLoadingHistory ? (
              <div className="flex justify-center py-10">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent"></div>
              </div>
            ) : history.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-slate-400 font-medium bg-white dark:bg-[#111827] shadow-3xs">
                No past sessions found. Start a mock session on the left.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {history.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => setActiveInterviewId(h.id)}
                    className="premium-card rounded-xl p-4 text-left hover:shadow-xs transition flex flex-col justify-between h-36"
                  >
                    <div className="space-y-1.5 w-full">
                      <div className="flex justify-between items-start">
                        <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 truncate max-w-[100px]">{h.company}</span>
                        <span className="text-[9px] text-slate-400 dark:text-slate-500 font-bold">
                          {new Date(h.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-450 dark:text-slate-500 font-bold leading-none mt-0.5">{h.role}</p>
                      <span className="inline-block text-[8px] font-extrabold text-slate-500 bg-slate-50 dark:bg-slate-900 px-1.5 py-0.5 rounded border border-slate-150 dark:border-slate-800 mt-1 uppercase tracking-wider">
                        {h.difficulty}
                      </span>
                    </div>

                    <div className="w-full pt-2 border-t border-slate-100 dark:border-slate-850 flex items-center justify-between mt-2 text-[9px] font-bold text-slate-405">
                      <span>Progress: {h.progress}%</span>
                      {h.progress > 0 && (
                        <span className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900 px-1.5 py-0.5 rounded">
                          Grade: {h.score}%
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
