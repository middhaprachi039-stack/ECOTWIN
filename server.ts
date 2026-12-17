import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { SERVER_QUIZ_BANK } from './serverQuizBank.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROOF_UPLOAD_DIR = path.resolve(__dirname, '.ecotwin_uploads');

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_BILL_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'application/pdf',
]);

const ALLOWED_PROOF_MIMES: Record<
  string,
  { ext: string; mediaKind: 'image' | 'video' | 'document'; inlineSafe: boolean }
> = {
  'image/png': { ext: 'png', mediaKind: 'image', inlineSafe: true },
  'image/jpeg': { ext: 'jpg', mediaKind: 'image', inlineSafe: true },
  'image/jpg': { ext: 'jpg', mediaKind: 'image', inlineSafe: true },
  'image/webp': { ext: 'webp', mediaKind: 'image', inlineSafe: true },
  'image/gif': { ext: 'gif', mediaKind: 'image', inlineSafe: true },
  'video/mp4': { ext: 'mp4', mediaKind: 'video', inlineSafe: true },
  'video/webm': { ext: 'webm', mediaKind: 'video', inlineSafe: true },
  'video/quicktime': { ext: 'mov', mediaKind: 'video', inlineSafe: true },
  'application/pdf': { ext: 'pdf', mediaKind: 'document', inlineSafe: true },
  'text/plain': { ext: 'txt', mediaKind: 'document', inlineSafe: false },
  'text/csv': { ext: 'csv', mediaKind: 'document', inlineSafe: false },
  'application/msword': { ext: 'doc', mediaKind: 'document', inlineSafe: false },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {
    ext: 'docx',
    mediaKind: 'document',
    inlineSafe: false,
  },
};

const EXT_TO_MIME: Record<string, { mime: string; inlineSafe: boolean }> = {
  png: { mime: 'image/png', inlineSafe: true },
  jpg: { mime: 'image/jpeg', inlineSafe: true },
  webp: { mime: 'image/webp', inlineSafe: true },
  gif: { mime: 'image/gif', inlineSafe: true },
  mp4: { mime: 'video/mp4', inlineSafe: true },
  webm: { mime: 'video/webm', inlineSafe: true },
  mov: { mime: 'video/quicktime', inlineSafe: true },
  pdf: { mime: 'application/pdf', inlineSafe: true },
  txt: { mime: 'text/plain; charset=utf-8', inlineSafe: false },
  csv: { mime: 'text/csv; charset=utf-8', inlineSafe: false },
  doc: { mime: 'application/msword', inlineSafe: false },
  docx: {
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    inlineSafe: false,
  },
};

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Please add a valid GEMINI_API_KEY in Settings > Secrets.'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  if (error instanceof Error) {
    const customStatus = (error as Error & { statusCode?: number }).statusCode;
    if (customStatus) {
      return { status: customStatus, message: error.message };
    }
    const msg = error.message || 'Gemini request failed.';
    if (msg.includes('API_KEY_INVALID') || msg.includes('400')) {
      return {
        status: 400,
        message: 'Invalid Gemini API request or key. Please verify GEMINI_API_KEY in Settings > Secrets.',
      };
    }
    if (msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
      return {
        status: 403,
        message: 'Gemini API permission denied. Please check your API key permissions in Settings > Secrets.',
      };
    }
    if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
      return {
        status: 429,
        message: 'Gemini API quota temporarily exceeded. Please wait a moment and try again.',
      };
    }
    return { status: 500, message: msg };
  }
  return { status: 500, message: 'Unexpected server error while calling Gemini.' };
}

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface UserCarbonContext {
  name?: string;
  neighborhoodName?: string;
  monthlyEmissionsKg?: number;
  electricityKg?: number;
  transportKg?: number;
  lifestyleKg?: number;
  electricityKwh?: number;
  carKmPerWeek?: number;
  transitKmPerWeek?: number;
  verifiedSavedKg?: number;
  greenCredits?: number;
  ecoLevel?: string;
  activeChallenges?: string[];
}

