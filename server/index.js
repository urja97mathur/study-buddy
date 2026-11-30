// Study Buddy server: serves the built frontend and two small API routes.
// Runs with no keys at all. ANTHROPIC_API_KEY only switches on the optional AI check.
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { evaluate, aiEnabled } from './evaluate.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ai: aiEnabled() });
});

app.post('/api/evaluate', async (req, res) => {
  if (!aiEnabled()) {
    res.status(501).json({ error: 'key not set' });
    return;
  }
  const result = await evaluate(req.body || {});
  res.status(result.status).json(result.body);
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'not found' }));

if (fs.existsSync(path.join(DIST, 'index.html'))) {
  app.use(express.static(DIST, { index: false, maxAge: '1h' }));
  app.get('*', (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
} else {
  app.get('/', (_req, res) =>
    res
      .type('text')
      .send('Study Buddy API is running. Build the frontend with `npm run build`, or use `npm run dev` and open :5173.'),
  );
}

app.listen(PORT, () => {
  console.log(`Study Buddy on http://localhost:${PORT} (AI check: ${aiEnabled() ? 'on' : 'key not set'})`);
});
