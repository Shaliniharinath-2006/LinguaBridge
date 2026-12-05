import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  activityLogs,
  chatMessages,
  lessonProgress,
  quizAttempts,
  translationHistory,
  users,
  vocabularyBank,
} from './schema.ts';
import { LESSON_CATALOG, LearningCategory } from '../data/curriculum.ts';

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function getPreviousDateString(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

export async function getOrCreateFirebaseUser(
  uid: string,
  email: string,
  displayName?: string
) {
  try {
    const safeName =
      displayName && displayName.trim().length > 0
        ? displayName.trim()
        : email.split('@')[0] || 'Learner';

    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    if (existing.length > 0) {
      return existing[0];
    }

    // Check if an account with the same email already exists (link smoothly)
    const byEmail = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);

    if (byEmail.length > 0) {
      const updated = await db
        .update(users)
        .set({ uid, updatedAt: new Date() })
        .where(eq(users.id, byEmail[0].id))
        .returning();
      return updated[0];
    }

    const result = await db
      .insert(users)
      .values({
        uid,
        email: email.toLowerCase(),
        displayName: safeName,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: email.toLowerCase(),
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database error in getOrCreateFirebaseUser:', error);
    throw new Error('Unable to access user profile.', { cause: error });
  }
}

export async function findUserByEmail(email: string) {
  try {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database error in findUserByEmail:', error);
    throw new Error('Unable to look up account.', { cause: error });
  }
}

export async function findUserByUid(uid: string) {
  try {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database error in findUserByUid:', error);
    throw new Error('Unable to look up user session.', { cause: error });
  }
}

export async function createEmailUser(params: {
  uid: string;
  email: string;
  displayName: string;
  passwordHash: string;
}) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid: params.uid,
        email: params.email.toLowerCase(),
        displayName: params.displayName.trim(),
        passwordHash: params.passwordHash,
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database error in createEmailUser:', error);
    throw new Error('Unable to register user account.', { cause: error });
  }
}

export async function updateUserProfile(
  userId: number,
  updates: {
    displayName?: string;
    nativeLanguage?: string;
    targetLanguage?: string;
    learningLevel?: string;
    dailyGoalMinutes?: number;
    onboardingCompleted?: boolean;
  }
) {
  try {
    const result = await db
      .update(users)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database error in updateUserProfile:', error);
    throw new Error('Unable to update user preferences.', { cause: error });
  }
}

