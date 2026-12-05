import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { AudioPlayerButton } from '../components/AudioPlayerButton';
import { useAuth } from '../context/AuthContext';
import {
  CATEGORY_LABELS,
  LEVEL_LABELS,
  LearningCategory,
  LearningLevel,
} from '../data/curriculum';

interface LessonOverview {
  id: string;
  title: string;
  subtitle: string;
  category: LearningCategory;
  level: LearningLevel;
  estimatedMinutes: number;
  wordCount: number;
  completed: boolean;
  bestQuizScore: number | null;
}

interface LessonContent {
  overview: string;
  culturalNote: string;
  items: Array<{
    term: string;
    translation: string;
    phonetic: string;
    exampleTarget: string;
    exampleNative: string;
    grammarTip: string;
  }>;
  dialogue: Array<{
    speaker: string;
    lineTarget: string;
    lineNative: string;
  }>;
  quiz: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

interface VocabRow {
  id: number;
  term: string;
  translation: string;
  phonetic: string | null;
  exampleSentence: string | null;
  category: string;
  mastered: boolean;
}

export default function LessonsPage() {
  const { user, apiFetch } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [viewMode, setViewMode] = useState<'modules' | 'vocabulary'>('modules');
  const [lessons, setLessons] = useState<LessonOverview[]>([]);
  const [vocabBank, setVocabBank] = useState<VocabRow[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<'all' | LearningCategory>('all');
  const [levelFilter, setLevelFilter] = useState<'all' | LearningLevel>('all');
  const [loadingList, setLoadingList] = useState(true);

  // Active lesson study state
  const [activeLesson, setActiveLesson] = useState<LessonOverview | null>(null);
  const [lessonContent, setLessonContent] = useState<LessonContent | null>(null);
  const [loadingLesson, setLoadingLesson] = useState(false);
  const [studyTab, setStudyTab] = useState<'cards' | 'dialogue' | 'quiz'>('cards');

  // Quiz state
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [savingCompletion, setSavingCompletion] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCurriculum = async () => {
    setLoadingList(true);
    setError(null);
    try {
      const [lessonsData, vocabData] = await Promise.all([
        apiFetch<{ lessons: LessonOverview[] }>('/api/lessons'),
        apiFetch<{ words: VocabRow[] }>('/api/vocabulary'),
      ]);
      setLessons(lessonsData.lessons);
      setVocabBank(vocabData.words);
      return lessonsData.lessons;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load lessons.'
      );
      return [];
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    void loadCurriculum().then((loaded) => {
      const requestedModule = searchParams.get('module');
      if (requestedModule) {
        const match = loaded.find((l) => l.id === requestedModule);
        if (match) {
          void openLesson(match);
        }
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.targetLanguage]);

  const openLesson = async (lesson: LessonOverview) => {
    setActiveLesson(lesson);
    setLessonContent(null);
    setStudyTab('cards');
    setAnswers({});
    setQuizSubmitted(false);
    setLoadingLesson(true);
    setError(null);
    try {
      const data = await apiFetch<{
        lesson: LessonOverview;
        content: LessonContent;
      }>(`/api/lessons/${lesson.id}`);
      setLessonContent(data.content);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load lesson content.'
      );
    } finally {
      setLoadingLesson(false);
    }
  };

  const closeLesson = () => {
    setActiveLesson(null);
    setLessonContent(null);
    if (searchParams.has('module')) {
      setSearchParams({});
    }
  };

  const handleMarkCompleted = async () => {
    if (!activeLesson || !lessonContent || savingCompletion) return;
    setSavingCompletion(true);
    setError(null);
    try {
      await apiFetch(`/api/lessons/${activeLesson.id}/complete`, {
        method: 'POST',
        body: JSON.stringify({
          words: lessonContent.items.map((item) => ({
            term: item.term,
            translation: item.translation,
            phonetic: item.phonetic,
            exampleSentence: item.exampleTarget,
          })),
        }),
      });
      await loadCurriculum();
      setActiveLesson((prev) => (prev ? { ...prev, completed: true } : null));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save lesson completion.'
      );
    } finally {
      setSavingCompletion(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!activeLesson || !lessonContent || quizSubmitted) return;
    const total = lessonContent.quiz.length;
    let correctCount = 0;
    lessonContent.quiz.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) {
        correctCount += 1;
      }
    });

    setQuizSubmitted(true);
    try {
      await apiFetch(`/api/lessons/${activeLesson.id}/quiz`, {
        method: 'POST',
        body: JSON.stringify({ score: correctCount, totalQuestions: total }),
      });
      if (!activeLesson.completed) {
        await handleMarkCompleted();
      } else {
        await loadCurriculum();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not submit quiz attempt.'
      );
    }
  };

