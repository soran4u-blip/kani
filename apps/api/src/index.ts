import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import { assertProductionSecrets, config } from './config.js';
import { initRepository, repo } from './db/index.js';
import { authRouter } from './modules/auth/routes.js';
import { charactersRouter } from './modules/characters/routes.js';
import { conversationsRouter } from './modules/conversations/routes.js';
import { memoryRouter } from './modules/memory/routes.js';
import { subscriptionsRouter } from './modules/subscriptions/routes.js';
import { safetyRouter } from './modules/safety/routes.js';
import { adminRouter } from './modules/admin/routes.js';
import { onboardingRouter } from './modules/onboarding/routes.js';
import { companionRouter } from './modules/companion/routes.js';
import { voiceRouter } from './modules/voice/routes.js';
import { attachLiveVoiceServer } from './modules/voice/live.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webDistDir = path.resolve(__dirname, '../../mobile/dist');

const app = express();

app.use(cors());
// Voice recordings and chat photo attachments are larger than regular JSON payloads.
app.use('/api/voice', express.json({ limit: '8mb' }));
app.use('/api/conversations', express.json({ limit: '6mb' }));
app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'kurdish-ai-companion-api',
    aiProvider: config.ai.provider,
    storage: repo().kind,
    voiceProvider: config.voice.provider,
  });
});

app.use('/api/auth', authRouter);
app.use('/api/characters', charactersRouter);
app.use('/api/conversations', conversationsRouter);
app.use('/api/memories', memoryRouter);
app.use('/api/subscriptions', subscriptionsRouter);
app.use('/api/safety', safetyRouter);
app.use('/api/admin', adminRouter);
app.use('/api/onboarding', onboardingRouter);
app.use('/api/companion', companionRouter);
app.use('/api/voice', voiceRouter);

if (fs.existsSync(webDistDir)) {
  app.use(express.static(webDistDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path === '/health') return next();
    const indexPath = path.join(webDistDir, 'index.html');
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath);
      return;
    }
    next();
  });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  // Body parser errors (bad JSON, body too large) carry their own 4xx status.
  const status = (err as { status?: number; type?: string })?.status;
  if (status && status >= 400 && status < 500) {
    if (!res.headersSent) {
      res.status(status).json({ error: status === 413 ? 'Request too large' : 'Invalid request body' });
    }
    return;
  }
  console.error('[API] Unhandled error:', err);
  if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
  else res.end();
});

async function start() {
  assertProductionSecrets();
  const storage = await initRepository();
  const server = http.createServer(app);
  attachLiveVoiceServer(server);
  server.listen(config.port, '0.0.0.0', () => {
    console.log(
      `[API] Kurdish AI Companion listening on http://0.0.0.0:${config.port} (AI=${config.ai.provider}, voice=${config.voice.provider}, storage=${storage.kind})`,
    );
  });
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