export async function recordUserActivity(
  userId: number,
  activityType: 'tutor' | 'lesson' | 'quiz' | 'translation' | 'vocab',
  points: number
) {
  try {
    const today = getTodayDateString();
    await db.insert(activityLogs).values({
      userId,
      activityDate: today,
      activityType,
      points,
    });

    const userRows = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    const user = userRows[0];
    if (!user) return;

    const yesterday = getPreviousDateString(today);
    let nextStreak = user.currentStreak;
    if (user.lastActiveDate === today) {
      nextStreak = Math.max(user.currentStreak, 1);
    } else if (user.lastActiveDate === yesterday) {
      nextStreak = user.currentStreak + 1;
    } else {
      nextStreak = 1;
    }

    const nextLongest = Math.max(user.longestStreak, nextStreak);
    await db
      .update(users)
      .set({
        currentStreak: nextStreak,
        longestStreak: nextLongest,
        lastActiveDate: today,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  } catch (error) {
    console.error('Database error in recordUserActivity:', error);
    throw new Error('Unable to log learning activity.', { cause: error });
  }
}

export async function getChatMessagesForUser(
  userId: number,
  targetLanguage: string
) {
  try {
    return await db
      .select()
      .from(chatMessages)
      .where(
        and(
          eq(chatMessages.userId, userId),
          eq(chatMessages.targetLanguage, targetLanguage)
        )
      )
      .orderBy(chatMessages.id)
      .limit(60);
  } catch (error) {
    console.error('Database error in getChatMessagesForUser:', error);
    throw new Error('Unable to load conversation history.', { cause: error });
  }
}

export async function saveChatMessage(params: {
  userId: number;
  role: 'user' | 'assistant';
  content: string;
  correction?: string | null;
  explanation?: string | null;
  examplesJson?: string | null;
  targetLanguage: string;
  nativeLanguage: string;
  inputSource?: 'text' | 'voice';
}) {
  try {
    const rows = await db
      .insert(chatMessages)
      .values({
        userId: params.userId,
        role: params.role,
        content: params.content,
        correction: params.correction ?? null,
        explanation: params.explanation ?? null,
        examplesJson: params.examplesJson ?? null,
        targetLanguage: params.targetLanguage,
        nativeLanguage: params.nativeLanguage,
        inputSource: params.inputSource ?? 'text',
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database error in saveChatMessage:', error);
    throw new Error('Unable to save message.', { cause: error });
  }
}

export async function clearChatMessagesForLanguage(
  userId: number,
  targetLanguage: string
) {
  try {
    await db
      .delete(chatMessages)
      .where(
        and(
          eq(chatMessages.userId, userId),
          eq(chatMessages.targetLanguage, targetLanguage)
        )
      );
  } catch (error) {
    console.error('Database error in clearChatMessagesForLanguage:', error);
    throw new Error('Unable to clear conversation history.', { cause: error });
  }
}

export async function completeLessonForUser(params: {
  userId: number;
  lessonId: string;
  category: string;
  level: string;
  targetLanguage: string;
  nativeLanguage: string;
  wordsLearned: Array<{
    term: string;
    translation: string;
    phonetic?: string;
    exampleSentence?: string;
  }>;
}) {
  try {
    const existing = await db
      .select()
      .from(lessonProgress)
      .where(
        and(
          eq(lessonProgress.userId, params.userId),
          eq(lessonProgress.lessonId, params.lessonId),
          eq(lessonProgress.targetLanguage, params.targetLanguage)
        )
      )
      .limit(1);

    if (existing.length === 0) {
      await db.insert(lessonProgress).values({
        userId: params.userId,
        lessonId: params.lessonId,
        category: params.category,
        level: params.level,
        targetLanguage: params.targetLanguage,
        completed: true,
        wordsLearned: params.wordsLearned.length,
      });
    }

    // Add newly studied vocabulary words if not already saved for this user+language
    const currentVocab = await db
      .select()
      .from(vocabularyBank)
      .where(
        and(
          eq(vocabularyBank.userId, params.userId),
          eq(vocabularyBank.targetLanguage, params.targetLanguage)
        )
      );

    const existingTerms = new Set(
      currentVocab.map((v) => v.term.trim().toLowerCase())
    );

    const newWords = params.wordsLearned.filter(
      (w) => w.term && !existingTerms.has(w.term.trim().toLowerCase())
    );

    if (newWords.length > 0) {
      await db.insert(vocabularyBank).values(
        newWords.map((w) => ({
          userId: params.userId,
          term: w.term.trim(),
          translation: w.translation.trim(),
          phonetic: w.phonetic ?? null,
          exampleSentence: w.exampleSentence ?? null,
          targetLanguage: params.targetLanguage,
          nativeLanguage: params.nativeLanguage,
          category: params.category,
          mastered: true,
        }))
      );
    }

    await recordUserActivity(params.userId, 'lesson', 25);
  } catch (error) {
    console.error('Database error in completeLessonForUser:', error);
    throw new Error('Unable to record lesson completion.', { cause: error });
  }
}

export async function saveQuizAttemptForUser(params: {
  userId: number;
  quizId: string;
  category: string;
  level: string;
  targetLanguage: string;
  score: number;
  totalQuestions: number;
}) {
  try {
    const percentage =
      params.totalQuestions > 0
        ? Math.round((params.score / params.totalQuestions) * 100)
        : 0;

    const rows = await db
      .insert(quizAttempts)
      .values({
        userId: params.userId,
        quizId: params.quizId,
        category: params.category,
        level: params.level,
        targetLanguage: params.targetLanguage,
        score: params.score,
        totalQuestions: params.totalQuestions,
        percentage,
      })
      .returning();

    await recordUserActivity(params.userId, 'quiz', 20 + params.score * 5);
    return rows[0];
  } catch (error) {
    console.error('Database error in saveQuizAttemptForUser:', error);
    throw new Error('Unable to record quiz results.', { cause: error });
  }
}

export async function getVocabularyForUser(
  userId: number,
  targetLanguage: string
) {
  try {
    return await db
      .select()
      .from(vocabularyBank)
      .where(
        and(
          eq(vocabularyBank.userId, userId),
          eq(vocabularyBank.targetLanguage, targetLanguage)
        )
      )
      .orderBy(desc(vocabularyBank.id));
  } catch (error) {
    console.error('Database error in getVocabularyForUser:', error);
    throw new Error('Unable to fetch vocabulary bank.', { cause: error });
  }
}

export async function addVocabularyWordForUser(params: {
  userId: number;
  term: string;
  translation: string;
  phonetic?: string;
  exampleSentence?: string;
  targetLanguage: string;
  nativeLanguage: string;
  category?: string;
}) {
  try {
    const existing = await db
      .select()
      .from(vocabularyBank)
      .where(
        and(
          eq(vocabularyBank.userId, params.userId),
          eq(vocabularyBank.targetLanguage, params.targetLanguage),
          eq(vocabularyBank.term, params.term.trim())
        )
      )
      .limit(1);

    if (existing.length > 0) {
      return existing[0];
    }

    const rows = await db
      .insert(vocabularyBank)
      .values({
        userId: params.userId,
        term: params.term.trim(),
        translation: params.translation.trim(),
        phonetic: params.phonetic ?? null,
        exampleSentence: params.exampleSentence ?? null,
        targetLanguage: params.targetLanguage,
        nativeLanguage: params.nativeLanguage,
        category: params.category ?? 'vocabulary',
        mastered: true,
      })
      .returning();

    await recordUserActivity(params.userId, 'vocab', 10);
    return rows[0];
  } catch (error) {
    console.error('Database error in addVocabularyWordForUser:', error);
    throw new Error('Unable to save vocabulary word.', { cause: error });
  }
}

export async function toggleVocabularyMasteredForUser(
  userId: number,
  vocabId: number,
  mastered: boolean
) {
  try {
    const rows = await db
      .update(vocabularyBank)
      .set({ mastered })
      .where(
        and(eq(vocabularyBank.id, vocabId), eq(vocabularyBank.userId, userId))
      )
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database error in toggleVocabularyMasteredForUser:', error);
    throw new Error('Unable to update vocabulary status.', { cause: error });
  }
}

export async function saveTranslationForUser(params: {
  userId: number;
  sourceText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  literalMeaning?: string;
  usageNotes?: string;
}) {
  try {
    const rows = await db
      .insert(translationHistory)
      .values({
        userId: params.userId,
        sourceText: params.sourceText,
        translatedText: params.translatedText,
        sourceLanguage: params.sourceLanguage,
        targetLanguage: params.targetLanguage,
        literalMeaning: params.literalMeaning ?? null,
        usageNotes: params.usageNotes ?? null,
      })
      .returning();

    await recordUserActivity(params.userId, 'translation', 8);
    return rows[0];
  } catch (error) {
    console.error('Database error in saveTranslationForUser:', error);
    throw new Error('Unable to save translation history.', { cause: error });
  }
}

export async function getTranslationHistoryForUser(userId: number) {
  try {
    return await db
      .select()
      .from(translationHistory)
      .where(eq(translationHistory.userId, userId))
      .orderBy(desc(translationHistory.id))
      .limit(20);
  } catch (error) {
    console.error('Database error in getTranslationHistoryForUser:', error);
    throw new Error('Unable to load translation history.', { cause: error });
  }
}

export async function getLessonsOverviewForUser(
  userId: number,
  targetLanguage: string
) {
  try {
    const completedRows = await db
      .select()
      .from(lessonProgress)
      .where(
        and(
          eq(lessonProgress.userId, userId),
          eq(lessonProgress.targetLanguage, targetLanguage)
        )
      );

    const quizRows = await db
      .select()
      .from(quizAttempts)
      .where(
        and(
          eq(quizAttempts.userId, userId),
          eq(quizAttempts.targetLanguage, targetLanguage)
        )
      )
      .orderBy(desc(quizAttempts.id));

    const completedMap = new Map(completedRows.map((r) => [r.lessonId, r]));
    const bestQuizMap = new Map<string, number>();
    for (const q of quizRows) {
      const prev = bestQuizMap.get(q.quizId) ?? -1;
      if (q.percentage > prev) {
        bestQuizMap.set(q.quizId, q.percentage);
      }
    }

    return LESSON_CATALOG.map((lesson) => ({
      ...lesson,
      completed: completedMap.has(lesson.id),
      completedAt: completedMap.get(lesson.id)?.completedAt ?? null,
      bestQuizScore: bestQuizMap.get(lesson.id) ?? null,
    }));
  } catch (error) {
    console.error('Database error in getLessonsOverviewForUser:', error);
    throw new Error('Unable to load curriculum progress.', { cause: error });
  }
}

export async function getProgressSummaryForUser(
  userId: number,
  targetLanguage: string
) {
  try {
    const [userRows, lessonsRows, quizRows, vocabRows, chatRows, logsRows] =
      await Promise.all([
        db.select().from(users).where(eq(users.id, userId)).limit(1),
        db
          .select()
          .from(lessonProgress)
          .where(
            and(
              eq(lessonProgress.userId, userId),
              eq(lessonProgress.targetLanguage, targetLanguage)
            )
          ),
        db
          .select()
          .from(quizAttempts)
          .where(
            and(
              eq(quizAttempts.userId, userId),
              eq(quizAttempts.targetLanguage, targetLanguage)
            )
          )
          .orderBy(desc(quizAttempts.id)),
        db
          .select()
          .from(vocabularyBank)
          .where(
            and(
              eq(vocabularyBank.userId, userId),
              eq(vocabularyBank.targetLanguage, targetLanguage)
            )
          ),
        db
          .select()
          .from(chatMessages)
          .where(
            and(
              eq(chatMessages.userId, userId),
              eq(chatMessages.targetLanguage, targetLanguage),
              eq(chatMessages.role, 'user')
            )
          ),
        db
          .select()
          .from(activityLogs)
          .where(eq(activityLogs.userId, userId))
          .orderBy(desc(activityLogs.id))
          .limit(200),
      ]);

    const user = userRows[0];
    const totalAvailableLessons = LESSON_CATALOG.length;
    const completedLessonIds = new Set(lessonsRows.map((l) => l.lessonId));
    const totalLessonsCompleted = completedLessonIds.size;

    const totalVocabularyLearned = vocabRows.length;
    const masteredVocabularyCount = vocabRows.filter((v) => v.mastered).length;

    const totalQuizzesTaken = quizRows.length;
    const averageQuizScore =
      totalQuizzesTaken > 0
        ? Math.round(
            quizRows.reduce((sum, q) => sum + q.percentage, 0) /
              totalQuizzesTaken
          )
        : 0;

    // Category-wise progress calculated directly from completed lessons vs catalog lessons per category
    const categories: LearningCategory[] = [
      'vocabulary',
      'grammar',
      'phrases',
      'conversations',
    ];

    const categoryProgress = categories.map((category) => {
      const catLessons = LESSON_CATALOG.filter((l) => l.category === category);
      const completedCount = catLessons.filter((l) =>
        completedLessonIds.has(l.id)
      ).length;
      const catQuizzes = quizRows.filter((q) => q.category === category);
      const avgScore =
        catQuizzes.length > 0
          ? Math.round(
              catQuizzes.reduce((s, q) => s + q.percentage, 0) /
                catQuizzes.length
            )
          : 0;
      return {
        category,
        completed: completedCount,
        total: catLessons.length,
        percentage:
          catLessons.length > 0
            ? Math.round((completedCount / catLessons.length) * 100)
            : 0,
        averageQuizScore: avgScore,
      };
    });

    const overallCompletionPercentage =
      totalAvailableLessons > 0
        ? Math.round((totalLessonsCompleted / totalAvailableLessons) * 100)
        : 0;

    // Last 7 days real activity trend
    const dailyMap = new Map<string, { date: string; points: number; sessions: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - i);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, {
        date: key.slice(5),
        points: 0,
        sessions: 0,
      });
    }
    for (const log of logsRows) {
      const bucket = dailyMap.get(log.activityDate);
      if (bucket) {
        bucket.points += log.points;
        bucket.sessions += 1;
      }
    }

    const totalPoints = logsRows.reduce((sum, l) => sum + l.points, 0);

    const achievements = [
      {
        id: 'first-lesson',
        title: 'First Module Complete',
        description: 'Complete your first structured lesson module.',
        unlocked: totalLessonsCompleted >= 1,
        progressText: `${Math.min(totalLessonsCompleted, 1)} / 1`,
      },
      {
        id: 'vocab-collector',
        title: 'Word Collector',
        description: 'Add 10 vocabulary words to your personal bank.',
        unlocked: totalVocabularyLearned >= 10,
        progressText: `${Math.min(totalVocabularyLearned, 10)} / 10`,
      },
      {
        id: 'quiz-sharp',
        title: 'Quiz Accuracy',
        description: 'Score 75% or higher on a module quiz.',
        unlocked: quizRows.some((q) => q.percentage >= 75),
        progressText: quizRows.some((q) => q.percentage >= 75)
          ? 'Achieved'
          : '0 / 1',
      },
      {
        id: 'tutor-conversationalist',
        title: 'Active Conversationalist',
        description: 'Exchange 5 practice messages with the AI Tutor.',
        unlocked: chatRows.length >= 5,
        progressText: `${Math.min(chatRows.length, 5)} / 5`,
      },
      {
        id: 'streak-builder',
        title: 'Consistent Habit',
        description: 'Maintain a 3-day learning streak.',
        unlocked: (user?.longestStreak ?? 0) >= 3,
        progressText: `${Math.min(user?.longestStreak ?? 0, 3)} / 3 days`,
      },
      {
        id: 'curriculum-scholar',
        title: 'Curriculum Scholar',
        description: 'Complete 6 structured modules in your target language.',
        unlocked: totalLessonsCompleted >= 6,
        progressText: `${Math.min(totalLessonsCompleted, 6)} / 6`,
      },
    ];

    return {
      totalLessonsCompleted,
      totalAvailableLessons,
      totalVocabularyLearned,
      masteredVocabularyCount,
      totalQuizzesTaken,
      averageQuizScore,
      currentStreak: user?.currentStreak ?? 0,
      longestStreak: user?.longestStreak ?? 0,
      overallCompletionPercentage,
      totalTutorMessages: chatRows.length,
      totalPoints,
      categoryProgress,
      recentQuizzes: quizRows.slice(0, 8),
      weeklyActivity: Array.from(dailyMap.values()),
      achievements,
    };
  } catch (error) {
    console.error('Database error in getProgressSummaryForUser:', error);
    throw new Error('Unable to compute learning statistics.', { cause: error });
  }
}
