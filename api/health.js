// Vercel function: GET /api/health (same response as the Express server).
import { aiEnabled } from '../server/evaluate.js';

export default function handler(_req, res) {
  res.status(200).json({ ok: true, ai: aiEnabled() });
}
