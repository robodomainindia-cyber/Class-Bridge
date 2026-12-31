import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Server-side Gemini school assistant endpoint
  app.post('/api/assistant', async (req, res) => {
    try {
      const { prompt, role, section, schoolContext, history } = req.body as {
        prompt?: string;
        role?: string;
        section?: string;
        schoolContext?: string;
        history?: ChatMessage[];
      };

      const trimmedPrompt = typeof prompt === 'string' ? prompt.trim() : '';
      if (!trimmedPrompt) {
        res.status(400).json({ error: 'Please enter a message.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'Gemini API key is not configured in Settings > Secrets.',
        });
        return;
      }

      const safeRole = typeof role === 'string' ? role.slice(0, 32) : 'user';
      const safeSection = typeof section === 'string' ? section.slice(0, 48) : 'overview';
      const safeContext = typeof schoolContext === 'string' ? schoolContext.slice(0, 3000) : '';
      const rawPrior = Array.isArray(history)
        ? history
            .slice(-6)
            .filter(
              (m) =>
                m &&
                typeof m.text === 'string' &&
                m.text.trim().length > 0 &&
                (m.role === 'user' || m.role === 'assistant')
            )
        : [];
      // Avoid duplicating the current prompt if the caller already appended it to history
      const lastPrior = rawPrior[rawPrior.length - 1];
      const cleanedPrior =
        lastPrior && lastPrior.role === 'user' && lastPrior.text.trim() === trimmedPrompt
          ? rawPrior.slice(0, -1)
          : rawPrior;

      const priorTurns = cleanedPrior.map((m) => ({
        type: m.role === 'user' ? ('user_input' as const) : ('model_output' as const),
        content: [{ type: 'text' as const, text: m.text.slice(0, 1200) }],
      }));

      const systemInstruction = [
        'You are the built-in Gemini assistant inside ClassBridge, a modern school ERP & LMS portal.',
        `The active user role is "${safeRole}" currently viewing the "${safeSection}" module.`,
        'Help students understand lessons, write outlines/essays, and solve homework; help teachers draft lesson plans, quiz questions, notices, and rubric feedback; help parents understand school updates; and help admins summarize attendance, fees, transport, and operations.',
        'Keep responses clear, well-structured, accurate, and school-appropriate.',
        'Never invent private student records that are not provided in the live portal context below.',
        safeContext ? `\nLive portal snapshot:\n${safeContext}` : '',
      ].join('\n');

      const input =
        priorTurns.length > 0
          ? [
              ...priorTurns,
              { type: 'user_input' as const, content: [{ type: 'text' as const, text: trimmedPrompt }] },
            ]
          : trimmedPrompt;

      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input,
        system_instruction: systemInstruction,
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Received an empty response. Please try again.' });
        return;
      }

      res.json({ reply });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unexpected server error.';
      console.error('Gemini assistant error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ClassBridge server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
