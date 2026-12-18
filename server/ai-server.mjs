// English Lab — AI Exercise Generator endpoint (optional).
// The main platform works without it. Run on your server:
//   cd server && npm install && ANTHROPIC_API_KEY=... ALLOWED_ORIGIN=https://your.site node ai-server.mjs
// Then put http(s)://your-server:8787/generate into Settings → AI endpoint.
import http from 'node:http';
import Anthropic from '@anthropic-ai/sdk';

const PORT = Number(process.env.PORT || 8787);
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';
const MAX_QUESTIONS = 40;
const client = new Anthropic(); // reads ANTHROPIC_API_KEY (or an `ant auth login` profile)

const TYPES = ['multiple_choice', 'fill_gap', 'correct_incorrect', 'find_mistake', 'transformation', 'sentence_builder'];
const str = { type: 'string' };
const schema = {
  type: 'object',
  additionalProperties: false,
  required: ['questions'],
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['type', 'question', 'options', 'correctAnswer', 'acceptable', 'explanation', 'hint', 'example', 'discussion', 'original', 'keyword', 'difficulty'],
        properties: {
          type: { type: 'string', enum: TYPES },
          question: str,
          options: { type: 'array', items: str },
          correctAnswer: str,
          acceptable: { type: 'array', items: str },
          explanation: str,
          hint: str,
          example: str,
          discussion: str,
          original: str,
          keyword: str,
          difficulty: { type: 'integer', enum: [1, 2, 3] },
        },
      },
    },
  },
};

const SYSTEM = `You write English grammar and vocabulary exercises for adult learners (CEFR B1–C1).
Rules for every item:
- Natural, adult, realistic contexts; never repeat the same sentence frame with a swapped name or number.
- Exactly one correct answer unless "acceptable" lists genuinely correct alternatives (contractions, BrE/AmE variants).
- Distractors must be plausible learner errors and definitely wrong in context.
- multiple_choice / fill_gap: "question" contains exactly one gap written as ___ . For fill_gap put the base word in brackets after the gap, e.g. "___ (work)". multiple_choice has 4 options including the correct one; fill_gap has an empty options array.
- correct_incorrect: "question" is a full sentence; options ["Correct","Incorrect"]; correctAnswer is one of them; explanation gives the corrected sentence when incorrect.
- find_mistake: "question" is a sentence where the wrong word or phrase is marked like [wrong>right]; if the sentence is correct, use no brackets and correctAnswer "No mistakes".
- transformation: "original" is the source sentence, "keyword" one word in capitals, "question" the second sentence with ___ , correctAnswer 2–5 words that include the keyword.
- sentence_builder: correctAnswer is the full correct sentence; question is empty.
- explanation: one or two sentences on the rule; hint: a nudge that does not give the answer; example: another correct sentence; discussion: a speaking question related to the structure.
Use empty strings or empty arrays for fields that do not apply.`;

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json', 'access-control-allow-origin': ALLOWED_ORIGIN, 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS' });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 20_000) throw new Error('Request too large');
  }
  return JSON.parse(raw || '{}');
}

const clean = (v, max = 400) => String(v ?? '').slice(0, max);

http
  .createServer(async (req, res) => {
    if (req.method === 'OPTIONS') return send(res, 204, {});
    if (req.method !== 'POST' || !req.url?.startsWith('/generate')) return send(res, 404, { error: 'Not found' });
    try {
      const b = await readJson(req);
      const n = Math.max(1, Math.min(MAX_QUESTIONS, Number(b.count) || 10));
      const types = Array.isArray(b.types) ? b.types.filter((t) => TYPES.includes(t)) : [];
      const brief = [
        `Category: ${clean(b.category, 20) || 'grammar'}`,
        `Topic: ${clean(b.topic, 120)}`,
        `Level: ${clean(b.level, 10) || 'B1'}`,
        `Number of exercises: ${n}`,
        `Exercise types: ${types.length ? types.join(', ') : 'a varied mix of the allowed types'}`,
        `Context: ${clean(b.context, 300) || 'everyday adult life'}`,
        `Difficulty: ${clean(b.difficulty, 20) || 'mixed'}`,
        `Target vocabulary: ${clean(b.vocabulary, 300) || 'none'}`,
        `Variety: ${b.variety === 'AmE' ? 'American English' : 'British English'}`,
        b.request ? `Teacher's request: ${clean(b.request, 600)}` : '',
      ].filter(Boolean).join('\n');

      const response = await client.beta.messages.create({
        model: 'claude-opus-5-5',
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
        system: SYSTEM,
        messages: [{ role: 'user', content: `Create the exercise set.\n${brief}` }],
      });
      if (response.stop_reason === 'refusal') return send(res, 422, { error: 'The model declined this request. Try rephrasing the topic.' });
      if (response.stop_reason === 'max_tokens') return send(res, 502, { error: 'The answer was cut off. Ask for fewer questions.' });
      const text = response.content.find((c) => c.type === 'text')?.text || '{}';
      const data = JSON.parse(text);
      send(res, 200, { questions: (data.questions || []).slice(0, n) });
    } catch (e) {
      if (e instanceof Anthropic.RateLimitError) return send(res, 429, { error: 'Rate limited — try again shortly.' });
      if (e instanceof Anthropic.AuthenticationError) return send(res, 500, { error: 'Server API key is not configured.' });
      if (e instanceof Anthropic.APIError) return send(res, 502, { error: `AI service error ${e.status}` });
      send(res, 400, { error: e instanceof Error ? e.message : 'Bad request' });
    }
  })
  .listen(PORT, () => console.log(`English Lab AI endpoint on http://localhost:${PORT}/generate`));