  const toggleMastered = async (word: VocabRow) => {
    try {
      const res = await apiFetch<{ word: VocabRow }>(
        `/api/vocabulary/${word.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ mastered: !word.mastered }),
        }
      );
      setVocabBank((prev) =>
        prev.map((w) => (w.id === word.id ? res.word : w))
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update word status.'
      );
    }
  };

  const filteredLessons = lessons.filter((l) => {
    const catOk = categoryFilter === 'all' || l.category === categoryFilter;
    const lvlOk = levelFilter === 'all' || l.level === levelFilter;
    return catOk && lvlOk;
  });

  if (activeLesson) {
    const score =
      lessonContent?.quiz.reduce(
        (acc, q, idx) => acc + (answers[idx] === q.correctIndex ? 1 : 0),
        0
      ) ?? 0;

    return (
      <AppShell
        title={activeLesson.title}
        subtitle={`${CATEGORY_LABELS[activeLesson.category]} · ${LEVEL_LABELS[activeLesson.level]} · ${user?.targetLanguage}`}
        actions={
          <button
            type="button"
            onClick={closeLesson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Modules</span>
          </button>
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

        {loadingLesson || !lessonContent ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 flex flex-col items-center justify-center text-sm text-slate-600 gap-3">
            <Loader2 className="w-6 h-6 animate-spin text-blue-700" />
            <span>
              Preparing {user?.targetLanguage} lesson with {user?.nativeLanguage}{' '}
              explanations...
            </span>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Overview Header */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-sm text-slate-700 leading-relaxed">
                  {lessonContent.overview}
                </p>
                <p className="text-xs text-slate-500 mt-2">
                  Cultural Note: {lessonContent.culturalNote}
                </p>
              </div>
              <div className="shrink-0">
                {activeLesson.completed ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Module Completed</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleMarkCompleted}
                    disabled={savingCompletion}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    {savingCompletion && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    )}
                    <span>Mark Module Complete</span>
                  </button>
                )}
              </div>
            </div>

            {/* Study Mode Tabs */}
            <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              {(
                [
                  { id: 'cards', label: '01. Study Items' },
                  { id: 'dialogue', label: '02. Daily Dialogue' },
                  { id: 'quiz', label: '03. Interactive Quiz' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStudyTab(tab.id)}
                  className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    studyTab === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Study Cards */}
            {studyTab === 'cards' && (
              <div className="grid md:grid-cols-2 gap-4">
                {lessonContent.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-semibold text-slate-900">
                            {item.term}
                          </h3>
                          <p className="text-xs font-mono text-slate-500 mt-0.5">
                            {item.phonetic}
                          </p>
                        </div>
                        <AudioPlayerButton
                          text={item.term}
                          language={user?.targetLanguage || 'Spanish'}
                          label="Listen"
                          compact
                        />
                      </div>
                      <p className="text-sm font-medium text-blue-700 mt-2">
                        {item.translation}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm text-slate-800">
                          {item.exampleTarget}
                        </p>
                        <AudioPlayerButton
                          text={item.exampleTarget}
                          language={user?.targetLanguage || 'Spanish'}
                          label="Example"
                          compact
                        />
                      </div>
                      <p className="text-xs text-slate-500">
                        {item.exampleNative}
                      </p>
                      <p className="text-xs text-slate-600 pt-1">
                        Tip: {item.grammarTip}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Dialogue */}
            {studyTab === 'dialogue' && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h3 className="text-base font-semibold text-slate-900">
                  Real-World Conversation Practice
                </h3>
                <div className="divide-y divide-slate-100">
                  {lessonContent.dialogue.map((line, idx) => (
                    <div
                      key={idx}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-xs font-semibold text-blue-700">
                          {line.speaker}
                        </p>
                        <p className="text-base font-medium text-slate-900 mt-0.5">
                          {line.lineTarget}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {line.lineNative}
                        </p>
                      </div>
                      <div className="shrink-0">
                        <AudioPlayerButton
                          text={line.lineTarget}
                          language={user?.targetLanguage || 'Spanish'}
                          label="Play Line"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Interactive Quiz */}
            {studyTab === 'quiz' && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-slate-900">
                    Module Knowledge Check
                  </h3>
                  {quizSubmitted && (
                    <span className="text-sm font-semibold text-blue-700 font-mono tabular-nums">
                      Score: {score} / {lessonContent.quiz.length} (
                      {Math.round((score / lessonContent.quiz.length) * 100)}%)
                    </span>
                  )}
                </div>

                <div className="space-y-6">
                  {lessonContent.quiz.map((q, qIdx) => {
                    const chosen = answers[qIdx];
                    return (
                      <div
                        key={qIdx}
                        className="pb-6 border-b border-slate-100 last:border-none last:pb-0"
                      >
                        <p className="text-sm font-semibold text-slate-900 mb-3">
                          {qIdx + 1}. {q.question}
                        </p>
                        <div className="grid sm:grid-cols-2 gap-2.5">
                          {q.options.map((opt, optIdx) => {
                            const isSelected = chosen === optIdx;
                            const isCorrect = q.correctIndex === optIdx;
                            let stateStyle =
                              'border-slate-200 bg-white hover:border-slate-300 text-slate-800';
                            if (quizSubmitted) {
                              if (isCorrect) {
                                stateStyle =
                                  'border-emerald-600 bg-emerald-50 text-emerald-900';
                              } else if (isSelected && !isCorrect) {
                                stateStyle =
                                  'border-rose-500 bg-rose-50 text-rose-900';
                              }
                            } else if (isSelected) {
                              stateStyle =
                                'border-blue-700 bg-blue-50 text-blue-900';
                            }

                            return (
                              <button
                                key={optIdx}
                                type="button"
                                disabled={quizSubmitted}
                                onClick={() =>
                                  setAnswers((prev) => ({
                                    ...prev,
                                    [qIdx]: optIdx,
                                  }))
                                }
                                className={`text-left px-4 py-3 text-sm rounded-lg border transition-colors cursor-pointer ${stateStyle}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {quizSubmitted && (
                          <p className="mt-2.5 text-xs text-slate-600">
                            {chosen === q.correctIndex ? 'Correct — ' : 'Note — '}
                            {q.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  {quizSubmitted ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAnswers({});
                        setQuizSubmitted(false);
                      }}
                      className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                      Retake Quiz
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={
                        Object.keys(answers).length < lessonContent.quiz.length
                      }
                      onClick={handleSubmitQuiz}
                      className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Submit Quiz Answers
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Structured Lessons"
      subtitle={`Curriculum for ${user?.targetLanguage} (${user?.nativeLanguage} explanations)`}
      actions={
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setViewMode('modules')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
              viewMode === 'modules'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Modules ({lessons.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('vocabulary')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
              viewMode === 'vocabulary'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Vocabulary Bank ({vocabBank.length})
          </button>
        </div>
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

      {viewMode === 'modules' ? (
        <div className="space-y-6">
          {/* Editorial Visual Strip */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex items-center">
              <img
                src="/src/assets/images/lesson_vocab_editorial_1796482920007.jpg"
                alt="Study flashcards and notebook"
                referrerPolicy="no-referrer"
                className="w-32 h-28 object-cover shrink-0"
              />
              <div className="p-4">
                <p className="text-sm font-semibold text-slate-900">
                  Vocabulary &amp; Grammar Foundations
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  Structured study cards with phonetics, native tips, and quizzes.
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex items-center">
              <img
                src="/src/assets/images/lesson_culture_cafe_1796482920163.jpg"
                alt="Cafe phrasebook conversation"
                referrerPolicy="no-referrer"
                className="w-32 h-28 object-cover shrink-0"
              />
              <div className="p-4">
                <p className="text-sm font-semibold text-slate-900">
                  Phrases &amp; Daily Conversations
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  Real-world dialogues with native audio playback on every line.
                </p>
              </div>
            </div>
          </div>

          {/* Filter Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', label: 'All Categories' },
                  { id: 'vocabulary', label: 'Vocabulary' },
                  { id: 'grammar', label: 'Grammar' },
                  { id: 'phrases', label: 'Common Phrases' },
                  { id: 'conversations', label: 'Daily Conversations' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    categoryFilter === cat.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['all', 'beginner', 'intermediate', 'advanced'] as const).map(
                (lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevelFilter(lvl)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      levelFilter === lvl
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lvl === 'all' ? 'All Levels' : LEVEL_LABELS[lvl]}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Modules Grid */}
          {loadingList ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredLessons.map((lesson) => (
                <div
                  key={lesson.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span>
                        {CATEGORY_LABELS[lesson.category]} ·{' '}
                        {LEVEL_LABELS[lesson.level]}
                      </span>
                      {lesson.completed && (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Done</span>
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 mt-2">
                      {lesson.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {lesson.subtitle}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-500 font-mono tabular-nums">
                      {lesson.estimatedMinutes}m
                      {lesson.bestQuizScore !== null
                        ? ` · Quiz ${lesson.bestQuizScore}%`
                        : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => void openLesson(lesson)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{lesson.completed ? 'Review' : 'Study'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Vocabulary Bank */
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Saved {user?.targetLanguage} Vocabulary
            </h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {vocabBank.length} words
            </span>
          </div>

          {vocabBank.length === 0 ? (
            <div className="py-12 text-center">
              <Sparkles className="w-6 h-6 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-900">
                Your vocabulary bank is empty
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Complete a lesson module or save words from the AI Tutor and Translator.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {vocabBank.map((word) => (
                <div
                  key={word.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {word.term}
                      </span>
                      {word.phonetic && (
                        <span className="text-xs font-mono text-slate-500">
                          {word.phonetic}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {word.translation}
                    </p>
                    {word.exampleSentence && (
                      <p className="text-xs text-slate-500 mt-1">
                        {word.exampleSentence}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <AudioPlayerButton
                      text={word.term}
                      language={user?.targetLanguage || 'Spanish'}
                      label="Play"
                      compact
                    />
                    <button
                      type="button"
                      onClick={() => void toggleMastered(word)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer whitespace-nowrap ${
                        word.mastered
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      {word.mastered ? 'Mastered' : 'Reviewing'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
