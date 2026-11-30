// Vercel function: POST /api/evaluate (same behaviour as the Express route).
import { aiEnabled, evaluate } from '../server/evaluate.js';

export const config = { maxDuration: 15 };

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'method not allowed' });
    return;
  }
  if (!aiEnabled()) {
    res.status(501).json({ error: 'key not set' });
    return;
  }
  let body = req.body || {};
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  const result = await evaluate(body);
  res.status(result.status).json(result.body);
}