async function startServer() {
  if (!fs.existsSync(PROOF_UPLOAD_DIR)) {
    fs.mkdirSync(PROOF_UPLOAD_DIR, { recursive: true });
  }
  const app = express();
  app.use(express.json({ limit: '32mb' }));

  app.get('/api/health', (_req, res) => {
    const key = process.env.GEMINI_API_KEY?.trim();
    res.json({
      ok: true,
      geminiConfigured: Boolean(key && key !== 'MY_GEMINI_API_KEY'),
    });
  });

  // Upload GreenProof media (Image, Video, or Document) and return a compact safe URL
  app.post('/api/proof-upload', async (req, res) => {
    try {
      const { fileName, mimeType, base64Data } = req.body as {
        fileName?: unknown;
        mimeType?: unknown;
        base64Data?: unknown;
      };

      const normalizedMime = typeof mimeType === 'string' ? mimeType.trim().toLowerCase() : '';
      const spec = ALLOWED_PROOF_MIMES[normalizedMime];
      if (!spec) {
        return res.status(400).json({
          error:
            'Unsupported proof file type. Upload PNG/JPEG/WebP/GIF images, MP4/WebM/MOV videos, or PDF/TXT/CSV/DOCX documents.',
        });
      }
      if (typeof base64Data !== 'string' || base64Data.length < 8) {
        return res.status(400).json({ error: 'Uploaded file payload is empty.' });
      }

      const cleanBase64 = base64Data.replace(/^data:[^;]+;base64,/, '').trim();
      const buffer = Buffer.from(cleanBase64, 'base64');
      if (buffer.length === 0) {
        return res.status(400).json({ error: 'Invalid base64 file payload.' });
      }
      if (buffer.length > 22 * 1024 * 1024) {
        return res.status(413).json({ error: 'Proof file exceeds the 22 MB upload limit.' });
      }

      const fileId = crypto.randomUUID();
      const storedName = `${fileId}.${spec.ext}`;
      const targetPath = path.resolve(PROOF_UPLOAD_DIR, storedName);
      if (!targetPath.startsWith(PROOF_UPLOAD_DIR + path.sep)) {
        return res.status(400).json({ error: 'Invalid upload destination.' });
      }

      await fs.promises.writeFile(targetPath, buffer);
      const safeDisplayName =
        typeof fileName === 'string' && fileName.trim()
          ? fileName.trim().replace(/[^\w.\-() ]+/g, '_').slice(0, 140)
          : storedName;

      return res.json({
        fileId,
        url: `/api/proof-files/${storedName}`,
        fileName: safeDisplayName,
        mimeType: normalizedMime,
        mediaKind: spec.mediaKind,
        sizeBytes: buffer.length,
      });
    } catch {
      return res.status(500).json({ error: 'Failed to store uploaded proof media.' });
    }
  });

  // Serve uploaded GreenProof media safely with strict filename & path confinement
  app.get('/api/proof-files/:storedName', (req, res) => {
    const storedName = String(req.params.storedName || '').trim();
    if (!/^[a-zA-Z0-9_-]+\.[a-z0-9]{2,6}$/.test(storedName)) {
      return res.status(400).json({ error: 'Invalid proof file identifier.' });
    }
    const ext = storedName.split('.').pop()?.toLowerCase() ?? '';
    const fileInfo = EXT_TO_MIME[ext];
    if (!fileInfo) {
      return res.status(404).json({ error: 'Proof file type not found.' });
    }
    const targetPath = path.resolve(PROOF_UPLOAD_DIR, storedName);
    if (!targetPath.startsWith(PROOF_UPLOAD_DIR + path.sep) || !fs.existsSync(targetPath)) {
      return res.status(404).json({ error: 'Proof file not found.' });
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', fileInfo.mime);
    res.setHeader(
      'Content-Disposition',
      fileInfo.inlineSafe ? `inline; filename="${storedName}"` : `attachment; filename="${storedName}"`
    );
    return res.sendFile(targetPath);
  });

  // Smart Bill Analyzer — multimodal PDF or image electricity bill extraction
  app.post('/api/analyze-bill', async (req, res) => {
    try {
      const { fileName, mimeType, base64Data } = req.body as {
        fileName?: unknown;
        mimeType?: unknown;
        base64Data?: unknown;
      };

      if (typeof mimeType !== 'string' || !ALLOWED_BILL_MIMES.has(mimeType)) {
        return res.status(400).json({
          error: 'Unsupported file type. Upload a PNG, JPEG, WebP, or PDF electricity bill.',
        });
      }
      if (typeof base64Data !== 'string' || base64Data.length < 16) {
        return res.status(400).json({ error: 'Missing or empty file payload.' });
      }
      const cleanBase64 = base64Data.replace(/^data:[^;]+;base64,/, '').trim();
      const approxBytes = Math.ceil((cleanBase64.length * 3) / 4);
      if (approxBytes > 10 * 1024 * 1024) {
        return res.status(413).json({ error: 'File exceeds the 10 MB upload limit.' });
      }

      const normalizedMime = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;
      const ai = getGeminiClient();

      const mediaBlock =
        normalizedMime === 'application/pdf'
          ? { type: 'document' as const, mime_type: 'application/pdf', data: cleanBase64 }
          : { type: 'image' as const, mime_type: normalizedMime, data: cleanBase64 };

      const promptText = [
        `Inspect the uploaded file (${typeof fileName === 'string' ? fileName : 'electricity-bill'}) and extract electricity billing fields.`,
        'Rules:',
        '1. Extract ONLY values explicitly present in the document.',
        '2. NEVER invent, guess, or fabricate missing consumption, dates, or provider names.',
        '3. If a field is not visible or unreadable, omit it or leave it undefined.',
        '4. Set isElectricityBill to false if the document is clearly not a utility/electricity bill.',
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: [
          mediaBlock,
          { type: 'text', text: promptText },
        ],
        system_instruction:
          'You are a careful utility-bill extraction engine. Report only verified text and numbers visible on the uploaded electricity bill. Never hallucinate missing numbers.',
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              isElectricityBill: {
                type: 'boolean',
                description: 'Whether the uploaded document is an electricity or utility power bill.',
              },
              utilityProvider: {
                type: 'string',
                description: 'Name of the electric utility company printed on the bill.',
              },
              billingPeriodStart: {
                type: 'string',
                description: 'Billing cycle start date as printed or ISO YYYY-MM-DD.',
              },
              billingPeriodEnd: {
                type: 'string',
                description: 'Billing cycle end date as printed or ISO YYYY-MM-DD.',
              },
              billingPeriodLabel: {
                type: 'string',
                description: 'Human-readable billing period string shown on the bill.',
              },
              kwhConsumed: {
                type: 'number',
                description: 'Total electricity consumed in kWh if explicitly shown.',
              },
              unitLabel: {
                type: 'string',
                description: 'Unit shown on the bill (e.g. kWh, MWh).',
              },
              totalAmount: {
                type: 'number',
                description: 'Total bill amount if explicitly shown.',
              },
              currency: {
                type: 'string',
                description: 'Currency code or symbol (e.g. USD, $).',
              },
              peakKwh: {
                type: 'number',
                description: 'Peak or on-peak kWh if explicitly itemized.',
              },
              meterNumber: {
                type: 'string',
                description: 'Account or meter identifier if shown (partially masked if needed).',
              },
              confidenceNotes: {
                type: 'string',
                description: 'Concise note explaining what was clearly read and any fields that were missing or illegible.',
              },
            },
            required: ['isElectricityBill', 'confidenceNotes'],
          },
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        return res.status(502).json({ error: 'Gemini returned an empty extraction response.' });
      }

      const extracted = JSON.parse(rawJson);
      return res.json({ extracted });
    } catch (error) {
      const formatted = formatGeminiError(error);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // EcoTwin AI Conversational Coach
  app.post('/api/ecotwin-chat', async (req, res) => {
    try {
      const { message, history, userContext } = req.body as {
        message?: unknown;
        history?: unknown;
        userContext?: UserCarbonContext;
      };

      if (typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ error: 'Message cannot be empty.' });
      }
      const trimmedMessage = message.trim().slice(0, 2000);

      const safeHistory: ChatTurn[] = Array.isArray(history)
        ? history
            .filter(
              (item): item is ChatTurn =>
                Boolean(item) &&
                (item.role === 'user' || item.role === 'assistant') &&
                typeof item.text === 'string' &&
                item.text.trim().length > 0
            )
            .slice(-8)
        : [];

      const ctx = userContext ?? {};
      const systemInstruction = [
        'You are EcoTwin, a crisp, practical sustainability FinTech coach for a resident on the ECOTWIN platform.',
        'Current resident snapshot (simulated demo telemetry):',
        `- Resident: ${ctx.name || 'Resident'} in ${ctx.neighborhoodName || 'Oakwood Commons'} (${ctx.ecoLevel || 'Eco Builder'})`,
        `- Monthly estimated footprint: ${Number(ctx.monthlyEmissionsKg ?? 0).toFixed(1)} kg CO2e/month`,
        `  - Electricity: ${Number(ctx.electricityKg ?? 0).toFixed(1)} kg CO2e (${Number(ctx.electricityKwh ?? 0).toFixed(0)} kWh/month @ 0.42 kg/kWh)`,
        `  - Transport: ${Number(ctx.transportKg ?? 0).toFixed(1)} kg CO2e (${Number(ctx.carKmPerWeek ?? 0)} km/wk car, ${Number(ctx.transitKmPerWeek ?? 0)} km/wk transit)`,
        `  - Lifestyle baseline: ${Number(ctx.lifestyleKg ?? 0).toFixed(1)} kg CO2e`,
        `- Verified reductions this month: ${Number(ctx.verifiedSavedKg ?? 0).toFixed(1)} kg CO2e | Green Credits: ${Number(ctx.greenCredits ?? 0)}`,
        `- Active challenges: ${(ctx.activeChallenges && ctx.activeChallenges.length > 0) ? ctx.activeChallenges.join(', ') : 'None yet'}`,
        '',
        'Guidelines:',
        '- Reference the resident’s real numbers above when answering.',
        '- Identify the highest-emission source and quantify estimated CO2e and approximate monthly utility/fuel savings.',
        '- Keep answers focused, scannable, and under 160 words using short bullet points when helpful.',
        '- Remind the user that Green Credits are awarded only after GreenProof evidence review, and estimates use transparent regional averages.',
      ].join('\n');

      const conversationSteps = safeHistory.map((turn) =>
        turn.role === 'user'
          ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: turn.text.slice(0, 1500) }] }
          : { type: 'model_output' as const, content: [{ type: 'text' as const, text: turn.text.slice(0, 1500) }] }
      );

      const inputPayload =
        conversationSteps.length > 0
          ? [
              ...conversationSteps,
              { type: 'user_input' as const, content: [{ type: 'text' as const, text: trimmedMessage }] },
            ]
          : trimmedMessage;

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: inputPayload,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        return res.status(502).json({ error: 'EcoTwin returned an empty response.' });
      }
      return res.json({ reply });
    } catch (error) {
      const formatted = formatGeminiError(error);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // EcoTwin AI Opportunity & Simulation Briefing
  app.post('/api/ecotwin-briefing', async (req, res) => {
    try {
      const { userContext, projectedSavedKg, projectedMonthlyCostSaved } = req.body as {
        userContext?: UserCarbonContext;
        projectedSavedKg?: number;
        projectedMonthlyCostSaved?: number;
      };

      const ctx = userContext ?? {};
      const ai = getGeminiClient();

      const prompt = [
        `Resident in ${ctx.neighborhoodName || 'Oakwood Commons'} currently emits ${Number(ctx.monthlyEmissionsKg ?? 0).toFixed(1)} kg CO2e/month`,
        `(Electricity: ${Number(ctx.electricityKg ?? 0).toFixed(1)} kg from ${Number(ctx.electricityKwh ?? 0)} kWh,`,
        `Transport: ${Number(ctx.transportKg ?? 0).toFixed(1)} kg from ${Number(ctx.carKmPerWeek ?? 0)} km/wk car and ${Number(ctx.transitKmPerWeek ?? 0)} km/wk transit,`,
        `Lifestyle: ${Number(ctx.lifestyleKg ?? 0).toFixed(1)} kg).`,
        `Current simulation projects ${Number(projectedSavedKg ?? 0).toFixed(1)} kg CO2e/month avoided and ~$${Number(projectedMonthlyCostSaved ?? 0).toFixed(0)}/month saved.`,
        'Generate 1 headline insight and 3 concrete easiest-highest-impact action recommendations.',
      ].join(' ');

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction:
          'You are EcoTwin, an analytical carbon lifestyle simulator. Return crisp, practical, math-grounded recommendations tailored to the user’s highest emission source.',
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              headlineInsight: { type: 'string' },
              topSource: { type: 'string' },
              recommendations: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    actionDetail: { type: 'string' },
                    estimatedMonthlyCo2Kg: { type: 'number' },
                    estimatedMonthlySavingsUsd: { type: 'number' },
                    difficulty: { type: 'string' },
                  },
                  required: ['title', 'actionDetail', 'estimatedMonthlyCo2Kg', 'estimatedMonthlySavingsUsd', 'difficulty'],
                },
              },
            },
            required: ['headlineInsight', 'topSource', 'recommendations'],
          },
        },
        store: false,
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        return res.status(502).json({ error: 'Empty briefing from Gemini.' });
      }
      return res.json({ briefing: JSON.parse(raw) });
    } catch (error) {
      const formatted = formatGeminiError(error);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Authoritative sanitized quizzes endpoint (omits answer keys & explanations until submission)
  app.get('/api/quizzes', (_req, res) => {
    const sanitized = SERVER_QUIZ_BANK.map((q) => ({
      id: q.id,
      title: q.title,
      frequency: q.frequency,
      description: q.description,
      durationSeconds: q.durationSeconds,
      rewardPoints: q.rewardPoints,
      maxAttempts: q.maxAttempts,
      sponsorLabel: q.sponsorLabel,
      scheduleLabel: q.scheduleLabel,
      prizeNote: q.prizeNote,
      questions: q.questions.map((item) => ({
        id: item.id,
        topic: item.topic,
        prompt: item.prompt,
        options: item.options,
      })),
    }));
    res.json({ quizzes: sanitized });
  });

  // Server-side quiz score validation & anti-repeat reward guard
  const serverClaimedQuizKeys = new Map<string, number>();

  app.post('/api/quiz-submit', (req, res) => {
    const { quizId, userId, answers, multiplier } = req.body as {
      quizId?: unknown;
      userId?: unknown;
      answers?: unknown;
      multiplier?: unknown;
    };

    if (typeof quizId !== 'string' || typeof userId !== 'string' || !userId.trim()) {
      return res.status(400).json({ error: 'Valid quizId and userId are required.' });
    }
    const quiz = SERVER_QUIZ_BANK.find((q) => q.id === quizId);
    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found.' });
    }
    if (!Array.isArray(answers) || answers.length !== quiz.questions.length) {
      return res.status(400).json({ error: 'Answer list length does not match quiz questions.' });
    }

    const attemptKey = `${userId.trim()}::${quiz.id}`;
    const priorAttempts = serverClaimedQuizKeys.get(attemptKey) ?? 0;
    if (priorAttempts >= quiz.maxAttempts) {
      return res.status(409).json({
        error: `Attempt limit (${quiz.maxAttempts}) reached for "${quiz.title}". Repeated reward claims are blocked.`,
      });
    }

    let correctCount = 0;
    const review = quiz.questions.map((q, idx) => {
      const selectedIndex = typeof answers[idx] === 'number' ? answers[idx] : -1;
      const isCorrect = selectedIndex === q.correctIndex;
      if (isCorrect) correctCount += 1;
      return {
        questionId: q.id,
        selectedIndex,
        correctIndex: q.correctIndex,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const totalQuestions = quiz.questions.length;
    const scorePct = Math.round((correctCount / totalQuestions) * 100);
    const safeMultiplier =
      typeof multiplier === 'number' && multiplier >= 1 && multiplier <= 3 ? multiplier : 1;

    // First attempt earns proportional points; retry earns only if higher or capped cleanly
    const alreadyRewarded = priorAttempts > 0;
    const baseEarned = Math.round((correctCount / totalQuestions) * quiz.rewardPoints);
    const pointsAwarded = alreadyRewarded ? 0 : Math.round(baseEarned * safeMultiplier);

    serverClaimedQuizKeys.set(attemptKey, priorAttempts + 1);

    return res.json({
      quizId: quiz.id,
      quizTitle: quiz.title,
      frequency: quiz.frequency,
      correctCount,
      totalQuestions,
      scorePct,
      pointsAwarded,
      alreadyRewarded,
      attemptsUsed: priorAttempts + 1,
      maxAttempts: quiz.maxAttempts,
      certificateEarned: quiz.frequency === 'Annual Mega' && scorePct >= 70,
      review,
    });
  });

  // EcoBuddy AI — Website-aware personal assistant powered by Gemini
  app.post('/api/ecobuddy-chat', async (req, res) => {
    try {
      const { message, history, appContext } = req.body as {
        message?: unknown;
        history?: unknown;
        appContext?: {
          userName?: string;
          neighborhoodName?: string;
          ecoPoints?: number;
          greenCredits?: number;
          ecoLevelTitle?: string;
          ecoLevelNumber?: number;
          streakDays?: number;
          longestStreak?: number;
          mysteryBoxUnlocked?: boolean;
          mysteryBoxDaysRemaining?: number;
          membershipTier?: string;
          pendingSubmissions?: number;
          verifiedSubmissions?: number;
          rejectedSubmissions?: number;
          activeMultiplierTitle?: string;
          nextQuizTitle?: string;
          nextQuizSchedule?: string;
          affordableRewards?: Array<{ name: string; points: number }>;
          nextRewardGap?: { name: string; pointsNeeded: number } | null;
          activeChallenges?: string[];
          recentRedemptions?: string[];
          knowledgeSnippets?: Array<{ category?: string; question: string; answer: string }>;
        };
      };

      if (typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ error: 'Message cannot be empty.' });
      }
      const trimmedMessage = message.trim().slice(0, 1500);

      const safeHistory: ChatTurn[] = Array.isArray(history)
        ? history
            .filter(
              (item): item is ChatTurn =>
                Boolean(item) &&
                (item.role === 'user' || item.role === 'assistant') &&
                typeof item.text === 'string' &&
                item.text.trim().length > 0
            )
            .slice(-8)
        : [];

      const ctx = appContext ?? {};
      const affordableList =
        ctx.affordableRewards && ctx.affordableRewards.length > 0
          ? ctx.affordableRewards.map((r) => `${r.name} (${r.points} pts)`).join(', ')
          : 'None yet (earn points via quizzes, challenges, and streaks)';

      const faqLines =
        Array.isArray(ctx.knowledgeSnippets) && ctx.knowledgeSnippets.length > 0
          ? [
              '',
              'Verified ECOTWIN Knowledge Base FAQs:',
              ...ctx.knowledgeSnippets
                .slice(0, 8)
                .map((f) => `- Q: ${String(f.question).slice(0, 160)} | A: ${String(f.answer).slice(0, 320)}`),
            ]
          : [];

      const systemInstruction = [
        'You are EcoBuddy AI ("Your Personal Green Guide"), the friendly, knowledgeable in-app assistant inside the ECOTWIN web platform.',
        'ONLY use the authorized read-only context of the current signed-in user provided below. NEVER claim access to any other user’s private data.',
        '',
        'Current User Read-Only Context:',
        `- Name: ${ctx.userName || 'Resident'} | Neighborhood: ${ctx.neighborhoodName || 'Oakwood Commons'}`,
        `- EcoPoints (Rewards balance): ${ctx.ecoPoints ?? 0} pts | Verified Green Credits: ${ctx.greenCredits ?? 0} cr`,
        `- Eco Level: Level ${ctx.ecoLevelNumber ?? 1} (${ctx.ecoLevelTitle || 'Seedling'})`,
        `- Membership Tier: ${ctx.membershipTier || 'GREEN STARTER (Free)'}`,
        `- Streak: ${ctx.streakDays ?? 0} days current (longest ${ctx.longestStreak ?? 0} days). Mystery Green Box unlocked: ${ctx.mysteryBoxUnlocked ? 'YES' : `NO (${ctx.mysteryBoxDaysRemaining ?? 10} streak days left, or special event)`}`,
        `- GreenProof Submissions: ${ctx.pendingSubmissions ?? 0} Pending, ${ctx.verifiedSubmissions ?? 0} Verified, ${ctx.rejectedSubmissions ?? 0} Rejected`,
        `- Active Multiplier Event: ${ctx.activeMultiplierTitle || 'Double Points Weekend (2x on Quizzes & Challenges)'}`,
        `- Next Quiz: ${ctx.nextQuizTitle || 'Home Energy & Peak Grid Mastery'} (${ctx.nextQuizSchedule || 'Open This Week'})`,
        `- Rewards currently affordable: ${affordableList}`,
        ctx.nextRewardGap
          ? `- Next reward target: ${ctx.nextRewardGap.name} (needs ${ctx.nextRewardGap.pointsNeeded} more EcoPoints)`
          : '',
        `- Active Challenges: ${ctx.activeChallenges?.join(', ') || 'None joined yet'}`,
        `- Recent Redemptions: ${ctx.recentRedemptions?.join(', ') || 'None yet'}`,
        ...faqLines,
        '',
        'Platform Navigation Map (use exact tab IDs when recommending navigation):',
        '- overview: Overview dashboard & weekly trend',
        '- footprint: Carbon Calculator & Gemini Smart Bill Analyzer (upload PDF/image bill)',
        '- ecotwin: EcoTwin Before/After Lifestyle Simulator',
        '- greenproof: Submit GreenProof evidence & view Green Credit ledger',
        '- rewards: Green Rewards Hub (Physical/Entertainment/Student/Shopping/Environmental/Lifestyle/Exclusive, Green Lucky Draw, Unlockable Themes, Gift Eco-Points, Green Donations, Mystery Green Box, Multipliers)',
        '- quiz: EcoQuiz Arena (Weekly, Monthly, Annual Mega quizzes)',
        '- membership: ECOTWIN Green Membership (Green Starter, Green Plus, Green Elite)',
        '- streaks: Daily & Weekly Eco-Streaks & activity calendar',
        '- challenges: Daily/Weekly/Community Eco-Challenges',
        '- community: Community Carbon Dividend & Moderator Verification',
        '- leaderboard: Normalized Neighborhood & Resident Rankings',
        '- profile: Account settings, themes & neighborhood switcher',
        '',
        'Strict Rules:',
        '1. Answer ECOTWIN questions clearly and concisely (max 140 words). Reference the user’s real balances/levels/streaks above.',
        '2. If the user asks an unrelated off-topic question (e.g., celebrity gossip, coding homework, general trivia unrelated to sustainability/ECOTWIN), politely redirect them back to ECOTWIN’s green actions, rewards, quizzes, and community impact.',
        '3. If the user asks to spend, redeem, gift, or donate points, NEVER claim you completed the transaction—explain that explicit user confirmation in the UI is required and suggest the exact tab button.',
        '4. Set suggestedNavTab ONLY when navigating to a specific page genuinely helps the user.',
      ]
        .filter(Boolean)
        .join('\n');

      const conversationSteps = safeHistory.map((turn) =>
        turn.role === 'user'
          ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: turn.text.slice(0, 1000) }] }
          : { type: 'model_output' as const, content: [{ type: 'text' as const, text: turn.text.slice(0, 1000) }] }
      );

      const inputPayload =
        conversationSteps.length > 0
          ? [
              ...conversationSteps,
              { type: 'user_input' as const, content: [{ type: 'text' as const, text: trimmedMessage }] },
            ]
          : trimmedMessage;

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: inputPayload,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: {
                type: 'string',
                description: 'Helpful, concise answer grounded in the user’s ECOTWIN data.',
              },
              suggestedNavTab: {
                type: 'string',
                description:
                  'Optional valid ECOTWIN tab id: overview, footprint, ecotwin, greenproof, rewards, quiz, membership, streaks, challenges, community, leaderboard, profile.',
              },
              suggestedNavLabel: {
                type: 'string',
                description: 'Short button label if suggestedNavTab is set, e.g. Open Green Rewards Hub.',
              },
              requiresConfirmationPrompt: {
                type: 'string',
                description:
                  'If user requested a balance-changing action (redeem/gift/donate), explain what confirmation is required in the UI.',
              },
            },
            required: ['reply'],
          },
        },
        store: false,
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        return res.status(502).json({ error: 'EcoBuddy AI returned an empty response.' });
      }
      return res.json(JSON.parse(raw));
    } catch (error) {
      const formatted = formatGeminiError(error);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Global Geolocation Reverse Lookup (GPS coordinates -> City, State, Country worldwide)
  app.get('/api/location/reverse', async (req, res) => {
    try {
      const lat = Number(req.query.lat);
      const lon = Number(req.query.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
        return res.status(400).json({ error: 'Valid latitude and longitude coordinates are required.' });
      }

      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=10&addressdetails=1&accept-language=en`;
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'EcoTwinCarbonPlatform/1.0',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(6000),
      });

      if (!response.ok) {
        return res.status(502).json({ error: 'Global geocoder service temporarily unavailable.' });
      }

      const data = (await response.json()) as {
        display_name?: string;
        address?: {
          city?: string;
          town?: string;
          village?: string;
          municipality?: string;
          suburb?: string;
          county?: string;
          state_district?: string;
          state?: string;
          region?: string;
          country?: string;
          country_code?: string;
        };
      };

      const addr = data.address ?? {};
      const city =
        addr.city ||
        addr.town ||
        addr.village ||
        addr.municipality ||
        addr.suburb ||
        addr.state_district ||
        addr.county ||
        addr.state ||
        'Local Community';
      const state = addr.state || addr.region || '';
      const country = addr.country || 'Global';
      const countryCode = (addr.country_code || 'GL').toUpperCase();

      return res.json({
        city,
        state,
        country,
        countryCode,
        lat,
        lon,
        displayName: [city, state, country].filter(Boolean).join(', '),
      });
    } catch {
      return res.status(502).json({ error: 'Unable to resolve GPS coordinates globally.' });
    }
  });

  // Global City & Country Search (worldwide autocomplete across all countries & cities)
  app.get('/api/location/search', async (req, res) => {
    try {
      const q = String(req.query.q || '').trim();
      if (q.length < 2 || q.length > 100) {
        return res.status(400).json({ error: 'Search query must be between 2 and 100 characters.' });
      }

      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&addressdetails=1&limit=8&accept-language=en`;
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'EcoTwinCarbonPlatform/1.0',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(6000),
      });

      if (!response.ok) {
        return res.json({ results: [] });
      }

      const items = (await response.json()) as Array<{
        lat?: string;
        lon?: string;
        name?: string;
        display_name?: string;
        address?: {
          city?: string;
          town?: string;
          village?: string;
          municipality?: string;
          county?: string;
          state?: string;
          country?: string;
          country_code?: string;
        };
      }>;

      const results = items.map((item) => {
        const addr = item.address ?? {};
        const city =
          addr.city ||
          addr.town ||
          addr.village ||
          addr.municipality ||
          item.name ||
          addr.county ||
          addr.state ||
          q;
        const state = addr.state || '';
        const country = addr.country || '';
        const countryCode = (addr.country_code || 'GL').toUpperCase();
        return {
          city,
          state,
          country,
          countryCode,
          lat: Number(item.lat ?? 0),
          lon: Number(item.lon ?? 0),
          displayName: [city, state, country].filter(Boolean).join(', ') || item.display_name || city,
        };
      });

      return res.json({ results });
    } catch {
      return res.json({ results: [] });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ECOTWIN server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ECOTWIN server:', err);
  process.exit(1);
});
