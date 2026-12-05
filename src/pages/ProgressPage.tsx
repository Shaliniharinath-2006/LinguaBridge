import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Flame } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { CATEGORY_LABELS } from '../data/curriculum';
import { ProgressSummary } from './DashboardPage';

export default function ProgressPage() {
  const { user, apiFetch } = useAuth();
  const [summary, setSummary] = useState<ProgressSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch<ProgressSummary>('/api/progress')
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load statistics.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiFetch, user?.targetLanguage]);

  const categoryChartData = (summary?.categoryProgress ?? []).map((c) => ({
    name: CATEGORY_LABELS[c.category],
    completion: c.percentage,
    quizAvg: c.averageQuizScore,
  }));

  return (
    <AppShell
      title="Learning Progress & Analytics"
      subtitle={`Calculated from your saved ${user?.targetLanguage} lessons, quizzes, tutor chats, and vocabulary`}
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
        <div className="space-y-6">
          <div className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      ) : (
        <div className="space-y-8">
          {/* Summary Numbers */}
          <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Completion</p>
              <p className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
                {summary?.overallCompletionPercentage ?? 0}%
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Lessons Done</p>
              <p className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
                {summary?.totalLessonsCompleted ?? 0} /{' '}
                {summary?.totalAvailableLessons ?? 12}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Words Learned</p>
              <p className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
                {summary?.totalVocabularyLearned ?? 0}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Avg Quiz Score</p>
              <p className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
                {summary?.totalQuizzesTaken
                  ? `${summary.averageQuizScore}%`
                  : '—'}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5 col-span-2 lg:col-span-1">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-500">Current Streak</p>
                <Flame className="w-4 h-4 text-amber-600" />
              </div>
              <p className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
                {summary?.currentStreak ?? 0} days
              </p>
            </div>
          </section>

          {/* Recharts Analytics */}
          <section className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-semibold text-slate-900">
                7-Day Study Activity
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 mb-5">
                Daily learning points earned across tutor, lessons, quizzes, and translation
              </p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={summary?.weeklyActivity ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 12, fill: '#64748b' }}
                    />
                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#e2e8f0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="points"
                      name="Study Points"
                      stroke="#1d4ed8"
                      fill="#dbeafe"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Category-Wise Progress (%)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 mb-5">
                Completion percentage and quiz accuracy by curriculum category
              </p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: '#64748b' }}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 12, fill: '#64748b' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#e2e8f0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="completion"
                      name="Lesson Completion %"
                      fill="#1d4ed8"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="quizAvg"
                      name="Quiz Average %"
                      fill="#059669"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Quiz History & Achievements */}
          <section className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-semibold text-slate-900 mb-4">
                Recent Quiz Scores
              </h2>
              {(summary?.recentQuizzes ?? []).length === 0 ? (
                <p className="text-sm text-slate-500">
                  Complete a quiz inside any lesson module to see your score history here.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="pb-2.5 font-medium">Module</th>
                        <th className="pb-2.5 font-medium">Level</th>
                        <th className="pb-2.5 font-medium text-right">Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(summary?.recentQuizzes ?? []).map((q) => (
                        <tr key={q.id}>
                          <td className="py-3 font-medium text-slate-900">
                            {q.quizId}
                          </td>
                          <td className="py-3 text-xs text-slate-600 capitalize">
                            {q.level}
                          </td>
                          <td className="py-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {q.score}/{q.totalQuestions} ({q.percentage}%)
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-semibold text-slate-900 mb-4">
                Achievements &amp; Milestones
              </h2>
              <div className="space-y-3">
                {(summary?.achievements ?? []).map((ach) => (
                  <div
                    key={ach.id}
                    className={`p-3.5 rounded-lg border flex items-center justify-between gap-4 ${
                      ach.unlocked
                        ? 'border-emerald-200 bg-emerald-50/60'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {ach.unlocked ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                      ) : (
                        <Award className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {ach.title}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {ach.description}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-600 shrink-0">
                      {ach.unlocked ? 'Unlocked' : ach.progressText}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
