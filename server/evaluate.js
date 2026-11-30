// Optional AI check. Filled in during phase 8; until then it never claims anything.
export function aiEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY.trim());
}

export async function evaluate(body) {
  if (body && body.mode === 'exam') return { status: 200, body: { answer: '' } };
  return { status: 200, body: { covered: [] } };
}
