import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  displayName: text('display_name').notNull(),
  passwordHash: text('password_hash'),
  nativeLanguage: text('native_language').notNull().default('English'),
  targetLanguage: text('target_language').notNull().default('Spanish'),
  learningLevel: text('learning_level').notNull().default('beginner'),
  onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
  dailyGoalMinutes: integer('daily_goal_minutes').notNull().default(15),
  currentStreak: integer('current_streak').notNull().default(0),
  longestStreak: integer('longest_streak').notNull().default(0),
  lastActiveDate: text('last_active_date'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const chatMessages = pgTable('chat_messages', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  role: text('role').notNull(),
  content: text('content').notNull(),
  correction: text('correction'),
  explanation: text('explanation'),
  examplesJson: text('examples_json'),
  targetLanguage: text('target_language').notNull(),
  nativeLanguage: text('native_language').notNull(),
  inputSource: text('input_source').notNull().default('text'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const lessonProgress = pgTable('lesson_progress', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  lessonId: text('lesson_id').notNull(),
  category: text('category').notNull(),
  level: text('level').notNull(),
  targetLanguage: text('target_language').notNull(),
  completed: boolean('completed').notNull().default(true),
  wordsLearned: integer('words_learned').notNull().default(0),
  completedAt: timestamp('completed_at').defaultNow().notNull(),
});

export const quizAttempts = pgTable('quiz_attempts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  quizId: text('quiz_id').notNull(),
  category: text('category').notNull(),
  level: text('level').notNull(),
  targetLanguage: text('target_language').notNull(),
  score: integer('score').notNull(),
  totalQuestions: integer('total_questions').notNull(),
  percentage: integer('percentage').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const vocabularyBank = pgTable('vocabulary_bank', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  term: text('term').notNull(),
  translation: text('translation').notNull(),
  phonetic: text('phonetic'),
  exampleSentence: text('example_sentence'),
  targetLanguage: text('target_language').notNull(),
  nativeLanguage: text('native_language').notNull(),
  category: text('category').notNull().default('vocabulary'),
  mastered: boolean('mastered').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const translationHistory = pgTable('translation_history', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  sourceText: text('source_text').notNull(),
  translatedText: text('translated_text').notNull(),
  sourceLanguage: text('source_language').notNull(),
  targetLanguage: text('target_language').notNull(),
  literalMeaning: text('literal_meaning'),
  usageNotes: text('usage_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const activityLogs = pgTable('activity_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  activityDate: text('activity_date').notNull(),
  activityType: text('activity_type').notNull(),
  points: integer('points').notNull().default(10),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  chatMessages: many(chatMessages),
  lessonProgress: many(lessonProgress),
  quizAttempts: many(quizAttempts),
  vocabularyBank: many(vocabularyBank),
  translationHistory: many(translationHistory),
  activityLogs: many(activityLogs),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  user: one(users, {
    fields: [chatMessages.userId],
    references: [users.id],
  }),
}));

export const lessonProgressRelations = relations(lessonProgress, ({ one }) => ({
  user: one(users, {
    fields: [lessonProgress.userId],
    references: [users.id],
  }),
}));

export const quizAttemptsRelations = relations(quizAttempts, ({ one }) => ({
  user: one(users, {
    fields: [quizAttempts.userId],
    references: [users.id],
  }),
}));

export const vocabularyBankRelations = relations(vocabularyBank, ({ one }) => ({
  user: one(users, {
    fields: [vocabularyBank.userId],
    references: [users.id],
  }),
}));

export const translationHistoryRelations = relations(
  translationHistory,
  ({ one }) => ({
    user: one(users, {
      fields: [translationHistory.userId],
      references: [users.id],
    }),
  })
);

export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
  user: one(users, {
    fields: [activityLogs.userId],
    references: [users.id],
  }),
}));
