import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  LESSON_CATALOG,
  SUPPORTED_LANGUAGES,
} from './src/data/curriculum.ts';
import {
  addVocabularyWordForUser,
  clearChatMessagesForLanguage,
  completeLessonForUser,
  createEmailUser,
  findUserByEmail,
  getChatMessagesForUser,
  getLessonsOverviewForUser,
  getProgressSummaryForUser,
  getTranslationHistoryForUser,
  getVocabularyForUser,
  recordUserActivity,
  saveChatMessage,
  saveQuizAttemptForUser,
  saveTranslationForUser,
  toggleVocabularyMasteredForUser,
  updateUserProfile,
} from './src/db/repository.ts';
import {
  GeneratedLessonContent,
  generateLessonContentWithGemini,
  generateTutorReply,
  synthesizeSpeechWithGemini,
  transcribeAudioWithGemini,
  translateTextWithGemini,
} from './src/lib/gemini.ts';
import {
  AuthRequest,
  hashPassword,
  requireAuth,
  sanitizeUser,
  signSessionToken,
  verifyPassword,
} from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const lessonCache = new Map<string, GeneratedLessonContent>();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '15mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Public email/password registration
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { email, password, displayName } = req.body ?? {};
      if (
        typeof email !== 'string' ||
        !email.includes('@') ||
        typeof password !== 'string' ||
        password.length < 6 ||
        typeof displayName !== 'string' ||
        displayName.trim().length < 2
      ) {
        return res.status(400).json({
          error:
            'Please provide a valid name, email address, and password (minimum 6 characters).',
        });
      }

      const existing = await findUserByEmail(email.trim());
      if (existing) {
        return res.status(409).json({
          error: 'An account with this email already exists. Please sign in.',
        });
      }

      const uid = `local:${crypto.randomUUID()}`;
      const passwordHash = hashPassword(password);
      const user = await createEmailUser({
        uid,
        email: email.trim(),
        displayName: displayName.trim(),
        passwordHash,
      });

      const token = signSessionToken({ uid: user.uid, email: user.email });
      res.status(201).json({ token, user: sanitizeUser(user) });
    } catch (error: unknown) {
      console.error('Register error:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Unable to create account right now.',
      });
    }
  });

  // Public email/password login
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body ?? {};
      if (typeof email !== 'string' || typeof password !== 'string') {
        return res
          .status(400)
          .json({ error: 'Email and password are required.' });
      }

      const user = await findUserByEmail(email.trim());
      if (!user || !user.passwordHash) {
        return res.status(401).json({
          error:
            'Invalid email or password. If you signed up with Google, use Google Sign-In.',
        });
      }

      const valid = verifyPassword(password, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const token = signSessionToken({ uid: user.uid, email: user.email });
      res.json({ token, user: sanitizeUser(user) });
    } catch (error: unknown) {
      console.error('Login error:', error);
      res.status(500).json({
        error:
          error instanceof Error ? error.message : 'Unable to sign in right now.',
      });
    }
  });

  // Current authenticated user profile (also syncs Firebase Google users)
  app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: req.dbUser });
  });

  // Update user profile & language preferences
  app.put('/api/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const {
        displayName,
        nativeLanguage,
        targetLanguage,
        learningLevel,
        dailyGoalMinutes,
        onboardingCompleted,
      } = req.body ?? {};

      const validLanguageNames = new Set(
        SUPPORTED_LANGUAGES.map((l) => l.name)
      );
      const updates: Parameters<typeof updateUserProfile>[1] = {};

      if (typeof displayName === 'string' && displayName.trim().length >= 2) {
        updates.displayName = displayName.trim();
      }
      if (
        typeof nativeLanguage === 'string' &&
        validLanguageNames.has(nativeLanguage)
      ) {
        updates.nativeLanguage = nativeLanguage;
      }
      if (
        typeof targetLanguage === 'string' &&
        validLanguageNames.has(targetLanguage)
      ) {
        updates.targetLanguage = targetLanguage;
      }
      if (
        learningLevel === 'beginner' ||
        learningLevel === 'intermediate' ||
        learningLevel === 'advanced'
      ) {
        updates.learningLevel = learningLevel;
      }
      if (
        typeof dailyGoalMinutes === 'number' &&
        dailyGoalMinutes >= 5 &&
        dailyGoalMinutes <= 180
      ) {
        updates.dailyGoalMinutes = Math.round(dailyGoalMinutes);
      }
      if (typeof onboardingCompleted === 'boolean') {
        updates.onboardingCompleted = onboardingCompleted;
      }

      const updated = await updateUserProfile(user.id, updates);
      res.json({ user: sanitizeUser(updated) });
    } catch (error: unknown) {
      console.error('Profile update error:', error);
      res.status(500).json({
        error:
          error instanceof Error ? error.message : 'Failed to update profile.',
      });
    }
  });

  // Dashboard & Progress summary
  app.get('/api/progress', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const summary = await getProgressSummaryForUser(
        user.id,
        user.targetLanguage
      );
      res.json(summary);
    } catch (error: unknown) {
      console.error('Progress error:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Failed to load learning progress.',
      });
    }
  });

  // AI Tutor conversation history
  app.get('/api/tutor/history', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const messages = await getChatMessagesForUser(
        user.id,
        user.targetLanguage
      );
      res.json({
        messages: messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          correction: m.correction,
          explanation: m.explanation,
          examples: m.examplesJson ? JSON.parse(m.examplesJson) : [],
          inputSource: m.inputSource,
          createdAt: m.createdAt,
        })),
      });
    } catch (error: unknown) {
      console.error('Tutor history error:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Failed to load conversation history.',
      });
    }
  });

  app.delete(
    '/api/tutor/history',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const user = req.dbUser!;
        await clearChatMessagesForLanguage(user.id, user.targetLanguage);
        res.json({ cleared: true });
      } catch (error: unknown) {
        console.error('Clear history error:', error);
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Failed to clear conversation history.',
        });
      }
    }
  );

  // AI Tutor chat message
  app.post('/api/tutor/chat', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const { message, inputSource } = req.body ?? {};
      if (typeof message !== 'string' || message.trim().length === 0) {
        return res.status(400).json({ error: 'Message text is required.' });
      }

      const trimmedMessage = message.trim();
      const source = inputSource === 'voice' ? 'voice' : 'text';

      const priorHistory = await getChatMessagesForUser(
        user.id,
        user.targetLanguage
      );

      const userSaved = await saveChatMessage({
        userId: user.id,
        role: 'user',
        content: trimmedMessage,
        targetLanguage: user.targetLanguage,
        nativeLanguage: user.nativeLanguage,
        inputSource: source,
      });

      const tutorPayload = await generateTutorReply({
        message: trimmedMessage,
        nativeLanguage: user.nativeLanguage,
        targetLanguage: user.targetLanguage,
        learningLevel: user.learningLevel,
        history: priorHistory.map((h) => ({
          role: h.role,
          content: h.content,
        })),
      });

      const assistantSaved = await saveChatMessage({
        userId: user.id,
        role: 'assistant',
        content: tutorPayload.reply,
        correction: tutorPayload.correction,
        explanation: tutorPayload.explanation,
        examplesJson: JSON.stringify(tutorPayload.examples),
        targetLanguage: user.targetLanguage,
        nativeLanguage: user.nativeLanguage,
        inputSource: 'text',
      });

      await recordUserActivity(user.id, 'tutor', 15);

      res.json({
        userMessage: {
          id: userSaved.id,
          role: userSaved.role,
          content: userSaved.content,
          inputSource: userSaved.inputSource,
          createdAt: userSaved.createdAt,
        },
        assistantMessage: {
          id: assistantSaved.id,
          role: assistantSaved.role,
          content: assistantSaved.content,
          correction: assistantSaved.correction,
          explanation: assistantSaved.explanation,
          examples: tutorPayload.examples,
          keyVocabulary: tutorPayload.keyVocabulary,
          createdAt: assistantSaved.createdAt,
        },
      });
    } catch (error: unknown) {
      console.error('Tutor chat error:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Unable to reach AI Tutor right now.',
      });
    }
  });

  // Speech-to-Text transcription
  app.post(
    '/api/speech/transcribe',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const user = req.dbUser!;
        const { audioBase64, mimeType } = req.body ?? {};
        if (typeof audioBase64 !== 'string' || audioBase64.length === 0) {
          return res.status(400).json({ error: 'Audio data is required.' });
        }

        const transcript = await transcribeAudioWithGemini({
          audioBase64,
          mimeType: typeof mimeType === 'string' ? mimeType : 'audio/webm',
          expectedLanguage: user.targetLanguage,
        });

        res.json({ transcript });
      } catch (error: unknown) {
        console.error('Transcribe error:', error);
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Unable to transcribe audio recording.',
        });
      }
    }
  );

  // Text-to-Speech synthesis
  app.post('/api/speech/tts', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const { text, language } = req.body ?? {};
      if (typeof text !== 'string' || text.trim().length === 0) {
        return res.status(400).json({ error: 'Text is required for audio.' });
      }

      const targetLangName =
        typeof language === 'string' && language.trim().length > 0
          ? language.trim()
          : user.targetLanguage;

      const langMeta = SUPPORTED_LANGUAGES.find(
        (l) => l.name.toLowerCase() === targetLangName.toLowerCase()
      );

      const audio = await synthesizeSpeechWithGemini({
        text: text.trim().slice(0, 1200),
        language: targetLangName,
        voiceName: langMeta?.voiceName,
      });

      res.json(audio);
    } catch (error: unknown) {
      console.error('TTS error:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Unable to synthesize speech audio.',
      });
    }
  });

  // Text-to-Text Translation
  app.post('/api/translate', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const { text, sourceLanguage, targetLanguage } = req.body ?? {};
      if (typeof text !== 'string' || text.trim().length === 0) {
        return res.status(400).json({ error: 'Text to translate is required.' });
      }

      const srcLang =
        typeof sourceLanguage === 'string' && sourceLanguage.trim()
          ? sourceLanguage.trim()
          : user.nativeLanguage;
      const dstLang =
        typeof targetLanguage === 'string' && targetLanguage.trim()
          ? targetLanguage.trim()
          : user.targetLanguage;

      const translation = await translateTextWithGemini({
        text: text.trim().slice(0, 2000),
        sourceLanguage: srcLang,
        targetLanguage: dstLang,
      });

      const saved = await saveTranslationForUser({
        userId: user.id,
        sourceText: text.trim(),
        translatedText: translation.translatedText,
        sourceLanguage: srcLang,
        targetLanguage: dstLang,
        literalMeaning: translation.literalMeaning,
        usageNotes: translation.usageNotes,
      });

      res.json({
        translation,
        record: saved,
      });
    } catch (error: unknown) {
      console.error('Translation error:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Unable to translate text right now.',
      });
    }
  });

  app.get(
    '/api/translate/history',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const user = req.dbUser!;
        const history = await getTranslationHistoryForUser(user.id);
        res.json({ history });
      } catch (error: unknown) {
        console.error('Translation history error:', error);
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Failed to load translation history.',
        });
      }
    }
  );

  // Structured Lessons & Quizzes
  app.get('/api/lessons', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const lessons = await getLessonsOverviewForUser(
        user.id,
        user.targetLanguage
      );
      res.json({ lessons });
    } catch (error: unknown) {
      console.error('Lessons list error:', error);
      res.status(500).json({
        error:
          error instanceof Error ? error.message : 'Failed to load lessons.',
      });
    }
  });

  app.get(
    '/api/lessons/:lessonId',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const user = req.dbUser!;
        const lessonId = String(req.params.lessonId);
        const catalogItem = LESSON_CATALOG.find((l) => l.id === lessonId);
        if (!catalogItem) {
          return res.status(404).json({ error: 'Lesson module not found.' });
        }

        const cacheKey = `${lessonId}:${user.targetLanguage}:${user.nativeLanguage}`;
        let content = lessonCache.get(cacheKey);

        if (!content) {
          content = await generateLessonContentWithGemini({
            lessonTitle: catalogItem.title,
            category: catalogItem.category,
            level: catalogItem.level,
            topicPrompt: catalogItem.topicPrompt,
            targetLanguage: user.targetLanguage,
            nativeLanguage: user.nativeLanguage,
          });
          lessonCache.set(cacheKey, content);
        }

        res.json({
          lesson: catalogItem,
          content,
        });
      } catch (error: unknown) {
        console.error('Lesson detail error:', error);
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Unable to prepare lesson content.',
        });
      }
    }
  );

  app.post(
    '/api/lessons/:lessonId/complete',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const user = req.dbUser!;
        const lessonId = String(req.params.lessonId);
        const catalogItem = LESSON_CATALOG.find((l) => l.id === lessonId);
        if (!catalogItem) {
          return res.status(404).json({ error: 'Lesson module not found.' });
        }

        const words = Array.isArray(req.body?.words) ? req.body.words : [];
        await completeLessonForUser({
          userId: user.id,
          lessonId: catalogItem.id,
          category: catalogItem.category,
          level: catalogItem.level,
          targetLanguage: user.targetLanguage,
          nativeLanguage: user.nativeLanguage,
          wordsLearned: words,
        });

        const summary = await getProgressSummaryForUser(
          user.id,
          user.targetLanguage
        );
        res.json({ completed: true, summary });
      } catch (error: unknown) {
        console.error('Complete lesson error:', error);
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Failed to save lesson progress.',
        });
      }
    }
  );

  app.post(
    '/api/lessons/:lessonId/quiz',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const user = req.dbUser!;
        const lessonId = String(req.params.lessonId);
        const catalogItem = LESSON_CATALOG.find((l) => l.id === lessonId);
        if (!catalogItem) {
          return res.status(404).json({ error: 'Lesson module not found.' });
        }

        const { score, totalQuestions } = req.body ?? {};
        if (
          typeof score !== 'number' ||
          typeof totalQuestions !== 'number' ||
          totalQuestions <= 0
        ) {
          return res.status(400).json({ error: 'Valid quiz score required.' });
        }

        const attempt = await saveQuizAttemptForUser({
          userId: user.id,
          quizId: catalogItem.id,
          category: catalogItem.category,
          level: catalogItem.level,
          targetLanguage: user.targetLanguage,
          score: Math.max(0, Math.min(score, totalQuestions)),
          totalQuestions,
        });

        const summary = await getProgressSummaryForUser(
          user.id,
          user.targetLanguage
        );
        res.json({ attempt, summary });
      } catch (error: unknown) {
        console.error('Save quiz error:', error);
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Failed to record quiz score.',
        });
      }
    }
  );

  // Vocabulary Bank
  app.get('/api/vocabulary', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const words = await getVocabularyForUser(user.id, user.targetLanguage);
      res.json({ words });
    } catch (error: unknown) {
      console.error('Vocabulary list error:', error);
      res.status(500).json({
        error:
          error instanceof Error ? error.message : 'Failed to load vocabulary.',
      });
    }
  });

  app.post('/api/vocabulary', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const { term, translation, phonetic, exampleSentence, category } =
        req.body ?? {};
      if (
        typeof term !== 'string' ||
        !term.trim() ||
        typeof translation !== 'string' ||
        !translation.trim()
      ) {
        return res
          .status(400)
          .json({ error: 'Term and translation are required.' });
      }

      const saved = await addVocabularyWordForUser({
        userId: user.id,
        term,
        translation,
        phonetic,
        exampleSentence,
        targetLanguage: user.targetLanguage,
        nativeLanguage: user.nativeLanguage,
        category,
      });

      res.status(201).json({ word: saved });
    } catch (error: unknown) {
      console.error('Add vocabulary error:', error);
      res.status(500).json({
        error:
          error instanceof Error ? error.message : 'Failed to save word.',
      });
    }
  });

  app.patch(
    '/api/vocabulary/:id',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const user = req.dbUser!;
        const id = Number(req.params.id);
        const mastered = Boolean(req.body?.mastered);
        if (!Number.isFinite(id)) {
          return res.status(400).json({ error: 'Invalid vocabulary ID.' });
        }
        const updated = await toggleVocabularyMasteredForUser(
          user.id,
          id,
          mastered
        );
        if (!updated) {
          return res.status(404).json({ error: 'Vocabulary word not found.' });
        }
        res.json({ word: updated });
      } catch (error: unknown) {
        console.error('Update vocabulary error:', error);
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Failed to update vocabulary status.',
        });
      }
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LinguaBridge server listening on http://localhost:${PORT}`);
  });
}

startServer();
