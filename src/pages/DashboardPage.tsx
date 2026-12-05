import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Flame,
  Languages,
  MessageSquare,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { CATEGORY_LABELS, LearningCategory } from '../data/curriculum';

export interface ProgressSummary {
  totalLessonsCompleted: number;
  totalAvailableLessons: number;
  totalVocabularyLearned: number;
  masteredVocabularyCount: number;
  totalQuizzesTaken: number;
  averageQuizScore: number;
  currentStreak: number;
  longestStreak: number;
  overallCompletionPercentage: number;
  totalTutorMessages: number;
  totalPoints: number;
  categoryProgress: Array<{
    category: LearningCategory;
    completed: number;
    total: number;
    percentage: number;
    averageQuizScore: number;
  }>;
  recentQuizzes: Array<{
    id: number;
    quizId: string;
    category: string;
    level: string;
    score: number;
    totalQuestions: number;
    percentage: number;
    createdAt: string;
  }>;
  weeklyActivity: Array<{
    date: string;
    points: number;
    sessions: number;
  }>;
  achievements: Array<{
    id: string;
    title: string;
    description: string;
    unlocked: boolean;
    progressText: string;
  }>;
}

interface LessonItem {
  id: string;
  title: string;
  subtitle: string;
  category: LearningCategory;
  level: string;
  estimatedMinutes: number;
  completed: boolean;
  bestQuizScore: number | null;
}

export default function DashboardPage() {
  const { user, apiFetch } = useAuth();
  const [summary, setSummary] = useState<ProgressSummary | null>(null);
  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      setError(null);
      try {
        const [progressData, lessonsData] = await Promise.all([
          apiFetch<ProgressSummary>('/api/progress'),
          apiFetch<{ lessons: LessonItem[] }>('/api/lessons'),
        ]);
        if (active) {
          setSummary(progressData);
          setLessons(lessonsData.lessons);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load dashboard.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, [apiFetch, user?.targetLanguage]);

  const nextLesson =
    lessons.find(
      (l) => !l.completed && l.level === (user?.learningLevel || 'beginner')
    ) ||
    lessons.find((l) => !l.completed) ||
    lessons[0];

  return (
    <AppShell
      title={`Welcome, ${user?.displayName || 'Learner'}`}
      subtitle={`Active track: ${user?.targetLanguage} explained in ${user?.nativeLanguage}`}
      actions={
        <Link
          to="/tutor"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
        >
          <span>Open AI Tutor</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      }
    >
      {error && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Primary KPI Strip */}
          <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">
                Overall Completion
              </p>
              <p className="mt-2 text-3xl font-semibold text-slate-900 font-mono tabular-nums">
                {summary?.overallCompletionPercentage ?? 0}%
              </p>
              <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                {summary?.totalLessonsCompleted ?? 0} /{' '}
                {summary?.totalAvailableLessons ?? 12} modules
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">
                Vocabulary Learned
              </p>
              <p className="mt-2 text-3xl font-semibold text-slate-900 font-mono tabular-nums">
                {summary?.totalVocabularyLearned ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Saved in {user?.targetLanguage} bank
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">
                Average Quiz Score
              </p>
              <p className="mt-2 text-3xl font-semibold text-slate-900 font-mono tabular-nums">
                {summary?.totalQuizzesTaken
                  ? `${summary.averageQuizScore}%`
                  : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                {summary?.totalQuizzesTaken ?? 0} quizzes completed
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">
                  Learning Streak
                </p>
                <Flame className="w-4 h-4 text-amber-600" />
              </div>
              <p className="mt-2 text-3xl font-semibold text-slate-900 font-mono tabular-nums">
                {summary?.currentStreak ?? 0}d
              </p>
              <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                Best streak: {summary?.longestStreak ?? 0}d
              </p>
            </div>
          </section>

          {/* Main Action Workspace Split */}
          <section className="grid lg:grid-cols-12 gap-6">
            {/* Recommended Next Lesson + Quick Tools */}
            <div className="lg:col-span-7 space-y-6">
              {nextLesson && (
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-medium text-blue-700">
                      Recommended Next Module
                    </span>
                    <span className="text-xs text-slate-500">
                      {CATEGORY_LABELS[nextLesson.category]} · {nextLesson.level} ·{' '}
                      <span className="font-mono tabular-nums">
                        {nextLesson.estimatedMinutes} min
                      </span>
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-slate-900 mt-2">
                    {nextLesson.title}
                  </h2>
                  <p className="text-sm text-slate-600 mt-1.5">
                    {nextLesson.subtitle}
                  </p>
                  <div className="mt-5 flex items-center gap-3">
                    <Link
                      to={`/lessons?module=${nextLesson.id}`}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>
                        {nextLesson.completed ? 'Review Module' : 'Start Module'}
                      </span>
                    </Link>
                    <Link
                      to="/lessons"
                      className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                    >
                      Browse All Modules
                    </Link>
                  </div>
                </div>
              )}

              {/* Quick Studio Shortcuts */}
              <div className="grid sm:grid-cols-2 gap-4">
                <Link
                  to="/tutor"
                  className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors block"
                >
                  <MessageSquare className="w-5 h-5 text-blue-700" />
                  <h3 className="mt-3 text-base font-semibold text-slate-900">
                    AI Language Tutor
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    Chat or speak via microphone for instant corrections explained in {user?.nativeLanguage}.
                  </p>
                </Link>

                <Link
                  to="/translate"
                  className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors block"
                >
                  <Languages className="w-5 h-5 text-blue-700" />
                  <h3 className="mt-3 text-base font-semibold text-slate-900">
                    Contextual Translator
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    Translate between {user?.nativeLanguage} and {user?.targetLanguage} with audio playback.
                  </p>
                </Link>
              </div>
            </div>

            {/* Category Progress Breakdown */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-base font-semibold text-slate-900">
                    Category Progress
                  </h2>
                  <Link
                    to="/progress"
                    className="text-xs font-medium text-blue-700 hover:text-blue-800"
                  >
                    Full Analytics →
                  </Link>
                </div>

                <div className="space-y-4">
                  {(summary?.categoryProgress ?? []).map((cat) => (
                    <div key={cat.category}>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium text-slate-800">
                          {CATEGORY_LABELS[cat.category]}
                        </span>
                        <span className="text-slate-500 font-mono tabular-nums">
                          {cat.completed}/{cat.total} ({cat.percentage}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-700 rounded-full transition-all duration-300"
                          style={{ width: `${cat.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-slate-700" />
                  <span>
                    {(summary?.achievements ?? []).filter((a) => a.unlocked).length}{' '}
                    of {(summary?.achievements ?? []).length} milestones unlocked
                  </span>
                </span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {summary?.totalPoints ?? 0} pts
                </span>
              </div>
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
