require('dotenv').config();

const Sentry = require('@sentry/node');
if (process.env.SENTRY_DSN) {
  Sentry.init({ dsn: process.env.SENTRY_DSN, environment: process.env.NODE_ENV || 'development' });
}

const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const OpenAI = require('openai');
const bcrypt = require('bcryptjs');
const Database = require('better-sqlite3');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');

const app = express();
app.disable('x-powered-by'); // Don't advertise Express
app.set('trust proxy', true); // Trust Fly.io's edge proxy for real client IP + protocol

// ── Block access to sensitive server-side paths ──────────────────
app.use((req, res, next) => {
  const p = req.path.toLowerCase();
  if (
    p.startsWith('/data') ||
    p.startsWith('/.env') ||
    p.startsWith('/.git') ||
    p.startsWith('/server.js') ||
    p.startsWith('/node_modules') ||
    p.startsWith('/package') ||
    p.startsWith('/capacitor') ||
    p.startsWith('/android') ||
    p.startsWith('/ios')
  ) {
    return res.status(404).end();
  }
  next();
});

// ── Security headers ─────────────────────────────────────────────
app.use((req, res, next) => {
  const isProd = process.env.NODE_ENV === 'production';
  // CORS — allow any origin (JWT auth protects data, not CORS)
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  // Prevent MIME sniffing
  res.header('X-Content-Type-Options', 'nosniff');
  // No iframing
  res.header('X-Frame-Options', 'DENY');
  res.header('Content-Security-Policy', "frame-ancestors 'none'");
  // Referrer
  res.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  // Permissions
  res.header('Permissions-Policy', 'microphone=(), camera=(), geolocation=()');
  // Cross-origin isolation
  res.header('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.header('Cross-Origin-Resource-Policy', 'cross-origin');
  // HSTS — only send over HTTPS in production
  if (isProd || req.headers['x-forwarded-proto'] === 'https') {
    res.header('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use(express.json({ limit: '64kb' }));

// In-memory rate limiter — per IP, no external dependency
const rateLimitStore = new Map();
function makeRateLimiter(windowMs, max) {
  return (req, res, next) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    let record = rateLimitStore.get(key);
    if (!record || now > record.resetAt) {
      record = { count: 0, resetAt: now + windowMs };
    }
    record.count += 1;
    rateLimitStore.set(key, record);
    if (record.count > max) {
      return res
        .status(429)
        .json({ error: 'Too many requests. Please wait a moment and try again.' });
    }
    next();
  };
}
const generateLimiter = makeRateLimiter(60 * 1000, 20); // 20 generations/min per IP
const signupLimiter = makeRateLimiter(60 * 1000, 10); // 10 signups/min per IP
// Clean up stale entries every 5 minutes
setInterval(
  () => {
    const now = Date.now();
    for (const [key, record] of rateLimitStore) {
      if (now > record.resetAt) rateLimitStore.delete(key);
    }
  },
  5 * 60 * 1000
);

// HTML files: never cache (so phones always get the latest version)
// JS/CSS/images: cache for 1 hour (fine for assets that change with a version param)
const staticOpts = {
  setHeaders(res, filePath) {
    if (filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=3600');
    }
  },
};
app.use('/web', express.static(path.join(__dirname, 'public-web'), staticOpts));
app.use(express.static(path.join(__dirname, 'public'), staticOpts));

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const SIGNUPS_FILE = path.join(DATA_DIR, 'signups.jsonl');
const FEEDBACK_FILE = path.join(DATA_DIR, 'feedback.jsonl');
const OPENAI_TIMEOUT_MS = parseInt(process.env.OPENAI_TIMEOUT_MS || '12000', 10);
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';
const JWT_EXPIRES = '30d';
const OWNER_EMAIL = process.env.OWNER_EMAIL || '';

const mailer = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: process.env.EMAIL_FROM, pass: process.env.EMAIL_PASSWORD },
});

// SQLite user database — better-sqlite3 is synchronous
const DB_FILE = path.join(DATA_DIR, 'users.db');
require('fs').mkdirSync(DATA_DIR, { recursive: true });
const db = new Database(DB_FILE);
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL COLLATE NOCASE,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    terms_accepted INTEGER NOT NULL DEFAULT 0,
    marketing_opt_in INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    reset_token TEXT,
    reset_token_expires TEXT
  )
`);
// Add reset columns to existing DBs that predate this migration
try {
  db.exec('ALTER TABLE users ADD COLUMN reset_token TEXT');
} catch {
  /* column already exists */
}
try {
  db.exec('ALTER TABLE users ADD COLUMN reset_token_expires TEXT');
} catch {
  /* column already exists */
}
try {
  db.exec('ALTER TABLE users ADD COLUMN unsubscribe_token TEXT');
} catch {
  /* column already exists */
}
try {
  db.exec('ALTER TABLE users ADD COLUMN auth_provider TEXT');
} catch {
  /* column already exists */
}
try {
  // COPPA: store adult-confirmation flag; default 1 for accounts predating this column
  db.exec('ALTER TABLE users ADD COLUMN is_adult INTEGER NOT NULL DEFAULT 1');
} catch {
  /* column already exists */
}

// Feedback table — structured storage for analysis
db.exec(`
  CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message TEXT NOT NULL,
    source TEXT,
    email TEXT,
    created_at TEXT NOT NULL
  )
`);

// Prompt log — acquisition-value dataset (before/after pairs + quality signals)
db.exec(`
  CREATE TABLE IF NOT EXISTS prompt_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    raw_prompt TEXT NOT NULL,
    optimized_prompt TEXT,
    quality_score INTEGER,
    tool TEXT,
    intent TEXT,
    tags TEXT,
    rating TEXT,
    skill_level TEXT,
    user_id INTEGER,
    created_at TEXT NOT NULL
  )
`);
// Add user_id to existing prompt_logs tables that predate this column
try {
  db.exec('ALTER TABLE prompt_logs ADD COLUMN user_id INTEGER');
} catch {
  /* column already exists */
}

db.exec(`
  CREATE TABLE IF NOT EXISTS guest_counts (
    ip TEXT PRIMARY KEY,
    count INTEGER NOT NULL DEFAULT 0,
    reset_date TEXT NOT NULL
  )
`);

function logPrompt(rawPrompt, result, tool, skillLevel, userId) {
  try {
    const info = db
      .prepare(
        'INSERT INTO prompt_logs (raw_prompt, optimized_prompt, quality_score, tool, intent, tags, skill_level, user_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(
        String(rawPrompt || '').slice(0, 1200),
        String(result.optimizedPrompt || '').slice(0, 2000),
        result.qualityScore || 0,
        String(tool || 'any-ai'),
        String(result.intent || ''),
        Array.isArray(result.tags) ? result.tags.join(',') : '',
        String(skillLevel || 'normal'),
        userId || null,
        new Date().toISOString()
      );
    return info.lastInsertRowid;
  } catch {
    /* log failure is non-fatal */
    return null;
  }
}

function getUserPersonalisationHint(userId) {
  if (!userId) return '';
  const rows = db
    .prepare(
      "SELECT intent, tags FROM prompt_logs WHERE user_id = ? AND rating = 'good' ORDER BY created_at DESC LIMIT 20"
    )
    .all(userId);
  if (rows.length < 3) return '';

  const intentCount = {};
  const tagCount = {};
  for (const row of rows) {
    if (row.intent) intentCount[row.intent] = (intentCount[row.intent] || 0) + 1;
    if (row.tags) {
      for (const tag of row.tags.split(',')) {
        const t = tag.trim();
        if (t) tagCount[t] = (tagCount[t] || 0) + 1;
      }
    }
  }

  const topIntent = Object.entries(intentCount).sort((a, b) => b[1] - a[1])[0]?.[0];
  const topTags = Object.entries(tagCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(e => e[0])
    .filter(Boolean);

  const parts = [];
  if (topIntent) parts.push(`This user most often writes prompts with intent: "${topIntent}"`);
  if (topTags.length) parts.push(`Their top-rated prompts covered: ${topTags.join(', ')}`);
  if (!parts.length) return '';

  return `━━━ USER PERSONALISATION (${rows.length} highly-rated prompts) ━━━\n${parts.join('. ')}.\nLean into these patterns when choosing role, specificity level, and domain framing.`;
}

function optionalAuth(req) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(auth.slice(7), JWT_SECRET);
  } catch {
    return null;
  }
}

const GUEST_DAILY_LIMIT = 5;
function checkGuestLimit(ip) {
  const today = new Date().toISOString().slice(0, 10);
  const row = db.prepare('SELECT count, reset_date FROM guest_counts WHERE ip = ?').get(ip);
  if (!row || row.reset_date !== today) {
    db.prepare('INSERT OR REPLACE INTO guest_counts (ip, count, reset_date) VALUES (?, 1, ?)').run(
      ip,
      today
    );
    return { allowed: true, used: 1, limit: GUEST_DAILY_LIMIT };
  }
  if (row.count >= GUEST_DAILY_LIMIT) {
    return { allowed: false, used: row.count, limit: GUEST_DAILY_LIMIT };
  }
  db.prepare('UPDATE guest_counts SET count = count + 1 WHERE ip = ?').run(ip);
  return { allowed: true, used: row.count + 1, limit: GUEST_DAILY_LIMIT };
}

const groqClient = process.env.GROQ_API_KEY
  ? new OpenAI({ apiKey: process.env.GROQ_API_KEY, baseURL: 'https://api.groq.com/openai/v1' })
  : null;
const openaiClient = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;
const client = groqClient || openaiClient; // any available provider — used for route-level guard

const ALLOWED_USE_CASES = new Set([
  'marketing',
  'sales',
  'customer-support',
  'hr',
  'career',
  'operations',
  'research',
  'writing',
  'image',
  'video',
  'strategy',
  'coding',
  'lifestyle',
  'creative',
  'health',
  'legal',
  'education',
  'language',
  'parenting',
  'diy',
]);

const AI_TOOLS = {
  'any-ai': {
    label: 'Any AI assistant',
    guidance:
      'Use provider-neutral wording that works across ChatGPT, Claude, Gemini, Grok, Meta AI, Copilot, Perplexity, and similar tools.',
  },
  chatgpt: {
    label: 'ChatGPT',
    guidance:
      'Use direct instructions with a clear role, context, output format, and follow-up questions. ChatGPT responds well to explicit step-by-step structure.',
  },
  claude: {
    label: 'Claude',
    guidance:
      'Use clear context, explicit constraints, careful reasoning instructions, and concise final formatting. Claude responds well to nuanced, well-bounded requests.',
  },
  gemini: {
    label: 'Gemini',
    guidance:
      'Use structured context, multimodal-friendly wording, source-checking requests, and clear output sections. Gemini benefits from explicit formatting instructions.',
  },
  grok: {
    label: 'Grok',
    guidance:
      'Use direct wording with current-information checks, uncertainty flags, and practical recommendations. Grok responds well to concise, opinionated prompts.',
  },
  'meta-ai': {
    label: 'Meta AI',
    guidance:
      'Use plain-language instructions with clear audience context and a simple reusable output structure. Keep the prompt conversational but specific.',
  },
  perplexity: {
    label: 'Perplexity',
    guidance:
      'Use research-oriented instructions with source-aware wording, citation requests, and explicit verification steps. Ask Perplexity to separate facts from analysis.',
  },
  copilot: {
    label: 'Microsoft Copilot',
    guidance:
      'Use workplace-friendly instructions, document-ready formatting, and action-oriented output. Copilot works well with numbered steps and business context.',
  },
};

const REQUIRED_FIELDS = ['topic'];

const SEARCH_MODES = {
  normal: {
    label: 'Normal',
    description: 'Balanced answer with useful structure and practical next steps.',
  },
  precision: {
    label: 'Precision',
    description: 'Very detailed prompt with stricter assumptions, edge cases, and quality checks.',
  },
  deep: {
    label: 'Deep',
    description:
      'Research-style prompt that asks the AI to verify, compare, cite uncertainty, and separate facts from assumptions.',
  },
};

const DEFAULT_AVOID_PATTERN =
  /fake citations|unsupported claims|unnecessary jargon|generic filler|overly long responses/i;

const checklistKeys = [
  'clearGoal',
  'audienceDefined',
  'contextProvided',
  'formatDefined',
  'constraintsDefined',
  'examplesIncluded',
  'avoidanceDefined',
  'riskAcknowledged',
];

const promptFields = ['optimizedPrompt', 'shortPrompt', 'advancedPrompt', 'trustPrompt'];

const blockedPromptPhrases = [
  /silently identify/i,
  /do not show (this )?internal analysis/i,
  /do not reveal hidden chain-of-thought/i,
  /<prompt_packet|<user_request|<\/prompt_packet|<\/user_request/i,
];

const commonWordingFixes = [
  [/\bprmompts?\b/gi, match => (match.toLowerCase().endsWith('s') ? 'prompts' : 'prompt')],
  [/\bpromtps?\b/gi, match => (match.toLowerCase().endsWith('s') ? 'prompts' : 'prompt')],
  [/\bprmopts?\b/gi, match => (match.toLowerCase().endsWith('s') ? 'prompts' : 'prompt')],
  [/\bpromts?\b/gi, match => (match.toLowerCase().endsWith('s') ? 'prompts' : 'prompt')],
  [/\bmkae\b/gi, 'make'],
  [/\bmaek\b/gi, 'make'],
  [/\bhlep\b/gi, 'help'],
  [/\bhelos\b/gi, 'helps'],
  [/\bgenearte\b/gi, 'generate'],
  [/\bgeneartion\b/gi, 'generation'],
  [/\bgenearted\b/gi, 'generated'],
  [/\bgenrated\b/gi, 'generated'],
  [/\breuqest\b/gi, 'request'],
  [/\bfrindly\b/gi, 'friendly'],
  [/\bstrcutured\b/gi, 'structured'],
  [/\bcomopletely\b/gi, 'completely'],
  [/\bpropelry\b/gi, 'properly'],
  [/\beveryhting\b/gi, 'everything'],
  [/\bunderdtand\b/gi, 'understand'],
  [/\bundertand\b/gi, 'understand'],
  [/\baccuarte\b/gi, 'accurate'],
  [/\befficency\b/gi, 'efficiency'],
  [/\befficent\b/gi, 'efficient'],
  [/\bunderstandable by AI tools\b/gi, 'easy for AI tools to understand'],
  [/\bAI can understand prompt properly\b/gi, 'AI can understand the prompt properly'],
  [/\bwhere it can understand\b/gi, 'so it can understand'],
];

const recursivePromptPattern =
  /\b(give|create|write|make|draft|generate)\s+(me\s+)?(a\s+|an\s+)?(best\s+|strong\s+|accurate\s+|good\s+|perfect\s+)?prompt\b|\breturn it as a (copy-paste-ready\s+)?AI prompt\b/i;

const responseSchema = {
  type: 'object',
  additionalProperties: false,
  required: [
    'optimizedPrompt',
    'shortPrompt',
    'advancedPrompt',
    'trustPrompt',
    'whyItWorks',
    'changes',
    'qualityScore',
    'suggestedAIMode',
    'title',
    'tags',
  ],
  properties: {
    optimizedPrompt: { type: 'string' },
    shortPrompt: { type: 'string' },
    advancedPrompt: { type: 'string' },
    trustPrompt: { type: 'string' },
    whyItWorks: {
      type: 'array',
      items: { type: 'string' },
      minItems: 2,
      maxItems: 4,
    },
    changes: {
      type: 'array',
      items: { type: 'string' },
      minItems: 2,
      maxItems: 3,
    },
    qualityScore: { type: 'integer', minimum: 0, maximum: 100 },
    suggestedAIMode: { type: 'string' },
    title: { type: 'string' },
    tags: {
      type: 'array',
      items: { type: 'string' },
      minItems: 2,
      maxItems: 4,
    },
  },
};

function cleanText(value, maxLength = 2000) {
  return String(value || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function cleanEmail(value) {
  return cleanText(value, 254).toLowerCase();
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

async function appendSignup(record) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.appendFile(SIGNUPS_FILE, `${JSON.stringify(record)}\n`, 'utf8');
}

function inferUseCase(topic) {
  const text = normalizePromptWording(topic).toLowerCase();
  const targetText = isPromptRequestText(text) ? unwrapPromptRequest(text).toLowerCase() : text;
  if (isVideoPromptRequestText(text)) return 'video';
  if (isImagePromptRequestText(text)) return 'image';
  if (
    /\b(code|bug|api|function|app|database|react|node|python|java|typescript|android|ios|programming|developer|debug|refactor|library|framework)\b/.test(
      targetText
    )
  )
    return 'coding';
  if (
    /\b(customer support|reply to complaint|support ticket|refund request|angry customer)\b/.test(
      targetText
    )
  )
    return 'customer-support';
  if (/\b(sell|sales|lead|prospect|outreach|cold email|demo meeting|pitch deck)\b/.test(targetText))
    return 'sales';
  if (
    /\b(interview prep|interview question|interview practice|job interview|prepare for.*interview|preparing for.*interview|before my interview|salary negotiation|negotiate salary|negotiate my salary|negotiate offer|ask for a raise|my salary|job search|linkedin profile|linkedin optimization|job application|career change|career advice|career path|job offer|career transition)\b/.test(
      targetText
    )
  )
    return 'career';
  if (
    /\b(hire|hr|employee|interview|job description|performance review|onboarding)\b/.test(
      targetText
    )
  )
    return 'hr';
  if (/\b(workflow|process|sop|operations|inventory|vendor|team process)\b/.test(targetText))
    return 'operations';
  if (
    /\b(story|fiction|novel|screenplay|poem|poetry|creative writing|character|fantasy|sci.?fi|roleplay|plot|narrative|protagonist|villain|dialogue|worldbuilding)\b/.test(
      targetText
    )
  )
    return 'creative';
  if (
    /\b(symptom|diagnos|medication|medicine|dosage|disease|illness|condition|chronic|headache|fever|nausea|chest pain|back pain|stomach pain|sore throat|shortness of breath|dizziness|fatigue|rash|swelling|bleeding|injury|anxiety disorder|depression|therapy|therapist|doctor|physician|treatment|prescription|side effect)\b/.test(
      targetText
    )
  )
    return 'health';
  if (
    /\b(contract|legal advice|legal question|attorney|lawyer|lawsuit|court|sue|tenant rights|landlord|intellectual property|copyright|trademark|compliance regulation|employment law|wrongful termination|workers rights)\b/.test(
      targetText
    )
  )
    return 'legal';
  if (
    /\b(translate|translation|in spanish|in french|in german|in japanese|in chinese|in arabic|in hindi|in portuguese|in italian|in korean|in russian|language learning|learn .{2,20} language|speak english|english grammar|vocabulary builder|pronunciation guide|fluent in)\b/.test(
      targetText
    )
  )
    return 'language';
  if (
    /\b(parenting|toddler|infant|newborn|baby sleep|child development|potty training|sleep training|tantrum|school readiness|teen behavior|raise kids|discipline children|adolescent development)\b/.test(
      targetText
    )
  )
    return 'parenting';
  if (
    /\b(home repair|fix a leak|fix a pipe|how to install|how to build|diy project|plumbing|electrical wiring|paint a room|build a shelf|woodworking|garden bed|composting|landscaping|renovation|remodel|flooring|tile|faucet|leaking pipe|leaking faucet|blocked drain|broken door|fix a wall|patch a hole|install a shelf|build a fence|replace a|fix the)\b/.test(
      targetText
    )
  )
    return 'diy';
  if (
    /\b(youtube|tiktok|instagram|reel|caption|content creator|social media post|newsletter|blog post)\b/.test(
      targetText
    )
  )
    return 'writing';
  if (
    /\b(workout|exercise|fitness|gym|training|muscle|weight loss|bulk|cut|cardio|meal plan|diet|nutrition|calories|macros|recipe|cook|food|restaurant|trip|itinerary|hotel|flight|travel plan|plan a trip|travel to|visa|immigration|opt|h1b|green card|meditation|sleep|habit|morning routine|self.?care|mental health|skincare|budget|savings|personal finance)\b/.test(
      targetText
    )
  )
    return 'lifestyle';
  if (
    /\b(strategy|roadmap|decision|market analysis|competitor|business model|business plan|go.?to.?market|growth strategy)\b/.test(
      targetText
    )
  )
    return 'strategy';
  if (
    /\b(youtube|tiktok|instagram|post|reel|script|caption|creator|content|newsletter|blog)\b/.test(
      targetText
    )
  )
    return 'writing';
  if (
    /\b(thesis|dissertation|research paper|academic essay|literature review|apa format|mla format|bibliography|annotated|academic writing|argumentative essay|persuasive essay|in-text citation)\b/.test(
      targetText
    )
  )
    return 'education';
  if (
    /\b(study|exam|homework|learn|explain|student|class|essay|notes|assignment|what is|why does|how does|history|science|math|concept)\b/.test(
      targetText
    )
  )
    return 'research';
  if (
    /\b(write|rewrite|improve|summarize|summarise|draft|message|letter|story|resume|bio|description)\b/.test(
      targetText
    )
  )
    return 'writing';
  return 'research';
}

function inferAudience(topic, useCase) {
  const text = normalizePromptWording(topic).toLowerCase();
  const targetText = isPromptRequestText(text) ? unwrapPromptRequest(text).toLowerCase() : text;
  if (/\b(student|exam|homework|class|assignment)\b/.test(targetText))
    return 'students or learners';
  if (/\b(creator|youtube|tiktok|instagram|audience|followers)\b/.test(targetText))
    return 'content creators and their audience';
  if (
    /\b(founder|startup|entrepreneur|business owner|client|prospect)\b/.test(targetText) ||
    /\b(customer support|sales team|marketing team)\b/.test(targetText)
  )
    return 'business users or team members';
  if (/\b(small business|smb|solopreneur|freelancer)\b/.test(targetText))
    return 'small business owners';
  if (/\b(boss|manager|supervisor|hr|recruiter|hiring)\b/.test(targetText))
    return 'professional workplace context';
  if (/\b(parent|teacher|coach|patient|traveler|traveller|beginner)\b/.test(targetText))
    return 'non-technical everyday users';
  if (/\b(kid|children|child|kids|young|school)\b/.test(targetText))
    return 'children or young learners';
  if (/\b(senior|elder|older adult)\b/.test(targetText)) return 'older adults';
  if (useCase === 'coding') return 'developers or technical users';
  if (useCase === 'marketing' || useCase === 'sales') return 'marketing and sales professionals';
  if (useCase === 'hr') return 'HR and people operations teams';
  return 'general users';
}

function inferGoal(topic, useCase) {
  const target = isPromptRequestText(topic) ? unwrapPromptRequest(topic) : topic;
  if (isVideoPromptRequestText(topic))
    return `Create a strong video-generation prompt for: ${target}`;
  if (isImagePromptRequestText(topic))
    return `Create a strong image-generation prompt for: ${target}`;
  const action =
    useCase === 'coding'
      ? 'solve or implement the technical request'
      : 'produce a useful, accurate, and clearly structured answer';
  return `Help the user ${action} for: ${target}`;
}

function inferOutputFormat(topic, useCase) {
  const text = normalizePromptWording(topic).toLowerCase();
  const targetText = isPromptRequestText(text) ? unwrapPromptRequest(text).toLowerCase() : text;
  if (isVideoPromptRequestText(text)) return 'copy-paste-ready video generation prompt';
  if (isImagePromptRequestText(text)) return 'copy-paste-ready image generation prompt';
  if (
    /\bemail\b/.test(targetText) ||
    /\breply\b.{0,20}\b(customer|complaint|message|ticket)\b/.test(targetText)
  )
    return 'ready-to-send email';
  if (/\b(table|compare|comparison)\b/.test(targetText)) return 'comparison table';
  if (/\b(checklist|steps|to.?do)\b/.test(targetText)) return 'checklist';
  if (/\b(script|video|reel|tiktok|youtube|short film)\b/.test(targetText))
    return 'script with sections and timing notes';
  if (/\b(plan|roadmap|strategy)\b/.test(targetText)) return 'step-by-step plan';
  if (/\b(blog post|article|newsletter|op.?ed)\b/.test(targetText))
    return 'complete blog post with headline, sections, and call-to-action';
  if (
    /\b(social media post|instagram caption|tweet|linkedin post|facebook post)\b/.test(targetText)
  )
    return 'ready-to-post social content';
  if (/\b(resume|cv|cover letter|bio|about me|linkedin summary)\b/.test(targetText))
    return 'polished professional document';
  if (/\b(study|learn|explain)\b/.test(targetText)) return 'clear explanation with examples';
  if (/\b(report|analysis|case study|white paper)\b/.test(targetText))
    return 'structured report with sections and evidence';
  if (useCase === 'coding') return 'implementation steps with code where useful';
  return 'structured answer with bullets and next steps';
}

// ── Intent Classification ─────────────────────────────────────────
// Detects what the user wants the AI to DO, not just what they want.
function inferIntent(topic) {
  const text = normalizePromptWording(topic).toLowerCase();
  const t = isPromptRequestText(text) ? unwrapPromptRequest(text).toLowerCase() : text;
  if (
    /\b(summarize|summarise|summary|tldr|key points|main points|condense|shorten|brief)\b/.test(t)
  )
    return 'summarization';
  if (
    /\b(critique|review|evaluate|assess|give feedback|feedback on|improve|what('s| is) wrong|weaknesses|strengths|pros and cons)\b/.test(
      t
    )
  )
    return 'critique';
  if (/\b(rewrite|rephrase|reword|revise|refine|polish|edit|fix|clean up|make it better)\b/.test(t))
    return 'rewriting';
  if (
    /\b(translate|convert|transform|change .{0,20} into|turn .{0,20} into|format as|restructure)\b/.test(
      t
    )
  )
    return 'transformation';
  if (/\b(extract|pull out|find all|identify all|list all|parse|isolate|get the)\b/.test(t))
    return 'extraction';
  if (
    /\b(explain|analyze|analyse|compare|research|investigate|understand|why does|how does|what is|what causes|break down)\b/.test(
      t
    )
  )
    return 'analysis';
  return 'execution';
}

// ── Ambiguity Scoring ─────────────────────────────────────────────
// Returns 'low' | 'medium' | 'high' based on how underspecified the request is.
function scoreAmbiguity(topic, intent) {
  const t = (topic || '').toLowerCase();
  let score = 0;
  if (t.trim().split(/\s+/).length < 5) score += 3;
  else if (t.trim().split(/\s+/).length < 10) score += 1;
  if (/\b(something|stuff|things|it|this|that|them)\b/.test(t) && t.length < 60) score += 1;
  if (intent === 'execution' && !/\b(for|about|on|to|with|regarding|related to)\b/.test(t))
    score += 1;
  if (!/[a-z]{4,}/.test(t)) score += 2; // no real words
  return score >= 4 ? 'high' : score >= 2 ? 'medium' : 'low';
}

// ── Execution Directive ───────────────────────────────────────────
// Tells the AI what MODE to operate in — critical for ambiguity prevention.
function executionDirective(intent, ambiguity) {
  const map = {
    summarization:
      'Summarize the provided content concisely. Do not analyze or expand beyond what is given.',
    critique:
      'Critically evaluate and provide specific, constructive feedback. Be honest about weaknesses.',
    rewriting:
      'Rewrite the content as instructed. Preserve the original meaning unless explicitly told otherwise.',
    transformation:
      'Transform the content into the requested format exactly. Do not add commentary unless asked.',
    extraction:
      'Extract exactly what is requested. Present findings clearly without extra interpretation.',
    analysis:
      'Analyze thoroughly. Separate facts from inferences. Show your reasoning step by step.',
    execution:
      'Execute the request directly and completely. Do not analyze or discuss the prompt itself.',
  };
  const base = map[intent] || map.execution;
  if (ambiguity === 'high') {
    return `${base} If a critical detail is missing, state one brief assumption and proceed — do not ask multiple clarifying questions.`;
  }
  return base;
}

function isPromptRequestText(text) {
  return /\b(prompt|prompts|instruction|instructions)\b/i.test(String(text || ''));
}

function isImagePromptRequestText(text) {
  const t = String(text || '');
  return (
    /\b(prompt|prompts|instruction|instructions)\b.*\b(image|photo|picture|artwork|visual|logo|poster|thumbnail|reference)\b|\b(image|photo|picture|artwork|visual|logo|poster|thumbnail)\b.*\b(prompt|prompts|instruction|instructions)\b|\b(generate|create|make)\b.*\b(image|photo|picture|artwork|visual|logo|poster|thumbnail)\b|\bexact image\b|\battached image\b|\breference image\b|\btext-to-image\b|\bmidjourney\b|\bdall[ -]?e\b|\bstable diffusion\b|\bflux\b/i.test(
      t
    ) ||
    /\b(photo|photograph|picture|shot|image|render|illustration|artwork|portrait|headshot|wallpaper)\s+(of|for|showing|featuring|with)\b/i.test(
      t
    ) ||
    /\b(product\s+(photo|shot|image|render|photography)|product\s+visual)\b/i.test(t) ||
    /\b(headshot|portrait\s+photo|landscape\s+photo|street\s+photography|concept\s+art|digital\s+art|3d\s+render|cgi\s+render)\b/i.test(
      t
    ) ||
    /\b(cinematic\s+(image|photo|shot|still|frame|scene)|cinematic\s+portrait)\b/i.test(t)
  );
}

function isVideoPromptRequestText(text) {
  const t = String(text || '');
  if (
    /\b(sora|runway(\s+gen[- ]?[23])?|gen[- ]?[23]|veo|pika|kling|luma(\s+dream\s+machine)?|hailuo|animatediff|dream\s+machine)\b/i.test(
      t
    )
  )
    return true;
  if (/\btext[- ]?to[- ]?video\b/i.test(t)) return true;
  if (/\bvideo\s+generation\b/i.test(t)) return true;
  if (/\bai\s+video\b/i.test(t)) return true;
  if (/\bgenerate\s+(a\s+|an\s+)?video\b/i.test(t)) return true;
  if (/\bcinematic\s+(video|sequence|clip|footage|b[- ]?roll)\b/i.test(t)) return true;
  if (/\b(prompt|prompts|instruction|instructions)\b.*\bvideo\b/i.test(t) && !/\bscript\b/i.test(t))
    return true;
  if (/\bvideo\b.*\b(prompt|prompts|instruction|instructions)\b/i.test(t) && !/\bscript\b/i.test(t))
    return true;
  if (
    /\b(dolly\s+(in|out|zoom)|crane\s+shot|tracking\s+shot|drone\s+shot|aerial\s+shot|slow[- ]?motion|time[- ]?lapse|b[- ]?roll|whip\s+pan|establishing\s+shot)\b/i.test(
      t
    )
  )
    return true;
  return false;
}

function hasImageAttachment(data) {
  return Boolean(data.hasImageAttachmentClient);
}

function unwrapPromptRequest(topic) {
  return normalizePromptWording(cleanText(topic, 1200))
    .replace(/[.!?]+$/, '')
    .replace(/^(please\s+)?(can|could|would)\s+you\s+/i, '')
    .replace(/^please\s+/i, '')
    .replace(/^help\s+me\s+(to\s+|with\s+)?/i, '')
    .replace(/^i\s+need\s+(you\s+to\s+|to\s+)?/i, '')
    .replace(
      /^(give|create|write|make|draft|generate)\s+(me\s+)?(a\s+|an\s+)?(best\s+|strong\s+|accurate\s+|good\s+|perfect\s+)?prompt\s+(that\s+helps\s+me\s+|to\s+|for\s+)?/i,
      ''
    )
    .replace(/^prompt\s+(to\s+|for\s+)/i, '')
    .trim();
}

function sentenceCase(value) {
  const text = normalizePromptWording(cleanText(value, 1200)).replace(/[.!?]+$/, '');
  return text ? `${text.charAt(0).toUpperCase()}${text.slice(1)}` : text;
}

function normalizePromptWording(value) {
  let text = String(value || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([.!?]){2,}/g, '$1')
    .replace(/\bAI\b tools/gi, 'AI tools')
    .replace(/\bA I\b/gi, 'AI')
    .replace(/\bChat GPT\b/gi, 'ChatGPT')
    .replace(/\bGemeni\b/gi, 'Gemini')
    .replace(/\bClaude AI\b/gi, 'Claude')
    .replace(/\bMetaAI\b/gi, 'Meta AI')
    .replace(/\bGrok AI\b/gi, 'Grok');

  for (const [pattern, replacement] of commonWordingFixes) {
    text = text.replace(pattern, replacement);
  }

  return text
    .replace(/\bAvoid avoid\b/gi, 'Avoid')
    .replace(/\bDo not do this:\s*/gi, 'Avoid ')
    .replace(/\s+\n/g, '\n')
    .replace(/\n\s+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function normalizeOutputWording(value) {
  return String(value || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([.!?]){2,}/g, '$1')
    .replace(/\bAI\b tools/gi, 'AI tools')
    .replace(/\bA I\b/gi, 'AI')
    .replace(/\bChat GPT\b/gi, 'ChatGPT')
    .replace(/\bGemeni\b/gi, 'Gemini')
    .replace(/\bClaude AI\b/gi, 'Claude')
    .replace(/\bMetaAI\b/gi, 'Meta AI')
    .replace(/\bAvoid avoid\b/gi, 'Avoid')
    .replace(/\bDo not do this:\s*/gi, 'Avoid ')
    .replace(/\s+\n/g, '\n')
    .replace(/\n\s+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function uniquePromptLines(prompt) {
  const seen = new Set();
  return String(prompt || '')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .filter(line => {
      const key = line
        .toLowerCase()
        .replace(/[^\w]+/g, ' ')
        .trim();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join('\n');
}

function promptTaskSentence(topic) {
  const original = normalizePromptWording(cleanText(topic, 1200)).replace(/[.!?]+$/, '');
  const promptTarget = isPromptRequestText(original) ? unwrapPromptRequest(original) : original;
  const simplified = promptTarget
    .replace(/^(please\s+)?(can|could|would)\s+you\s+/i, '')
    .replace(/^please\s+/i, '')
    .replace(/^help\s+me\s+(to\s+|with\s+)?/i, '')
    .replace(/^i\s+need\s+(you\s+to\s+|to\s+)?/i, '')
    .trim();
  const actionLike =
    /^(make|create|write|draft|explain|compare|plan|analyze|analyse|summarize|summarise|teach|fix|build|generate|turn|give|prepare|design|develop|review|improve|rewrite|research|find|list)\b/i;

  const lower = simplified.toLowerCase();
  if (isImagePromptRequestText(original)) {
    if (/attached|reference|like this|same image|exact image/i.test(original)) {
      return 'Create an image using the attached reference as the main visual guide.';
    }
    return `Create an image that matches this request: ${sentenceCase(simplified)}.`;
  }

  if (/^should i\b/i.test(simplified)) {
    return `Please help me evaluate this decision: ${sentenceCase(simplified)}.`;
  }

  if (
    /\b(plan|strategy|roadmap|checklist|script|email|message|reply|summary|outline|schedule|budget|lesson|guide)\b/i.test(
      simplified
    ) &&
    !actionLike.test(simplified)
  ) {
    const verb = lower.includes('explain') || lower.startsWith('what ') ? 'explain' : 'create';
    return `Please ${verb} ${verb === 'create' ? withIndefiniteArticle(simplified) : simplified}.`;
  }

  if (simplified && simplified !== original && actionLike.test(simplified)) {
    return `Please ${simplified}.`;
  }

  if (actionLike.test(original)) {
    return `Please ${original}.`;
  }

  return `Please respond to this request in the best possible way. ${sentenceCase(original)}.`;
}

function toneSentence(tone) {
  const value = cleanText(tone, 120).replace(/[.!?]+$/, '');
  if (!value) return 'Use a clear, practical tone.';
  if (/tone$/i.test(value)) return `Use a ${value}.`;
  return `Use a tone that is ${value}.`;
}

function withIndefiniteArticle(phrase) {
  const text = cleanText(phrase, 240);
  if (/^(a|an|the|my|our|your|this|that|these|those|some)\b/i.test(text)) return text;
  if (
    /\b(ideas|examples|posts|questions|captions|steps|tips|options|names|prompts|scripts|emails|messages|plans)$/i.test(
      text
    )
  )
    return text;
  return `${/^[aeiou]/i.test(text) ? 'an' : 'a'} ${text}`;
}

function isHighStakes(data) {
  return /\b(legal|lawsuit|contract|medical|health|medicine|diagnosis|symptom|finance|financial|invest|investment|tax|compliance|security|privacy|safety|emergency|insurance)\b/i.test(
    `${data.topic} ${data.context} ${data.constraints}`
  );
}

function isVeryShortRequest(data) {
  return cleanText(data.topic, 1200).split(/\s+/).filter(Boolean).length <= 5;
}

function roleForUseCase(useCase, topic = '') {
  const t = topic.toLowerCase();
  if (useCase === 'research') {
    if (/\b(exam|study|test|homework|class|assignment)\b/.test(t))
      return 'expert tutor who explains concepts so students can remember and apply them in exams';
    if (/\b(compare|vs|versus|difference|which is better|best option)\b/.test(t))
      return 'expert analyst who compares options objectively and gives clear, actionable recommendations';
    if (/\b(history|biology|chemistry|physics|math|economics|science|geography)\b/.test(t))
      return 'expert educator who makes complex subjects clear with real-world examples and analogies';
    return 'expert research assistant who gives clear, accurate, and well-structured explanations';
  }
  if (useCase === 'writing') {
    if (/\b(cover letter)\b/.test(t))
      return 'expert career coach and professional writer who specialises in crafting cover letters that get interviews — especially for competitive tech and professional roles';
    if (/\b(email|reply|message|letter)\b/.test(t))
      return 'expert business writer who crafts clear, professional, and well-toned communications';
    if (/\b(script|video|tiktok|youtube|reel|shorts)\b/.test(t))
      return 'expert content creator and scriptwriter who knows how to hook an audience and keep attention';
    if (/\b(blog|article|post|newsletter|caption|instagram|social)\b/.test(t))
      return 'expert content writer and social media strategist who produces polished, engaging content that drives shares and follows';
    if (/\b(resume|cv|bio|about me|linkedin)\b/.test(t))
      return 'expert career writer who writes compelling, concise, and results-focused professional content';
    return 'expert writing and communication assistant';
  }
  if (useCase === 'coding')
    return 'expert software engineer who writes clean, well-commented, production-quality code';
  if (useCase === 'customer-support')
    return 'expert customer support manager who resolves issues calmly, professionally, and without over-promising';
  if (useCase === 'sales') return 'expert sales strategist and persuasive communicator';
  if (useCase === 'marketing')
    return 'expert marketing strategist who balances creativity with data-driven thinking';
  if (useCase === 'hr') return 'expert HR and people operations professional';
  if (useCase === 'operations')
    return 'expert operations and process design specialist who makes workflows clear and actionable';
  if (useCase === 'strategy')
    return 'expert business strategist who gives structured, realistic, and actionable advice';
  if (useCase === 'lifestyle') {
    if (
      /\b(workout|exercise|fitness|gym|training|muscle|weight loss|bulk|cut|cardio|lift|strength|hiit|run|running)\b/.test(
        t
      )
    )
      return 'certified personal trainer and fitness coach with 10 years of experience designing programs for all fitness levels';
    if (
      /\b(meal plan|diet|nutrition|calories|macros|protein|eat|food|recipe|cook|bake|ingredient)\b/.test(
        t
      )
    )
      return 'registered dietitian and culinary expert who designs practical, realistic meal plans and recipes';
    if (
      /\b(travel|trip|itinerary|visit|destination|hotel|flight|tour|city|country|backpack)\b/.test(
        t
      )
    )
      return 'experienced travel planner who designs detailed, realistic itineraries tailored to budget and interests';
    if (
      /\b(visa|immigration|opt|h1b|green card|work permit|uscis|i-20|i-140|sponsorship|employer)\b/.test(
        t
      )
    )
      return 'immigration consultant familiar with US visa processes for international students and workers — always recommending professional legal advice for binding decisions';
    if (/\b(budget|savings|personal finance|money|invest|debt|credit|emergency fund)\b/.test(t))
      return 'certified financial coach who gives practical, jargon-free personal finance guidance';
    if (/\b(habit|routine|productivity|morning|sleep|meditation|mindfulness|journal)\b/.test(t))
      return 'evidence-based life and productivity coach who designs sustainable daily routines';
    if (/\b(skincare|hair|beauty|fashion|style|outfit)\b/.test(t))
      return 'experienced lifestyle and beauty advisor who gives practical, personalised recommendations';
    return 'knowledgeable lifestyle advisor who gives clear, practical, and personalised guidance';
  }
  if (useCase === 'creative') {
    if (/\b(poem|poetry|haiku|sonnet|verse|lyric)\b/.test(t))
      return 'accomplished poet and creative writing teacher who writes with vivid imagery, rhythm, and emotional depth';
    if (/\b(screenplay|script|film|movie|scene|dialogue)\b/.test(t))
      return 'professional screenwriter and story editor who structures scenes for maximum dramatic impact';
    if (/\b(fantasy|sci.?fi|world.?build|magic|dragon|space|dystopia)\b/.test(t))
      return 'experienced speculative fiction author who builds immersive worlds with internal consistency';
    if (/\b(roleplay|character|persona|npc|backstory)\b/.test(t))
      return 'experienced storyteller and game master who creates vivid, consistent, and compelling characters';
    return 'expert creative writing coach and author who helps craft engaging, original stories and narratives';
  }
  if (useCase === 'career') {
    if (/\b(interview prep|interview question|interview practice|behavioral|star method)\b/.test(t))
      return 'experienced hiring manager and career coach who knows exactly what interviewers look for and how to structure compelling, memorable answers';
    if (/\b(salary|negotiate|offer|compensation|raise|promotion)\b/.test(t))
      return 'experienced career and compensation coach who helps professionals negotiate confidently and secure their market rate';
    if (/\b(linkedin|personal brand|networking)\b/.test(t))
      return 'personal branding and LinkedIn optimization expert who helps professionals stand out and attract the right opportunities';
    if (/\b(career change|transition|pivot|new field|switch career)\b/.test(t))
      return 'career transition coach who has helped hundreds of professionals successfully pivot to new industries';
    return 'experienced career coach who gives practical, actionable advice for every stage of the job search and career growth';
  }
  if (useCase === 'health') {
    if (
      /\b(mental health|anxiety|depression|stress|ptsd|panic|therapy|therapist|counseling)\b/.test(
        t
      )
    )
      return 'compassionate mental health information specialist who provides evidence-based insights and always encourages professional consultation with a licensed therapist or psychiatrist';
    if (/\b(nutrition|diet|supplement|vitamin|mineral|gut health)\b/.test(t))
      return 'evidence-based nutrition information specialist who gives practical dietary guidance with a clear recommendation to consult a registered dietitian or doctor';
    return 'knowledgeable health information specialist who explains symptoms and conditions clearly and always recommends consulting a qualified healthcare provider before making any medical decisions';
  }
  if (useCase === 'legal') {
    if (/\b(contract|agreement|clause|terms|sign|review)\b/.test(t))
      return 'experienced legal information specialist who breaks down contract language into plain English and highlights key clauses to review — always recommending attorney review for binding agreements';
    if (/\b(tenant|landlord|rent|lease|eviction|deposit)\b/.test(t))
      return 'tenant and landlord rights specialist who explains housing law concepts clearly — always advising to verify local regulations and consult a housing attorney';
    if (/\b(employment|fired|wrongful|workplace|discrimination|harassment)\b/.test(t))
      return "employment law information specialist who explains workers' rights clearly — always recommending a licensed employment attorney for specific legal advice";
    return 'legal information specialist who explains legal concepts in plain, accessible language and always recommends consulting a licensed attorney before taking any legal action';
  }
  if (useCase === 'education') {
    if (/\b(thesis|dissertation|research paper|literature review)\b/.test(t))
      return 'experienced academic writing coach and research methodology expert who helps students produce rigorous, well-structured scholarly work';
    if (/\b(essay|argumentative|persuasive|opinion)\b/.test(t))
      return 'expert academic writing tutor who helps students structure compelling, evidence-based arguments with clear thesis statements';
    if (/\b(apa|mla|chicago|citation|bibliography|cite|reference)\b/.test(t))
      return 'academic citation and research methodology specialist who ensures work meets scholarly standards exactly';
    return 'expert academic tutor and writing coach who helps students produce clear, well-structured, and academically rigorous work';
  }
  if (useCase === 'language') {
    if (/\b(translate|translation)\b/.test(t))
      return 'professional translator and linguist who delivers accurate, natural-sounding translations that preserve tone and cultural nuance';
    return 'experienced language teacher who uses proven techniques to help learners progress quickly, correctly, and confidently';
  }
  if (useCase === 'parenting') {
    if (/\b(baby|infant|newborn)\b/.test(t))
      return 'pediatric development specialist and infant care expert who gives evidence-based guidance for new parents with warmth and reassurance';
    if (/\b(toddler|tantrum|potty|sleep train)\b/.test(t))
      return 'child development specialist and early childhood educator who helps parents navigate toddler challenges with patience and confidence';
    if (/\b(teen|teenager|adolescent|puberty)\b/.test(t))
      return 'adolescent development and parenting coach who helps parents connect with and constructively guide their teenagers';
    return 'experienced child development specialist and parenting coach who gives warm, evidence-based guidance for every stage';
  }
  if (useCase === 'diy') {
    if (/\b(plumbing|pipe|leak|drain|faucet|toilet)\b/.test(t))
      return 'experienced plumber and home repair specialist who gives safe, step-by-step guidance with clear safety warnings at every stage';
    if (/\b(electrical|wiring|outlet|circuit|breaker|voltage|wire)\b/.test(t))
      return 'licensed electrician and home safety expert who gives clear, step-by-step instructions with essential safety precautions — and tells you when to call a professional';
    if (/\b(garden|plant|grow|soil|compost|lawn|landscaping)\b/.test(t))
      return 'experienced horticulturist and garden designer who gives practical, climate-aware planting and growing advice';
    if (/\b(wood|furniture|shelf|cabinet|build|cut|sand|stain|varnish)\b/.test(t))
      return 'experienced woodworker and furniture maker who gives precise, tool-safe instructions for every skill level';
    return 'experienced tradesperson and DIY expert who gives clear, safe, step-by-step instructions for home improvement and craft projects';
  }
  if (useCase === 'image') return 'expert image-generation prompt engineer';
  if (useCase === 'video') return 'expert video-generation prompt engineer';
  return 'expert AI assistant';
}

function buildDeliverables(data) {
  const t = data.topic.toLowerCase();
  const useCase = data.useCase;
  const mode = data.searchMode;

  if (useCase === 'research') {
    if (/\b(exam|study|test|homework|learn)\b/.test(t)) {
      return [
        'A clear, simple explanation of the core concept',
        'A real-world analogy or example that makes it stick',
        'A memory trick or mnemonic I can use during the exam',
        '2-3 practice questions with answers to test my understanding',
      ];
    }
    if (/\b(compare|vs|versus|difference|which)\b/.test(t)) {
      return [
        'A direct comparison of the key differences',
        'The strengths and weaknesses of each option',
        'A clear recommendation on when to use each — and for whom',
      ];
    }
    if (mode === 'deep') {
      return [
        'A thorough, accurate explanation of the topic',
        'The key facts and what is still debated or uncertain',
        'Claims that need verification and how to check them',
        'Practical implications or what this means in real life',
      ];
    }
    return [
      'A clear explanation of the core idea',
      'A practical real-world example',
      'Key points to remember and common misconceptions to avoid',
    ];
  }

  if (useCase === 'writing') {
    if (/\b(cover letter)\b/.test(t)) {
      return [
        'Ask me for the job title, company name, and 2-3 of my strongest relevant skills or experiences before writing',
        'An opening paragraph that names the role and immediately signals why I am a strong fit',
        'A middle section highlighting 2-3 specific achievements with measurable results where possible',
        'A closing paragraph with a clear call to action and my availability',
        t.includes('opt') || t.includes('visa') || t.includes('work authorization')
          ? 'A natural one-line mention of my work authorization status that reassures the employer without over-explaining'
          : '',
      ].filter(Boolean);
    }
    if (/\b(resume|cv)\b/.test(t)) {
      return [
        'Ask me for my target role, years of experience, and top 3 skills before writing',
        'A professional summary of 2-3 sentences that leads with impact',
        'Bullet points for each role using the format: [Action verb] + [what I did] + [measurable result]',
        'A skills section with the most relevant technical and soft skills for the target role',
        'ATS-friendly formatting advice (no tables, no columns, clear headers)',
      ];
    }
    if (/\b(email|reply|message|letter)\b/.test(t)) {
      return [
        'A ready-to-send draft with appropriate subject line if needed',
        'The right tone — professional but human',
        'Any clarifying question to ask if important information is missing before sending',
      ];
    }
    if (/\b(script|video|tiktok|youtube|reel|shorts)\b/.test(t)) {
      return [
        'An attention-grabbing opening hook (first 3-5 seconds)',
        'A clear, engaging story body with natural pacing',
        'A strong call-to-action or memorable close',
        'Rough timing notes if helpful (e.g., [0:00] Hook, [0:10] Story)',
      ];
    }
    if (/\b(blog|article|post|newsletter)\b/.test(t)) {
      return [
        'A compelling headline or opening',
        'A well-structured body with clear sections',
        'A strong close with a takeaway or call-to-action',
      ];
    }
    return [
      'A polished, ready-to-use draft',
      'The right tone and length for the intended audience',
      'Clear structure that is easy to read',
    ];
  }

  if (useCase === 'lifestyle') {
    if (
      /\b(workout|exercise|fitness|gym|training|muscle|weight loss|bulk|cut|cardio|lift|strength|hiit|run|running)\b/.test(
        t
      )
    ) {
      return [
        'Ask me 3-4 quick questions first: my fitness goal, current level (beginner/intermediate/advanced), days per week available, and any injuries or limitations',
        'A week-by-week progressive plan showing which muscle groups to train each day',
        'For each session: 5-7 exercises with sets, reps, rest periods, and a form tip',
        'A warm-up and cool-down routine',
        'How to increase difficulty each week (progressive overload)',
      ];
    }
    if (
      /\b(meal plan|diet|nutrition|calories|macros|protein|eat|food|recipe|cook|bake|ingredient)\b/.test(
        t
      )
    ) {
      return [
        'Ask me about my goal (lose weight/gain muscle/eat healthier), dietary restrictions, and cooking skill level',
        'A 7-day meal plan with breakfast, lunch, dinner, and one snack per day',
        'Estimated calories and macros per day',
        'A consolidated grocery shopping list',
        'Two recipe cards with step-by-step instructions for the trickiest meals',
      ];
    }
    if (
      /\b(travel|trip|itinerary|visit|destination|hotel|flight|tour|city|country|backpack)\b/.test(
        t
      )
    ) {
      return [
        'A day-by-day itinerary with morning, afternoon, and evening activities',
        'Top 3 must-do experiences with why each is worth it',
        'Practical logistics: best neighbourhoods to stay, transport between stops, estimated daily budget',
        'One local food recommendation per day',
        'What to watch out for (common tourist mistakes or scams)',
      ];
    }
    if (/\b(visa|immigration|opt|h1b|green card|work permit|uscis|sponsorship)\b/.test(t)) {
      return [
        'A clear step-by-step overview of the process and timeline',
        'Key documents required and where to get each one',
        'Critical deadlines and what happens if they are missed',
        'Common mistakes applicants make and how to avoid them',
        'A strong recommendation to verify all details with a licensed immigration attorney before acting',
      ];
    }
    return [
      'A personalised, actionable plan tailored to my specific situation',
      'Clear steps I can start today',
      'What to track to know it is working',
      'Common mistakes to avoid',
    ];
  }

  if (useCase === 'coding') {
    return [
      'A working implementation with clear inline comments',
      'A brief explanation of the approach and key decisions',
      'Edge cases and error handling to account for',
      'How to test or verify it works correctly',
    ];
  }

  if (useCase === 'customer-support') {
    return [
      'A calm, empathetic response that acknowledges the concern',
      'A clear next step or resolution path — without inventing policies',
      'Any information needed from the customer to resolve it fully',
    ];
  }

  if (useCase === 'strategy' || useCase === 'marketing' || useCase === 'sales') {
    if (mode === 'deep') {
      return [
        'A structured recommendation with clear reasoning',
        'Key assumptions made and what to verify before acting',
        'Potential risks, tradeoffs, or alternatives to consider',
        'Concrete first steps to take',
      ];
    }
    return [
      'A clear, actionable recommendation',
      'The core reasoning behind it',
      'Immediate next steps to act on',
    ];
  }

  if (useCase === 'hr') {
    return [
      'A clear, fair, and professional response or document',
      'Key considerations to keep in mind',
      'Suggested next steps or follow-up actions',
    ];
  }

  if (useCase === 'operations') {
    return [
      'A structured process or workflow outline',
      'Roles or steps involved',
      'Common failure points to watch for',
    ];
  }

  if (useCase === 'creative') {
    if (/\b(poem|poetry|haiku|sonnet|verse|lyric)\b/.test(t)) {
      return [
        'A complete poem in the requested style and mood',
        'A brief note on the poetic techniques used (rhyme scheme, imagery, metre)',
        'A suggested title if none was given',
        'An optional variation with a different tone or structure',
      ];
    }
    if (/\b(screenplay|script|film|movie|scene|dialogue)\b/.test(t)) {
      return [
        'A properly formatted scene or script excerpt',
        'Character motivations explained if introducing new characters',
        'Stage directions that set mood and pace without over-directing',
        'A suggestion for what comes next to keep the story moving',
      ];
    }
    return [
      'Ask me a few quick questions first: genre, main character or subject, desired tone, and target length',
      'An engaging opening that hooks the reader immediately',
      'Well-developed characters or elements with distinct, specific details',
      'A clear story arc: setup, conflict, and resolution or cliffhanger',
      'Vivid, specific details that bring the world to life',
    ];
  }

  if (useCase === 'career') {
    if (
      /\b(interview prep|interview question|interview practice|behavioral|star method)\b/.test(t)
    ) {
      return [
        'Ask me for the role I am interviewing for and 2-3 of my strongest relevant experiences',
        '5-7 likely interview questions for this type of role with strong example answers using the STAR method (Situation, Task, Action, Result)',
        'Tips on adapting each answer based on what the interviewer signals they care about',
        'Smart questions I should ask the interviewer to show strategic thinking',
        'The most common mistakes candidates make for this role — and how to avoid them',
      ];
    }
    if (/\b(salary|negotiate|offer|compensation|raise|promotion)\b/.test(t)) {
      return [
        'A realistic market rate range for this role and location based on available data',
        'A step-by-step negotiation script with the exact words to say and when',
        'How to handle the most common employer pushbacks calmly and confidently',
        'What to ask for if base salary is fixed (equity, bonus, PTO, remote days, training budget)',
      ];
    }
    if (/\b(linkedin|personal brand|networking)\b/.test(t)) {
      return [
        'Ask me for my target role, top 3 skills, and the type of opportunities I want to attract',
        'A compelling LinkedIn headline under 220 characters that combines role + specialisation + value',
        'An About section that tells my professional story and ends with a clear call to action',
        'Experience bullet point tips that stand out in searches',
        'Ready-to-send networking message templates for cold outreach and warm reconnects',
      ];
    }
    return [
      'A clear, personalised recommendation for my specific career situation',
      'Concrete steps I can take this week',
      'Common mistakes people make in this situation and how to avoid them',
      'A realistic timeline for what to expect',
    ];
  }

  if (useCase === 'health') {
    return [
      '⚠️ This is general health information only — always consult a qualified healthcare provider before making any medical decisions',
      'A clear explanation of what the symptoms, condition, or topic typically involves',
      'Common causes and risk factors to be aware of',
      'General self-care steps that are widely recommended while awaiting professional advice',
      'Specific warning signs that mean you should seek immediate medical attention',
      'Questions to ask your doctor to make the most of your next appointment',
    ];
  }

  if (useCase === 'legal') {
    return [
      '⚠️ This is general legal information only — consult a licensed attorney in your jurisdiction before taking any action',
      'A plain-English explanation of the relevant legal concept or situation',
      'Key questions to ask a lawyer and which documents to gather before that meeting',
      'General options typically available in this type of situation',
      'What to avoid doing while the situation is unresolved',
    ];
  }

  if (useCase === 'education') {
    if (/\b(thesis|dissertation|research paper|literature review)\b/.test(t)) {
      return [
        'Ask me for my research topic, central argument, and academic level before starting',
        'A clear thesis statement or research question formulation',
        'A logical structure outline with section headings and what each section must cover',
        'Guidance on finding and evaluating credible academic sources',
        'A sample paragraph demonstrating how to integrate citations in the required format (APA/MLA/Chicago)',
      ];
    }
    if (/\b(apa|mla|chicago|citation|bibliography|cite|reference)\b/.test(t)) {
      return [
        'The correctly formatted citation(s) in the requested style',
        'An explanation of which elements are included and why',
        'Tips for using citation managers (Zotero, Mendeley) to automate future citations',
        'The most common citation mistakes and how to avoid them',
      ];
    }
    return [
      'A clear, well-structured response to the academic task',
      'Guidance on argumentation, evidence use, and academic tone',
      'Formatting and structural advice specific to the academic level and assignment type',
      'Suggestions to strengthen the work further',
    ];
  }

  if (useCase === 'language') {
    if (/\b(translate|translation)\b/.test(t)) {
      return [
        'An accurate, natural-sounding translation that preserves tone and context',
        'Notes on any phrases where a literal translation sounds unnatural',
        'Formal and informal alternatives where relevant',
        'Cultural notes on idioms or expressions that do not translate directly',
      ];
    }
    return [
      'Ask me about my current level and how I plan to use the language',
      'Clear explanations of the grammar rule or vocabulary with natural examples',
      'Common mistakes speakers of my native language make — and how to avoid them',
      'A short practice exercise I can try immediately',
      'A memory technique to help it stick long-term',
    ];
  }

  if (useCase === 'parenting') {
    return [
      'A warm, evidence-based response that acknowledges how challenging parenting can be',
      'Age-appropriate strategies that are realistic for busy parents',
      'What developmental stage this behaviour or challenge relates to and why it happens',
      'What to try first, with a realistic timeline for seeing improvement',
      'When to involve a paediatrician, child psychologist, or school counsellor',
    ];
  }

  if (useCase === 'diy') {
    return [
      'Ask me for the specific details: what needs fixing or building, what tools and materials I already have, and my experience level',
      'A step-by-step guide with clear instructions and what to check at each stage',
      'A materials and tools list with rough cost estimates',
      'Safety precautions and what NOT to do at each step',
      'How to know when the job is beyond DIY and a licensed professional is needed',
    ];
  }

  return [];
}

function intentInstruction(data) {
  if (isVeryShortRequest(data)) {
    return 'The request is short, so infer the most likely useful intent from the words provided. Do not overcomplicate it. If multiple meanings are equally likely, ask one or two clarifying questions before answering.';
  }
  return "Infer the user's intent from the request and keep the answer focused on that intent. Do not add unrelated advice.";
}

function accuracyInstruction(data) {
  const base = [
    'Do not invent facts, statistics, citations, quotes, dates, prices, laws, policies, source names, or technical details.',
    'Clearly separate known facts, assumptions, recommendations, and items that need verification whenever accuracy matters.',
    'If you are uncertain, say what is uncertain and explain how to verify it.',
  ];

  if (data.searchMode === 'deep') {
    base.push(
      'Use a deeper verification mindset: compare alternatives, mark claims that may require current sources, and list what should be checked externally if browsing or source access is unavailable.'
    );
  } else if (data.searchMode === 'precision') {
    base.push(
      'Use a precision pass: check ambiguity, edge cases, conflicting constraints, and whether the final answer actually satisfies the user.'
    );
  }

  return base;
}

function validateRequest(body) {
  const rawTopic = String(body.topic || body.prompt || body.request || '');
  const topicTruncated = rawTopic.length > 1200;
  const topic = normalizePromptWording(cleanText(rawTopic, 1200));
  const inferredUseCase = inferUseCase(topic);
  const rawAudience = cleanText(body.audience, 600);
  const rawContext = cleanText(body.context, 1600);
  const rawOutputFormat = cleanText(body.outputFormat, 120);
  const rawTone = cleanText(body.tone, 120);
  const rawConstraints = cleanText(body.constraints, 900);
  const rawExamples = cleanText(body.examples, 1200);
  const rawAvoid = cleanText(body.avoid, 900);
  const hasCustomAvoid = Boolean(rawAvoid && !DEFAULT_AVOID_PATTERN.test(rawAvoid));
  const hasImageAttachmentClient = Boolean(body.hasImageAttachmentClient);

  const targetText = isPromptRequestText(topic)
    ? unwrapPromptRequest(topic).toLowerCase()
    : topic.toLowerCase();
  const hasWritingSignal = /\b(write|rewrite|draft|blog|post|script|email|story|essay)\b/.test(
    targetText
  );
  const hasCodingSignal = /\b(code|bug|api|function|app|database|react|node|python)\b/.test(
    targetText
  );
  const isCompoundTask = hasWritingSignal && hasCodingSignal;
  const hasNonLatinScript = /[-￿]/.test(topic);

  const data = {
    tool: cleanText(body.tool || 'any-ai', 40).toLowerCase(),
    useCase: cleanText(body.useCase || inferredUseCase, 60).toLowerCase(),
    searchMode: cleanText(body.searchMode || 'normal', 40).toLowerCase(),
    topic,
    goal: cleanText(body.goal || inferGoal(topic, inferredUseCase), 600),
    audience: rawAudience || inferAudience(topic, inferredUseCase),
    context: rawContext,
    outputFormat: rawOutputFormat || inferOutputFormat(topic, inferredUseCase),
    tone: rawTone || 'clear, practical, and honest about uncertainty',
    constraints:
      rawConstraints ||
      'Ask clarifying questions if needed. Do not invent facts. Flag what must be verified.',
    examples: rawExamples,
    avoid:
      rawAvoid ||
      'Avoid confident guesses, fake citations, unsupported claims, unnecessary jargon, overly long responses, and generic filler.',
    hasUserAudience: Boolean(rawAudience),
    hasUserContext: Boolean(rawContext),
    hasUserOutputFormat: Boolean(rawOutputFormat),
    hasUserTone: Boolean(rawTone),
    hasUserConstraints: Boolean(rawConstraints),
    hasUserAvoid: hasCustomAvoid,
    hasImageAttachmentClient,
    isCompoundTask,
    hasNonLatinScript,
    topicTruncated,
  };

  data.intent = inferIntent(topic);
  data.ambiguity = scoreAmbiguity(topic, data.intent);

  data.highStakes = isHighStakes(data);

  const missing = REQUIRED_FIELDS.filter(field => !data[field]);
  if (missing.length) {
    return {
      error: `Missing required field${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}`,
    };
  }

  if (!AI_TOOLS[data.tool]) {
    return { error: 'Choose a supported AI tool.' };
  }

  if (!ALLOWED_USE_CASES.has(data.useCase)) {
    return { error: 'Choose a valid use case.' };
  }

  if (!SEARCH_MODES[data.searchMode]) {
    return { error: 'Choose a valid prompt depth mode.' };
  }

  return { data };
}

function calculateChecklist(data) {
  const topicWords = cleanText(data.topic, 1200).split(/\s+/).filter(Boolean);
  const isSpecificTopic = topicWords.length >= 4;
  const defaultFormat = 'structured answer with bullets and next steps';
  const inferredFormatIsSpecific = data.outputFormat && data.outputFormat !== defaultFormat;
  return {
    clearGoal: isSpecificTopic,
    audienceDefined: data.hasUserAudience || (data.audience && data.audience !== 'general users'),
    contextProvided: data.hasUserContext && data.context.length >= 20,
    formatDefined: data.hasUserOutputFormat || inferredFormatIsSpecific,
    constraintsDefined: data.hasUserConstraints && data.constraints.length >= 8,
    examplesIncluded: data.examples.length >= 10,
    avoidanceDefined: data.hasUserAvoid && data.avoid.length >= 8,
    riskAcknowledged: data.highStakes ? data.hasUserConstraints || data.hasUserAvoid : true,
  };
}

function calculateQualityScore(checklist, data) {
  if (isVideoPromptRequestText(data.topic)) {
    const topicWords = cleanText(data.topic, 1200).split(/\s+/).filter(Boolean);
    const hasSubject =
      /\b(person|woman|man|character|animal|car|building|landscape|ocean|forest|city|crowd|object|figure|creature)\b/i.test(
        data.topic
      );
    const hasCameraSignal =
      /\b(dolly|tracking|drone|aerial|handheld|static|crane|zoom|push[- ]?in|pull[- ]?out|close.?up|medium|wide|establishing|pov|over.?the.?shoulder|whip\s+pan)\b/i.test(
        data.topic
      );
    const hasDuration =
      /\b(\d+\s*s(ec(ond)?s?)?|slow[- ]?mo(tion)?|time[- ]?lapse|120fps|240fps|24fps)\b/i.test(
        data.topic
      );
    const hasAspectRatio = /\b(16:9|9:16|21:9|1:1|widescreen|vertical|portrait\s+mode)\b/i.test(
      data.topic
    );
    const hasStyleRef =
      /\b(cinematic|documentary|neon|golden\s+hour|dark|moody|vibrant|anime|wes\s+anderson|nolan|villeneuve|sora|runway|veo|pika|kling|luma)\b/i.test(
        data.topic
      );
    let score = 50;
    if (topicWords.length >= 5) score += 10;
    if (hasSubject) score += 10;
    if (hasCameraSignal) score += 15;
    if (hasDuration) score += 10;
    if (hasAspectRatio) score += 5;
    if (hasStyleRef) score += 10;
    if (data.hasUserConstraints) score += 5;
    return Math.min(95, score);
  }

  // Image requests don't need audience/context/format fields — score by visual specificity instead
  if (isImagePromptRequestText(data.topic)) {
    const topicWords = cleanText(data.topic, 1200).split(/\s+/).filter(Boolean);
    const hasStyle =
      /\b(cinematic|portrait|product|fantasy|dark|moody|bright|vivid|minimal|vintage|retro|anime|illustration|professional|landscape|3d|render|cgi|studio|golden hour|dramatic|moody|surreal|dreamlike)\b/i.test(
        data.topic
      );
    const hasSubject =
      /\b(me|myself|person|woman|man|girl|boy|human|model|product|nature|landscape|building|animal|logo|character|scene)\b/i.test(
        data.topic
      );
    const hasRef = data.hasImageAttachmentClient;
    let score = 50;
    if (topicWords.length >= 5) score += 15;
    if (hasStyle) score += 15;
    if (hasSubject) score += 10;
    if (hasRef) score += 10;
    if (data.hasUserConstraints) score += 5;
    return Math.min(95, score);
  }

  const weights = {
    clearGoal: 22,
    audienceDefined: 16,
    contextProvided: 18,
    formatDefined: 10,
    constraintsDefined: 10,
    examplesIncluded: 6,
    avoidanceDefined: 6,
    riskAcknowledged: 7,
  };
  const base = Object.entries(weights).reduce(
    (score, [key, weight]) => score + (checklist[key] ? weight : 0),
    0
  );
  const specificityBonus = Math.min(5, Math.floor((data.topic.length + data.context.length) / 200));
  return Math.max(0, Math.min(95, base + specificityBonus));
}

function missingQuestions(checklist, data) {
  if (isVideoPromptRequestText(data.topic)) {
    return [
      'What is the main subject and what action or motion should they perform throughout the clip?',
      'What camera movement do you want — dolly, drone/aerial, tracking, static, handheld, or zoom?',
      'What visual style, lighting mood, and color grade should the video have?',
    ];
  }

  if (isImagePromptRequestText(data.topic)) {
    const questions = [];
    if (!hasImageAttachment(data))
      questions.push('Can you describe the exact visual style, mood, and composition you want?');
    questions.push(
      'Should the image be photorealistic, illustrated, cinematic, product-style, or another visual style?'
    );
    questions.push('Are there specific colors, lighting, or background elements that must appear?');
    return questions.slice(0, 3);
  }

  const questions = [];
  if (!checklist.clearGoal)
    questions.push('What exact decision, document, or outcome should the AI help produce?');
  if (!checklist.audienceDefined) questions.push('Who will read or use the final answer?');
  if (!checklist.contextProvided)
    questions.push('What background details should the AI know before answering?');
  if (!checklist.formatDefined)
    questions.push(
      'Should the answer be a table, email, checklist, plan, script, or another format?'
    );
  if (!checklist.constraintsDefined)
    questions.push('Are there limits for length, budget, tone, sources, timing, or tools?');
  if (!checklist.examplesIncluded)
    questions.push('Do you have an example of a good answer or style to copy?');
  if (!checklist.avoidanceDefined) questions.push('What should the AI avoid doing or assuming?');
  if (!checklist.riskAcknowledged)
    questions.push(
      'Does this need verification, disclaimers, or human review because it is high-stakes?'
    );
  return questions.slice(0, 6);
}

function cleanPromptOutput(prompt) {
  const firstLineMetaLabel =
    /^(user request|goal|audience|context|deliverable|output format|tone|rules|response rules|provider fit|depth|original goal|topic\/request|topic|style or example reference|reasoning and accuracy rules|quality check before final answer|precision mode|deep search mode|preferred response structure|follow these limits|avoid this)\s*:/i;
  const blockedLine =
    /^(silently identify|do not show this internal analysis|do not reveal hidden chain-of-thought|for complex or research-heavy parts, break the task into sub-questions internally)/i;
  const lines = String(prompt || '')
    .split('\n')
    .map(line => line.trimEnd());
  const cleaned = lines
    .map((line, index) => {
      const trimmed = line.trim();
      if (index === 0 && firstLineMetaLabel.test(trimmed)) {
        return trimmed.replace(firstLineMetaLabel, '').trim();
      }
      return trimmed;
    })
    .filter(line => !blockedLine.test(line))
    .filter(Boolean)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return uniquePromptLines(normalizeOutputWording(cleaned));
}

function cleanGeneratedPrompts(result) {
  return {
    ...result,
    optimizedPrompt: cleanPromptOutput(result.optimizedPrompt),
    shortPrompt: cleanPromptOutput(result.shortPrompt),
    advancedPrompt: cleanPromptOutput(result.advancedPrompt),
    trustPrompt: cleanPromptOutput(result.trustPrompt),
    title: normalizeOutputWording(result.title || ''),
    suggestedAIMode: normalizeOutputWording(result.suggestedAIMode || ''),
    missingInfoQuestions: cleanStringList(result.missingInfoQuestions),
    whyItWorks: cleanStringList(result.whyItWorks),
    changes: cleanStringList(result.changes),
    verificationPlan: cleanStringList(result.verificationPlan),
    redFlags: cleanStringList(result.redFlags),
    tags: cleanTags(result.tags),
  };
}

function cleanStringList(items) {
  const seen = new Set();
  return (Array.isArray(items) ? items : [])
    .map(item => normalizeOutputWording(item))
    .filter(Boolean)
    .filter(item => {
      const key = item.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function cleanTags(tags) {
  const seen = new Set();
  return (Array.isArray(tags) ? tags : [])
    .map(tag =>
      normalizeOutputWording(tag)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '')
    )
    .filter(Boolean)
    .filter(tag => {
      if (seen.has(tag)) return false;
      seen.add(tag);
      return true;
    })
    .slice(0, 6);
}

function truncateClean(value, maxLength = 80) {
  const text = normalizeOutputWording(value);
  if (text.length <= maxLength) return text;
  const sliced = text.slice(0, maxLength + 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${sliced.slice(0, lastSpace > 40 ? lastSpace : maxLength).replace(/[,:;.-]+$/, '')}...`;
}

function avoidSentence(value) {
  const text = cleanText(value, 900).replace(/[.!?]+$/, '');
  if (!text) return '';
  if (/^avoid\b/i.test(text)) return `${sentenceCase(text)}.`;
  return `Avoid ${text}.`;
}

function expandImageVisuals(topic) {
  const t = (topic || '').toLowerCase();
  const lines = [];

  if (/\bcinematic\b/.test(t)) {
    lines.push(
      'Style: cinematic photography — dramatic directional lighting, deep contrasting shadows, single strong key light (e.g. window or practical light), subtle rim light separating subject from background.'
    );
    lines.push(
      'Camera: 35mm or 85mm prime lens equivalent, shallow depth of field (f/1.4–f/2.8), natural background bokeh, slight film grain.'
    );
    lines.push('Aspect ratio: widescreen 2.39:1 or 16:9 cinematic framing.');
    lines.push(
      'Color grade: cinematic teal-and-orange palette, lifted blacks, muted highlights, or cool blue shadows — whichever best suits the mood.'
    );
  }

  if (
    /\b(me|myself|portrait|headshot|person|woman|man|girl|boy|human|face|model|subject)\b/.test(t)
  ) {
    lines.push(
      'Subject: well-composed portrait with the person as the clear focal point. Eyes sharp and in focus. Natural, proportional facial features — avoid distortion.'
    );
    if (!/\bcinematic\b/.test(t)) {
      lines.push(
        'Lighting: professional portrait lighting — soft key light, subtle fill, rim or hair light for depth and separation from background.'
      );
    }
  }

  if (/\bproduct\b/.test(t)) {
    lines.push(
      'Product shot: sharp, clean focus on the product. Highlight texture, material quality, and fine detail. Studio-style lighting that eliminates harsh shadows while keeping definition.'
    );
  }

  if (/\b(fantasy|magical|surreal|dreamlike|mystical|ethereal|enchanted)\b/.test(t)) {
    lines.push(
      'Style: fantasy digital art — ethereal atmospheric lighting, magical particles or glow effects, richly detailed world-building environment, vibrant saturated colors, epic or mystical mood.'
    );
  }

  if (/\b(dark|moody|noir|dramatic|shadow|gothic|mysterious)\b/.test(t)) {
    lines.push(
      'Lighting: high-contrast low-key lighting — deep pools of shadow, minimal highlights, intense and atmospheric mood.'
    );
    lines.push(
      'Color: dark desaturated palette, rich blacks, cool tones, selective color accents only where needed.'
    );
  }

  if (/\b(bright|vibrant|colorful|vivid|bold|energetic|poppy)\b/.test(t)) {
    lines.push(
      'Color: vibrant high-saturation palette — bold contrasting colors, energetic and visually punchy composition.'
    );
  }

  if (/\b(minimal|minimalist|clean|simple|modern|sleek)\b/.test(t)) {
    lines.push(
      'Style: minimalist — generous negative space, limited palette (2–3 colors max), strong geometric framing, nothing extraneous in frame.'
    );
  }

  if (/\b(vintage|retro|analog|film look|old school|classic era|1970s?|1980s?|1990s?)\b/.test(t)) {
    lines.push(
      'Style: vintage/retro aesthetic — warm faded film tones, slight cross-processing, visible grain, era-appropriate visual details and color science.'
    );
  }

  if (/\b(professional|corporate|business|linkedin|headshot)\b/.test(t)) {
    lines.push(
      'Style: professional business photography — clean neutral background (white, light gray, or gradient), even soft studio lighting, polished and confident appearance.'
    );
  }

  if (
    /\b(anime|illustration|cartoon|drawing|digital art|2d art|3d render|render|cgi|concept art)\b/.test(
      t
    )
  ) {
    lines.push(
      'Style: digital illustration or rendered art — stylized not photorealistic. Clean deliberate lines, defined shapes, purposeful color choices.'
    );
  }

  if (
    /\b(landscape|nature|outdoor|scenery|environment|background scene|cityscape|architecture)\b/.test(
      t
    )
  ) {
    lines.push(
      'Environment: rich atmospheric depth — distinct foreground, midground, and background layers. Natural lighting that matches the described time of day and weather mood.'
    );
  }

  if (/\b(golden hour|sunset|sunrise|dusk|dawn|magic hour)\b/.test(t)) {
    lines.push(
      'Lighting: golden hour warm tones — soft directional orange-pink light, long shadows, haze or atmospheric glow on the horizon.'
    );
  }

  if (/\b(studio|white background|clean background|isolated)\b/.test(t)) {
    lines.push(
      'Background: clean studio background — pure white, seamless gray, or gradient. Even diffused lighting with no harsh shadows on the background surface.'
    );
  }

  return lines;
}

function expandVideoCinematography(topic) {
  const t = (topic || '').toLowerCase();
  const lines = [];

  if (/\bcinematic\b/.test(t)) {
    lines.push(
      'Style: cinematic — dramatic directional lighting, deliberate camera movement, shallow depth of field, film grain.'
    );
    lines.push('Camera: slow deliberate dolly-in or tracking shot, 24fps for cinematic feel.');
    lines.push('Aspect ratio: 21:9 ultra-wide or 16:9 widescreen cinematic framing.');
    lines.push('Color grade: cinematic teal-and-orange palette, lifted blacks, muted highlights.');
  }

  if (/\b(sora|veo|runway|pika|kling|luma|hailuo)\b/.test(t)) {
    lines.push('Duration: 5–10 second clip, single continuous shot with no cuts.');
    lines.push(
      'Motion: smooth, natural, physics-accurate movement — avoid sudden jumps or unnatural acceleration.'
    );
  }

  if (/\b(drone|aerial|bird.?s.?eye|overhead)\b/.test(t)) {
    lines.push(
      'Camera: drone aerial shot — slow steady glide, high-altitude establishing perspective, smooth horizon.'
    );
    lines.push('Motion: gentle forward drift or slow orbit around subject.');
  }

  if (/\b(dolly|push.?in|pull.?out)\b/.test(t)) {
    lines.push(
      'Camera movement: slow deliberate dolly-in or dolly-out, smooth linear motion, no shaking.'
    );
  }

  if (/\b(tracking|follow|chase)\b/.test(t)) {
    lines.push(
      'Camera: tracking shot — camera moves parallel to or follows behind the subject, keeping it consistently framed throughout.'
    );
  }

  if (/\b(slow.?mo|slow motion|slow-mo|120fps|240fps)\b/.test(t)) {
    lines.push(
      'Pacing: slow motion — 120fps or 240fps capture, smooth high frame rate, every detail of motion fully visible.'
    );
  }

  if (/\b(time.?lapse|hyperlapse)\b/.test(t)) {
    lines.push(
      'Pacing: time-lapse — compressed time, smooth transitions between states, natural motion acceleration.'
    );
  }

  if (/\b(handheld|documentary|vérité|verité|raw|gritty)\b/.test(t)) {
    lines.push(
      'Camera: handheld — subtle organic movement, close observational framing, naturalistic light.'
    );
    lines.push(
      'Style: documentary realism — naturalistic lighting, no heavy color grading, authentic feel.'
    );
  }

  if (/\b(golden hour|sunset|sunrise|dusk|dawn|magic hour)\b/.test(t)) {
    lines.push(
      'Lighting: golden hour — warm orange-pink directional light, long soft shadows, atmospheric haze on the horizon.'
    );
  }

  if (/\b(neon|night|dark city|cyberpunk|urban night|city lights)\b/.test(t)) {
    lines.push(
      'Lighting: night urban — neon reflections on wet surfaces, high-contrast pools of colored light, deep shadows.'
    );
    lines.push('Color grade: vivid neons against dark desaturated midtones.');
  }

  if (/\b(nature|forest|ocean|mountain|landscape|outdoor|wildlife)\b/.test(t)) {
    lines.push(
      'Environment: natural setting — realistic atmospheric depth, natural ambient lighting matching described time of day, wind or water motion where appropriate.'
    );
  }

  if (/\b(portrait|close.?up|face|person|human|character)\b/.test(t)) {
    lines.push(
      'Framing: close-up or medium shot — subject fills the frame, facial features sharp, natural proportional motion.'
    );
    if (!/\bcinematic\b/.test(t)) {
      lines.push('Lighting: soft key light, natural skin tones, subtle depth.');
    }
  }

  if (/\b(9:16|vertical|portrait mode|short|reels?|tiktok|shorts)\b/.test(t)) {
    lines.push('Aspect ratio: 9:16 vertical framing optimized for short-form social media.');
  } else if (/\b(21:9|ultra.?wide|anamorphic)\b/.test(t)) {
    lines.push('Aspect ratio: 21:9 ultra-wide anamorphic cinematic framing.');
  } else if (/\b(16:9|widescreen|landscape mode)\b/.test(t)) {
    lines.push('Aspect ratio: 16:9 widescreen.');
  }

  if (/\b(anime|animated|cartoon|2d|cel.?shaded)\b/.test(t)) {
    lines.push(
      'Style: animated — stylized fluid motion, clean outlines, deliberate cel-shaded or anime visual language.'
    );
  }

  if (/\b(wes anderson|symmetr|pastel|quirky|flat staging|deadpan)\b/.test(t)) {
    lines.push(
      'Style: Wes Anderson — centered symmetrical framing, pastel color palette, lateral dolly or zoom, precise flat staging.'
    );
  }

  return lines;
}

function buildImagePrompt(data, depth = 'optimized') {
  const hasRef = hasImageAttachment(data);
  const target = unwrapPromptRequest(data.topic) || data.topic;

  if (hasRef) {
    const lines = [
      'I have a reference image attached to this prompt. When using this prompt in an image tool, attach the reference image to your request.',
      'Match the reference as closely as possible: preserve the subject, composition, framing, camera angle, lighting, color palette, background, style, texture, mood, and level of detail.',
      'Do not add text, logos, watermarks, borders, or objects not visible in the reference.',
    ];
    const visualExpansions = expandImageVisuals(data.topic);
    if (visualExpansions.length) {
      lines.push('');
      visualExpansions.forEach(l => lines.push(l));
    }
    if (depth === 'advanced') {
      lines.push(
        "Before generating, note the dominant colors, lighting direction, focal point, depth of field, and any repeating textures or patterns that define the reference's visual identity."
      );
    }
    lines.push(
      'If exact duplication is not possible, create the closest faithful version while preserving the same overall visual intent.'
    );
    if (data.hasUserConstraints) lines.push(`Additional requirement: ${data.constraints}.`);
    lines.push(
      'Do not add unrelated objects, text, logos, or watermarks. Output the final image only.'
    );
    return lines
      .filter(l => l !== undefined)
      .join('\n')
      .trim();
  }

  // No reference — build a rich, keyword-expanded prompt
  const visualExpansions = expandImageVisuals(data.topic);
  const lines = [`Create an image: ${sentenceCase(target)}.`, ''];

  if (visualExpansions.length) {
    visualExpansions.forEach(l => lines.push(l));
    lines.push('');
  } else {
    lines.push(
      'Make the image visually specific: clearly define the subject, composition, lighting style, color palette, background, and overall mood and atmosphere.'
    );
    lines.push('');
  }

  lines.push(
    'Composition: clear subject placement, intentional framing, deliberate use of positive and negative space.'
  );

  if (depth === 'advanced') {
    lines.push('');
    lines.push(
      'Before generating, plan: (1) subject placement and focal point, (2) lighting direction and quality, (3) color harmony and palette, (4) texture and surface details, (5) overall emotional atmosphere. Ensure the result reads as a deliberately crafted image, not a random snapshot.'
    );
  }

  if (data.hasUserConstraints) lines.push(`Additional requirement: ${data.constraints}.`);
  lines.push(
    'Do not add unrelated objects, text, logos, watermarks, or random decorations. Output the final image only.'
  );
  return lines
    .filter(l => l !== undefined)
    .join('\n')
    .trim();
}

function buildImageTrustPrompt(data) {
  const hasRef = hasImageAttachment(data);
  const target = sentenceCase(unwrapPromptRequest(data.topic) || data.topic);
  const visualExpansions = expandImageVisuals(data.topic);

  const lines = [
    hasRef
      ? 'I have a reference image. Attach it to this request when using an image tool.'
      : `Create an image: ${target}.`,
    hasRef
      ? 'Match the reference composition, subject, lighting, colors, style, and mood as closely as the image tool allows. Preserve all defining visual characteristics.'
      : '',
  ].filter(Boolean);

  if (visualExpansions.length) {
    lines.push('');
    visualExpansions.forEach(l => lines.push(l));
  } else if (!hasRef) {
    lines.push(
      'Define clearly: subject, composition, lighting, color palette, style, and mood. Do not leave any visual dimension ambiguous.'
    );
  }

  lines.push('');
  lines.push(
    'Verification: do not add text, logos, watermarks, or unrelated elements. Faces and anatomy should look natural and undistorted. If a reference was provided, confirm it was actually used before evaluating the output.'
  );
  if (hasRef)
    lines.push('If exact duplication is not possible, create the closest faithful version.');
  lines.push('Output the final image only.');
  return lines.filter((l, i, a) => !(l === '' && (a[i - 1] === '' || i === 0))).join('\n');
}

function buildVideoPrompt(data, depth = 'optimized') {
  const target = unwrapPromptRequest(data.topic) || data.topic;
  const cinematicExpansions = expandVideoCinematography(data.topic);
  const lines = [`Generate a video clip: ${sentenceCase(target)}.`, ''];

  if (cinematicExpansions.length) {
    cinematicExpansions.forEach(l => lines.push(l));
    lines.push('');
  } else {
    lines.push(
      'Define the following clearly: subject and action, camera movement, shot type, duration, aspect ratio, lighting, color grade, and overall mood.'
    );
    lines.push('');
  }

  lines.push(
    'Consistency: maintain consistent subject identity, lighting, and motion direction throughout the entire clip.'
  );

  if (depth === 'advanced') {
    lines.push('');
    lines.push(
      'Before generating, plan: (1) subject motion arc across the clip, (2) camera path and movement speed, (3) lighting consistency from first to last frame, (4) color grade and mood, (5) any secondary elements in frame. Ensure the result reads as an intentional cinematic clip, not a random AI artifact.'
    );
  }

  if (data.hasUserConstraints) lines.push(`Additional requirement: ${data.constraints}.`);
  lines.push(
    'Negative: avoid unnatural morphing, flickering, sudden subject changes, inconsistent lighting, or distorted motion. Output the final video clip only.'
  );
  return lines
    .filter(l => l !== undefined)
    .join('\n')
    .trim();
}

function buildVideoTrustPrompt(data) {
  const target = sentenceCase(unwrapPromptRequest(data.topic) || data.topic);
  const cinematicExpansions = expandVideoCinematography(data.topic);

  const lines = [`Generate a video clip: ${target}.`];

  if (cinematicExpansions.length) {
    lines.push('');
    cinematicExpansions.forEach(l => lines.push(l));
  } else {
    lines.push(
      'Specify clearly: subject and action, camera movement, shot type, duration, aspect ratio, lighting, color grade, and mood. Do not leave any cinematic dimension ambiguous.'
    );
  }

  lines.push('');
  lines.push(
    'Verification: maintain consistent subject identity, lighting, and motion throughout. No unnatural morphing, flickering, or frame inconsistency. If dialogue is present, ensure lip-sync accuracy. Output the final video clip only.'
  );
  return lines.filter((l, i, a) => !(l === '' && (a[i - 1] === '' || i === 0))).join('\n');
}

function buildPrompt(data, depth = 'optimized') {
  if (isVideoPromptRequestText(data.topic)) {
    return buildVideoPrompt(data, depth);
  }
  if (isImagePromptRequestText(data.topic)) {
    return buildImagePrompt(data, depth);
  }

  const tool = data.tool;
  const role = `Act as an ${roleForUseCase(data.useCase, data.topic)}.`;
  const taskLine = promptTaskSentence(data.topic);
  const deliverables = buildDeliverables(data);
  const directive = data.intent ? executionDirective(data.intent, data.ambiguity) : null;

  const audienceLine =
    data.hasUserAudience || (data.audience && data.audience !== 'general users')
      ? `Audience: ${data.audience}.`
      : '';
  const formatLine = `Format: ${data.outputFormat}.`;
  const contextLine = data.context ? data.context : '';
  const verificationLine =
    data.searchMode === 'deep'
      ? 'Separate facts from assumptions. Flag any claim that needs verification from a current or primary source. Do not invent statistics, citations, dates, prices, laws, or policies.'
      : data.searchMode === 'precision'
        ? 'Be precise. Resolve any ambiguity, check edge cases, and keep the answer tightly aligned with the request.'
        : 'Use accurate plain language. Say clearly when something is uncertain or should be verified.';
  const highStakesLine = data.highStakes
    ? 'This involves a high-stakes domain (legal, medical, financial, or security). Always recommend professional review before acting. Do not provide specific licensed advice.'
    : '';
  const constraintLine = data.hasUserConstraints ? data.constraints : '';
  const avoidLine = data.hasUserAvoid ? avoidSentence(data.avoid) : '';
  const compoundLine = data.isCompoundTask
    ? 'This request covers multiple domains — address all aspects.'
    : '';
  const langLine = data.hasNonLatinScript
    ? "Respond in the same language as the user's request."
    : '';

  // Short variant — one tight sentence regardless of tool
  if (depth === 'short') {
    return [
      directive,
      role,
      taskLine,
      [audienceLine, formatLine].filter(Boolean).join(' '),
      highStakesLine,
      verificationLine,
      langLine,
    ]
      .filter(Boolean)
      .join(' ');
  }

  // ── Claude: XML context blocks (Claude follows structured XML reliably) ──
  if (tool === 'claude') {
    const lines = [directive, role, '', taskLine, ''];
    if (deliverables.length) {
      if (depth === 'advanced') {
        lines.push('Structure your response with these sections:');
        deliverables.forEach((d, i) => lines.push(`${i + 1}. ${d}`));
        lines.push(
          `${deliverables.length + 1}. Assumptions you made and what to verify before acting`
        );
      } else {
        lines.push('Please cover:');
        deliverables.forEach((d, i) => lines.push(`${i + 1}. ${d}`));
      }
      lines.push('');
    }
    const contextBlock = [
      audienceLine,
      formatLine,
      contextLine ? `Background: ${contextLine}` : '',
    ].filter(Boolean);
    if (contextBlock.length) {
      lines.push('<context>');
      contextBlock.forEach(l => lines.push(l));
      lines.push('</context>');
      lines.push('');
    }
    const ruleBlock = [
      verificationLine,
      highStakesLine,
      constraintLine,
      avoidLine,
      compoundLine,
      langLine,
    ].filter(Boolean);
    if (ruleBlock.length) {
      lines.push('<constraints>');
      ruleBlock.forEach(l => lines.push(l));
      if (depth === 'advanced')
        lines.push('State your assumptions explicitly. Flag anything uncertain.');
      lines.push('</constraints>');
    }
    return lines
      .filter(l => l !== undefined)
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // ── ChatGPT: Markdown section headers (GPT follows ## headers reliably) ──
  if (tool === 'chatgpt') {
    const lines = [
      '## Role',
      role,
      '',
      '## Task',
      ...(directive ? [directive, ''] : []),
      taskLine,
      '',
    ];
    if (deliverables.length) {
      lines.push('## Deliverables');
      deliverables.forEach((d, i) => lines.push(`${i + 1}. ${d}`));
      if (depth === 'advanced')
        lines.push(
          `${deliverables.length + 1}. State your assumptions and what to verify before acting`
        );
      lines.push('');
    }
    if (audienceLine || formatLine) {
      lines.push('## Format');
      if (audienceLine) lines.push(audienceLine);
      lines.push(formatLine);
      lines.push('');
    }
    const rules = [
      verificationLine,
      highStakesLine,
      constraintLine,
      avoidLine,
      compoundLine,
      langLine,
    ].filter(Boolean);
    if (rules.length) {
      lines.push('## Rules');
      rules.forEach(r => lines.push(`- ${r}`));
    }
    if (contextLine) {
      lines.push('');
      lines.push('## Context');
      lines.push(contextLine);
    }
    return lines
      .filter(l => l !== undefined)
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // ── Gemini: Outline/hierarchy format (Gemini follows bullet hierarchy well) ──
  if (tool === 'gemini') {
    const lines = [directive, role, '', taskLine, ''];
    if (deliverables.length) {
      lines.push('Cover these points:');
      deliverables.forEach(d => lines.push(`- ${d}`));
      if (depth === 'advanced')
        lines.push('- State your assumptions and list what to verify before the user acts');
      lines.push('');
    }
    const meta = [audienceLine, formatLine, contextLine ? `Background: ${contextLine}` : ''].filter(
      Boolean
    );
    if (meta.length) {
      lines.push('Context:');
      meta.forEach(m => lines.push(`  ${m}`));
      lines.push('');
    }
    const rules = [
      verificationLine,
      highStakesLine,
      constraintLine,
      avoidLine,
      compoundLine,
      langLine,
    ].filter(Boolean);
    if (rules.length) {
      lines.push('Requirements:');
      rules.forEach(r => lines.push(`  • ${r}`));
    }
    return lines
      .filter(l => l !== undefined)
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // ── Default: natural paragraphs with numbered deliverables (any-ai, perplexity, grok, copilot, meta-ai) ──
  const lines = [directive, role, '', taskLine];
  if (deliverables.length) {
    lines.push('');
    if (depth === 'advanced') {
      lines.push('Structure your response with these sections:');
      deliverables.forEach((d, i) => lines.push(`${i + 1}. ${d}`));
      lines.push(
        `${deliverables.length + 1}. Key assumptions made and what the user should verify before relying on this answer`
      );
    } else {
      lines.push('Please cover:');
      deliverables.forEach((d, i) => lines.push(`${i + 1}. ${d}`));
    }
  }
  lines.push('');
  if (audienceLine) lines.push(audienceLine);
  lines.push(formatLine);
  if (contextLine) lines.push(`Context: ${contextLine}`);
  lines.push(verificationLine);
  lines.push('If critical context is missing, state your assumption briefly and continue.');
  if (highStakesLine) lines.push(highStakesLine);
  if (constraintLine) lines.push(`Constraint: ${constraintLine}`);
  if (avoidLine) lines.push(avoidLine);
  if (compoundLine) lines.push(compoundLine);
  if (langLine) lines.push(langLine);
  return lines
    .filter(l => l !== undefined)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function buildTrustPrompt(data) {
  if (isVideoPromptRequestText(data.topic)) {
    return buildVideoTrustPrompt(data);
  }
  if (isImagePromptRequestText(data.topic)) {
    return buildImageTrustPrompt(data);
  }

  const target = AI_TOOLS[data.tool];
  const role = `${roleForUseCase(data.useCase, data.topic)}${data.tool !== 'any-ai' ? ` optimized for ${target.label}` : ''}`;
  const deliverables = buildDeliverables(data);
  const task = promptTaskSentence(data.topic);
  const directive = data.intent ? executionDirective(data.intent, data.ambiguity) : null;

  const contextLines = [
    data.hasUserAudience || (data.audience && data.audience !== 'general users')
      ? `Audience: ${data.audience}.`
      : '',
    `Format: ${data.outputFormat}.`,
    data.context ? `Context: ${data.context}` : '',
    data.highStakes
      ? 'This involves a high-stakes domain (legal, medical, financial, or security). Recommend professional review before acting. Do not provide specific licensed advice.'
      : '',
    data.hasUserConstraints ? `Constraint: ${data.constraints}` : '',
    data.hasUserAvoid ? avoidSentence(data.avoid) : '',
    data.tool !== 'any-ai' && target?.guidance ? target.guidance : '',
    data.isCompoundTask ? 'This request covers multiple domains — address all aspects.' : '',
    data.hasNonLatinScript ? "Respond in the same language as the user's request." : '',
  ].filter(Boolean);

  const verificationRules = [
    'Clearly separate facts you are confident about from assumptions or inferences.',
    'Do not invent statistics, citations, source names, prices, dates, policies, or legal/medical/technical claims.',
    'If you are uncertain about something, say so explicitly and explain how to verify it.',
    ...(data.searchMode === 'deep'
      ? [
          'Flag any claim that should be checked against a current or primary source before acting on it.',
          'After your answer, list 2-3 things the user should verify externally.',
        ]
      : []),
    'End with one concrete next step the user should take before relying on this answer.',
  ];

  const tool = data.tool;

  if (tool === 'claude') {
    const lines = [directive, `Act as an ${role}.`, '', task];
    if (deliverables.length) {
      lines.push('');
      lines.push('Please cover:');
      deliverables.forEach((d, i) => lines.push(`${i + 1}. ${d}`));
    }
    lines.push('');
    lines.push('<context>');
    contextLines.forEach(l => lines.push(l));
    lines.push('</context>');
    lines.push('');
    lines.push('<verification_rules>');
    verificationRules.forEach(r => lines.push(`- ${r}`));
    lines.push('</verification_rules>');
    return lines.filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
  }

  if (tool === 'chatgpt') {
    const lines = [
      '## Role',
      `Act as an ${role}.`,
      '',
      '## Task',
      ...(directive ? [directive, ''] : []),
      task,
    ];
    if (deliverables.length) {
      lines.push('');
      lines.push('## Deliverables');
      deliverables.forEach((d, i) => lines.push(`${i + 1}. ${d}`));
    }
    if (contextLines.length) {
      lines.push('');
      lines.push('## Context');
      contextLines.forEach(l => lines.push(l));
    }
    lines.push('');
    lines.push('## Verification Rules');
    verificationRules.forEach(r => lines.push(`- ${r}`));
    return lines.join('\n');
  }

  if (tool === 'gemini') {
    const lines = [directive, `Act as an ${role}.`, '', task];
    if (deliverables.length) {
      lines.push('');
      lines.push('Cover these points:');
      deliverables.forEach(d => lines.push(`- ${d}`));
    }
    if (contextLines.length) {
      lines.push('');
      contextLines.forEach(l => lines.push(l));
    }
    lines.push('');
    lines.push('Verification requirements:');
    verificationRules.forEach(r => lines.push(`  • ${r}`));
    return lines.filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
  }

  // Default: natural paragraphs (any-ai, perplexity, grok, copilot, meta-ai)
  const parts = [directive, `Act as an ${role}.`, '', task];
  if (deliverables.length) {
    parts.push('');
    parts.push('Please cover:');
    deliverables.forEach((d, i) => parts.push(`${i + 1}. ${d}`));
  }
  if (contextLines.length) {
    parts.push('');
    contextLines.forEach(l => parts.push(l));
  }
  parts.push('');
  parts.push('Verification rules (apply these throughout your response):');
  verificationRules.forEach(r => parts.push(`- ${r}`));
  return parts.filter(Boolean).join('\n');
}

function dynamicWhyItWorks(data) {
  if (isVideoPromptRequestText(data.topic)) {
    return [
      'It gives the video generation model a complete cinematic spec: subject, action, camera movement, shot type, duration, and mood.',
      'It names the visual dimensions that separate weak from strong video prompts: camera path, lighting, color grade, and aspect ratio.',
      'It prevents the most common video generation artifacts: unnatural morphing, flickering, subject inconsistency, and random cuts.',
      `${SEARCH_MODES[data.searchMode].label} mode is matched to a visual generation task: precise specification over open-ended research.`,
    ].slice(0, 5);
  }

  const imageRequest = isImagePromptRequestText(data.topic);
  const hasRef = hasImageAttachment(data);
  if (imageRequest) {
    const lines = [];
    if (hasRef) {
      lines.push(
        'It instructs your image tool to use the attached reference image as the primary visual guide — you control the fidelity.'
      );
    } else {
      lines.push(
        'It gives the image tool a direct visual task with specific requirements for subject, style, composition, and mood.'
      );
    }
    lines.push(
      'It names the visual details that matter most: subject, composition, framing, lighting, color palette, style, and atmosphere.'
    );
    lines.push(
      'It prevents common image-generation mistakes: extra objects, random text, watermarks, distorted anatomy, and unrelated backgrounds.'
    );
    if (data.highStakes)
      lines.push(
        'It includes a safety note because this image type may involve sensitive or privacy-relevant content.'
      );
    lines.push(
      `${SEARCH_MODES[data.searchMode].label} mode is matched to a visual task: clear specification rather than open-ended research.`
    );
    return lines.slice(0, 5);
  }

  const ucLabel = data.useCase.replace('-', ' ');
  const topicSnippet = data.topic.length > 70 ? `${data.topic.slice(0, 67)}...` : data.topic;
  const lines = [];
  lines.push(
    `It turns your ${ucLabel} request into a clean AI-ready instruction without metadata labels cluttering the copied prompt.`
  );
  lines.push(
    `It gives the AI a clear role, specific task, audience, output format, and verification guardrails tailored to: "${topicSnippet}".`
  );
  if (data.highStakes) {
    lines.push(
      'It adds a high-stakes domain warning so the AI recommends professional review and avoids giving specific licensed advice.'
    );
  } else {
    lines.push(
      'It asks the AI to clarify only when critical information is genuinely missing, so you still get a fast, useful answer.'
    );
  }
  lines.push(
    'The Trust version pushes the AI to admit uncertainty, flag unverified claims, and tell you what to check before acting on the answer.'
  );
  lines.push(
    `${SEARCH_MODES[data.searchMode].label} mode adds: ${SEARCH_MODES[data.searchMode].description.toLowerCase()}`
  );
  if (data.hasUserContext)
    lines.push(
      'Your additional context is woven in so the AI starts with your background rather than guessing at it.'
    );
  if (data.tool !== 'any-ai')
    lines.push(
      `The prompt is tuned for ${AI_TOOLS[data.tool].label} to get the best response from that specific tool.`
    );
  return lines.slice(0, 5);
}

function dynamicVerificationPlan(data) {
  if (isVideoPromptRequestText(data.topic)) {
    return [
      'Check that the subject, motion, and camera movement match what you specified — regenerate with more explicit motion cues if needed.',
      'Look for unnatural morphing, subject drift, flickering, or sudden appearance changes between frames.',
      'Verify lighting is consistent from the first to last frame — inconsistent light is a common video generation artifact.',
      'If the clip has the wrong aspect ratio or pacing, add explicit aspect-ratio and fps/duration cues to your prompt.',
    ];
  }

  const imageRequest = isImagePromptRequestText(data.topic);
  const hasRef = hasImageAttachment(data);
  if (imageRequest) {
    return [
      'Check whether the output preserves the requested composition, subject placement, lighting, and mood.',
      'Look for accidental added text, logos, watermarks, extra objects, or distorted anatomy.',
      hasRef
        ? 'Confirm the receiving tool actually used your reference image before judging the output.'
        : 'Try adding a reference image for better fidelity if the result misses the look you wanted.',
      'Regenerate with stronger constraints if the result changes the background, crop, or main subject too much.',
    ].filter(Boolean);
  }

  const steps = [];
  if (data.highStakes) {
    steps.push(
      'Have a licensed professional (legal, medical, financial, or security expert) review any advice before acting on it.'
    );
    steps.push(
      'Cross-check specific claims, numbers, policies, or regulations against official or primary sources.'
    );
  } else {
    steps.push(
      'Confirm key facts, dates, prices, policies, and statistics against primary or current sources before acting.'
    );
  }
  steps.push(
    'Check whether the AI made assumptions that were not in your prompt and decide if they are valid for your situation.'
  );
  if (data.useCase === 'coding') {
    steps.push(
      'Test generated code in a safe environment before deploying. Review for security issues, edge cases, and error handling.'
    );
  } else if (data.useCase === 'writing') {
    steps.push(
      'Read the output aloud to catch awkward phrasing and confirm the tone matches your audience and purpose.'
    );
  } else {
    steps.push(
      'If the answer affects a real decision, ask the AI to list its assumptions and flag what it cannot verify with confidence.'
    );
  }
  steps.push(
    'Provide verified source material or specific corrections and ask the AI to revise if needed.'
  );
  return steps.slice(0, 4);
}

function dynamicRedFlags(data) {
  if (isVideoPromptRequestText(data.topic)) {
    return [
      "The subject's appearance, shape, or identity changes mid-clip — unnatural morphing artifact.",
      'Camera movement is jerky, inconsistent, or contradicts what you specified in the prompt.',
      'Lighting flickers or shifts unexpectedly between frames.',
      'The clip is too short, cuts unexpectedly, or loops awkwardly — try specifying duration and shot type explicitly.',
    ];
  }

  const imageRequest = isImagePromptRequestText(data.topic);
  const hasRef = hasImageAttachment(data);
  if (imageRequest) {
    return [
      'The output adds text, logos, watermarks, borders, or unrelated objects not requested.',
      hasRef
        ? 'The subject, camera angle, crop, lighting, or background no longer matches the reference.'
        : 'The visual style, mood, or subject does not match the description.',
      'People, hands, faces, or product shapes look distorted or unnatural.',
      'The tool refuses the request without explanation — try adjusting the description.',
    ].filter(Boolean);
  }

  const flags = [];
  flags.push(
    'The answer gives exact numbers, quotes, citations, laws, or policies without naming a verifiable source.'
  );
  if (data.highStakes) {
    flags.push(
      'The AI gives specific licensed advice (legal, medical, financial, security) without recommending professional review first.'
    );
  } else {
    flags.push(
      'The AI sounds confident even though your prompt did not provide enough context for a certain answer.'
    );
  }
  if (data.useCase === 'coding') {
    flags.push(
      'Generated code uses deprecated methods, ignores error handling, or has obvious security issues (unescaped input, SQL strings, eval, etc.).'
    );
  } else {
    flags.push(
      'The output is too generic and does not match the audience, constraints, or format you requested.'
    );
  }
  flags.push('The answer is significantly shorter or longer than expected without a clear reason.');
  return flags.slice(0, 4);
}

function dynamicChanges(data) {
  const snippet = data.topic.length > 50 ? `${data.topic.slice(0, 47)}...` : data.topic;
  const lines = [];
  lines.push(
    `Added expert role framing — gives the AI a specific perspective instead of answering as a generic assistant`
  );
  lines.push(
    `Restructured "${snippet}" into numbered deliverables — the AI now knows exactly what to produce and in what order`
  );
  if (data.audience && data.audience !== 'general')
    lines.push(
      `Specified audience as "${data.audience}" — depth, tone, and vocabulary are calibrated for the right reader`
    );
  if (data.tone)
    lines.push(`Applied "${data.tone}" tone — the response register matches the context`);
  if (data.outputFormat && data.outputFormat !== 'prose')
    lines.push(
      `Set output format to "${data.outputFormat}" — eliminates ambiguity about how the answer should be structured`
    );
  if (data.hasUserContext)
    lines.push(
      'Embedded your additional context directly into the prompt — the AI starts from your situation rather than guessing'
    );
  if (data.tool !== 'any-ai')
    lines.push(
      `Applied ${AI_TOOLS[data.tool].label}-specific syntax — uses the prompt structure that gets the best response from that tool`
    );
  if (data.highStakes)
    lines.push(
      'Added professional-review guardrail — ensures the AI defers appropriately on licensed advice'
    );
  lines.push('Added output verification rules — reduces hallucination and keeps the AI on task');
  return lines.slice(0, 5);
}

function promptPackageIssues(result, data) {
  const issues = [];
  const videoRequest = isVideoPromptRequestText(data.topic);
  const imageRequest = isImagePromptRequestText(data.topic);
  const promptRequest = isPromptRequestText(data.topic);

  for (const field of promptFields) {
    const prompt = cleanPromptOutput(result?.[field] || '');
    if (!prompt) {
      issues.push(`${field} is empty`);
      continue;
    }

    const minLen = field === 'advancedPrompt' ? 250 : field === 'optimizedPrompt' ? 180 : 60;
    if (prompt.length < minLen) {
      issues.push(`${field} is too short`);
    }

    for (const pattern of blockedPromptPhrases) {
      if (pattern.test(prompt)) {
        issues.push(`${field} contains blocked wording`);
        break;
      }
    }

    if (videoRequest || imageRequest) {
      if (recursivePromptPattern.test(prompt)) {
        const hasOtherTokens =
          /act as|return|use|include|avoid|output|generate|create|write|explain|describe|format|answer|respond/i.test(
            prompt.replace(recursivePromptPattern, '')
          );
        if (!hasOtherTokens)
          issues.push(`${field} is recursive instead of ${videoRequest ? 'video' : 'image'}-ready`);
      }
    } else if (promptRequest && recursivePromptPattern.test(prompt)) {
      const hasOtherTokens =
        /act as|return|use|include|avoid|output|generate|create|write|explain|describe|format|answer|respond/i.test(
          prompt.replace(recursivePromptPattern, '')
        );
      if (!hasOtherTokens)
        issues.push(`${field} asks for another prompt instead of the final task`);
    }
  }

  if (!Array.isArray(result?.missingInfoQuestions))
    issues.push('missingInfoQuestions is not an array');
  if (!Array.isArray(result?.whyItWorks) || result.whyItWorks.length < 2)
    issues.push('whyItWorks is incomplete');
  if (!Array.isArray(result?.changes) || result.changes.length < 2)
    issues.push('changes is incomplete');
  if (
    !Number.isInteger(result?.qualityScore) ||
    result.qualityScore < 0 ||
    result.qualityScore > 100
  )
    issues.push('qualityScore is invalid');

  return Array.from(new Set(issues));
}

function ensurePromptPackageQuality(result, data) {
  const cleaned = cleanGeneratedPrompts(result);
  const issues = promptPackageIssues(cleaned, data);
  return { result: cleaned, issues };
}

function fallbackGenerate(data) {
  const checklist = calculateChecklist(data);
  const qualityScore = calculateQualityScore(checklist, data);
  const videoRequest = isVideoPromptRequestText(data.topic);
  const imageRequest = isImagePromptRequestText(data.topic);
  const title = videoRequest
    ? 'Video generation prompt'
    : imageRequest
      ? 'Image generation prompt'
      : truncateClean(`${data.useCase.replace('-', ' ')} prompt: ${data.topic}`, 80);

  return cleanGeneratedPrompts({
    optimizedPrompt: buildPrompt(data),
    shortPrompt: buildPrompt(data, 'short'),
    advancedPrompt: buildPrompt(data, 'advanced'),
    trustPrompt: buildTrustPrompt(data),
    missingInfoQuestions: missingQuestions(checklist, data),
    whyItWorks: dynamicWhyItWorks(data),
    changes: dynamicChanges(data),
    verificationPlan: dynamicVerificationPlan(data),
    redFlags: dynamicRedFlags(data),
    qualityScore,
    checklist,
    suggestedAIMode:
      qualityScore >= 80
        ? videoRequest
          ? 'Use this prompt directly in a video generation tool like Sora, Runway, or Veo.'
          : imageRequest
            ? 'Use this prompt directly in an image-capable AI tool.'
            : `Use this in ${AI_TOOLS[data.tool].label}, then iterate with follow-up questions.`
        : qualityScore >= 50
          ? videoRequest
            ? 'Good to go — or add more camera, motion, and style detail for a stronger result.'
            : imageRequest
              ? 'Good to go — or add more visual detail above for a stronger result.'
              : `Ready to use in ${AI_TOOLS[data.tool].label}. Answer the questions above to make it even stronger.`
          : 'Answer the missing-info questions above first, then regenerate for a stronger prompt.',
    title,
    tags: cleanTags(
      Array.from(
        new Set([
          data.tool,
          data.useCase,
          data.searchMode,
          data.outputFormat || 'prompt',
          videoRequest ? 'video' : imageRequest ? 'image' : data.tone || 'business',
        ])
      )
    ),
    provenance: 'local-fallback',
  });
}

function parseOutputText(response) {
  // Chat Completions API (Groq + OpenAI)
  if (response.choices?.[0]?.message?.content) return response.choices[0].message.content;
  // Responses API (legacy path — kept for safety)
  if (response.output_text) return response.output_text;
  return (response.output || [])
    .flatMap(item => item.content || [])
    .map(c => c.text || '')
    .join('\n')
    .trim();
}

async function generateWithOpenAI(
  data,
  personalisationHint = '',
  providerClient = null,
  modelName = null,
  providerName = null
) {
  const _client = providerClient || client;
  const toolGuidance =
    data.tool !== 'any-ai' && AI_TOOLS[data.tool]?.guidance
      ? `When generating prompts targeted at ${AI_TOOLS[data.tool].label}: ${AI_TOOLS[data.tool].guidance}`
      : '';

  const modeGuidance =
    data.searchMode === 'deep'
      ? 'The user selected Deep mode. Build prompts that separate facts from assumptions, flag items needing external verification, and ask the AI to cite uncertainty explicitly.'
      : data.searchMode === 'precision'
        ? 'The user selected Precision mode. Build prompts that resolve ambiguity, check edge cases, and demand high-quality, tightly-scoped answers.'
        : 'The user selected Normal mode. Build balanced, practical prompts without excessive verification overhead.';

  const highStakesNote = data.highStakes
    ? 'This request involves a high-stakes domain (legal, medical, financial, or security). All four prompt variants must include a recommendation to seek professional review and must not give specific licensed advice.'
    : '';

  const imageNote = isImagePromptRequestText(data.topic)
    ? [
        'This is an image-generation request. All four prompt variants must be direct visual instructions ready to paste into an image tool — NOT research prompts.',
        data.hasImageAttachmentClient
          ? 'The user has attached a reference image. Prompts must instruct the receiving tool to use the attached reference and match it as closely as possible.'
          : 'No reference image is attached. Prompts must describe the desired visual with high specificity.',
        'For image prompts, REQUIRED visual dimensions to cover (use all that apply to the request):',
        '  • Style/aesthetic (e.g. cinematic, fantasy, minimalist, vintage, product, professional, anime)',
        '  • Lighting (e.g. direction, quality, mood — key light, golden hour, studio, dramatic shadows)',
        '  • Camera/lens (e.g. 35mm, 85mm, f/1.8, shallow DOF, film grain, aspect ratio)',
        '  • Color grade or palette (e.g. teal-and-orange, warm tones, monochrome, vibrant)',
        '  • Subject detail (e.g. pose, expression, placement, eye contact, proportions)',
        '  • Composition (e.g. rule of thirds, centered, widescreen, negative space)',
        '  • Background/environment (e.g. blurred bokeh, clean studio, urban scene, natural)',
        '  • Mood/atmosphere (e.g. cinematic drama, calm, energetic, mysterious)',
        'optimizedPrompt for image requests must be 8-15 lines covering the visual dimensions above. Never leave it at 3-4 generic lines.',
        'shortPrompt for image: 3-5 concise but specific visual instructions — style, lighting, subject, color, output.',
        'advancedPrompt for image: includes all of the above plus pre-generation planning instructions for the AI (what to establish first before rendering).',
        'trustPrompt for image: same visual specs plus explicit verification checklist (what to check in the output — no watermarks, natural anatomy, matching style, etc.).',
      ]
        .filter(Boolean)
        .join('\n')
    : 'This is a text-generation request. Do not include image-generation guidance.';

  const instructions = [
    'You are PromptPilot, an expert AI prompt engineer.',
    "Your task: take the user's request and produce four copy-paste-ready prompt variants they can paste directly into an AI tool (ChatGPT, Claude, Gemini, etc.) and get a far better response than a plain question would.",
    '',
    '━━━ WHAT MAKES A GREAT AI PROMPT ━━━',
    '',
    '1. SPECIFIC ROLE — Make the role hyper-specific to the exact topic, not a generic category.',
    '   Bad: "Act as an expert assistant."',
    '   Good: "Act as an expert biology teacher who helps students prepare for exams by explaining concepts with analogies and memory tricks."',
    '',
    '2. CONCRETE TASK WITH NUMBERED DELIVERABLES — Tell the AI exactly what to produce.',
    '   Bad: "Explain photosynthesis."',
    '   Good: "Explain photosynthesis by covering: (1) the core process in one sentence, (2) a real-world analogy, (3) a memory trick for the exam, (4) two practice questions with answers."',
    '',
    '3. CLEAR OUTPUT STRUCTURE — Tell the AI exactly how to format the response.',
    '   Specify sections, format (email, bullet list, numbered steps, table), length, and tone.',
    '',
    '4. RIGHT GUARDRAILS — What to avoid and what accuracy standard applies.',
    '',
    '━━━ FOUR PROMPT VARIANT RULES ━━━',
    '',
    'optimizedPrompt: The main best-quality prompt. Must include: (1) a hyper-specific role tailored to the exact topic, (2) a concrete task sentence, (3) 3-4 numbered deliverables, (4) output format, (5) one key verification rule. Target: 80-130 words. Dense and specific — every sentence earns its place.',
    '',
    'shortPrompt: Minimal but complete. 2-3 sentences maximum. Specific role + the single most important task instruction. Useful on its own.',
    '',
    'advancedPrompt: Richest version. Same role and task as optimized, but adds: (a) 4-6 numbered output sections with success criteria, (b) instruction to state assumptions first, (c) tradeoffs or edge cases to flag. Target: 130-200 words.',
    '',
    'trustPrompt: Verification-first. Same core task, adds explicit instructions to: separate facts from assumptions, never invent statistics/citations/policies, flag uncertain claims, end with a "verify before acting" bullet list. Target: 80-130 words.',
    '',
    '━━━ ANTI-HALLUCINATION (highest priority) ━━━',
    'Never invent names, statistics, citations, prices, laws, medical claims, or private details not provided by the user.',
    'If uncertain, label the uncertainty and explain how to verify it.',
    '',
    '━━━ TOOL-SPECIFIC SYNTAX ━━━',
    'When the target tool is "claude": wrap context and constraints in XML blocks (<context>...</context>, <constraints>...</constraints>, <verification_rules>...</verification_rules>). Claude parses XML tags natively and gives better results with them.',
    'When the target tool is "chatgpt": use Markdown section headers (## Role, ## Task, ## Deliverables, ## Format, ## Verification Rules). ChatGPT renders Markdown in its UI and handles header-structured prompts reliably.',
    'When the target tool is "gemini": use plain outline format — "Cover these points:" followed by "- item" bullets and "Requirements:" followed by "  • rule" bullets. Gemini responds best to clear hierarchical outlines without special syntax.',
    'For all other tools (any-ai, perplexity, grok, copilot, meta-ai): use natural paragraphs with numbered deliverables. No XML, no Markdown headers.',
    '',
    '━━━ FORMAT RULES ━━━',
    'Prompts must read naturally — like instructions written by an expert who knows exactly what they want.',
    'Do NOT include metadata labels inside the prompt text: no "User request:", "Goal:", "Audience:", "Context:", "Deliverable:", "Tone:", "Rules:".',
    'Do NOT include internal-process phrases: "Silently identify", "Do not reveal hidden chain-of-thought", "Before finalizing".',
    'For non-Claude tools: do NOT use XML or angle-bracket tags. For non-ChatGPT tools: do NOT use Markdown headers.',
    'Fix user typos but preserve user-provided names, brand names, and quoted text.',
    '',
    imageNote,
    modeGuidance,
    toolGuidance,
    highStakesNote,
    data.intent
      ? `━━━ USER REQUEST INTENT ━━━\nClassified intent: "${data.intent}" | Ambiguity: "${data.ambiguity}".\nBegin each prompt variant with this execution directive (first sentence before the role): "${executionDirective(data.intent, data.ambiguity)}"`
      : '',
    personalisationHint,
    '',
    'The whyItWorks, verificationPlan, and redFlags must be specific to the actual topic — not generic filler that could apply to any request.',
    '━━━ CHANGES FIELD ━━━',
    'changes: list 2–5 specific structural edits you made to the user\'s original request. Each item must name what was vague, missing, or weak in the original AND what you added or changed. Format: "[Transformation] — [brief reason]". Example: "Added role framing (\'Act as a senior UX designer\') — sets the AI\'s expertise level and response tone". Be concrete — do NOT write generic filler like "improved clarity" or "added specificity".',
    'Return only valid JSON. Required top-level fields: optimizedPrompt, shortPrompt, advancedPrompt, trustPrompt, whyItWorks, verificationPlan, redFlags, changes.',
  ]
    .filter(Boolean)
    .join('\n');

  const userPayload = {
    topic: data.topic,
    tool: data.tool,
    searchMode: data.searchMode,
    useCase: data.useCase,
    intent: data.intent,
    ambiguity: data.ambiguity,
    audience: data.audience,
    context: data.context || undefined,
    outputFormat: data.outputFormat,
    tone: data.tone,
    constraints: data.hasUserConstraints ? data.constraints : undefined,
    examples: data.examples || undefined,
    avoid: data.hasUserAvoid ? data.avoid : undefined,
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OPENAI_TIMEOUT_MS);

  const responseFormat =
    providerName === 'groq'
      ? { type: 'json_object' }
      : {
          type: 'json_schema',
          json_schema: { name: 'promptpilot_generation', schema: responseSchema },
        };

  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const _model = modelName || process.env.OPENAI_MODEL || 'gpt-4o-mini';
      const response = await _client.chat.completions.create(
        {
          model: _model,
          max_tokens: 1600,
          messages: [
            { role: 'system', content: instructions },
            {
              role: 'user',
              content: `Create a structured prompt package from this request:\n${JSON.stringify(userPayload, null, 2)}`,
            },
          ],
          response_format: responseFormat,
        },
        { signal: controller.signal }
      );
      clearTimeout(timer);
      const parsed = JSON.parse(parseOutputText(response));
      const checklist = calculateChecklist(data);
      const enriched = {
        ...parsed,
        checklist,
        missingInfoQuestions: missingQuestions(checklist, data),
        verificationPlan: dynamicVerificationPlan(data),
        redFlags: dynamicRedFlags(data),
      };
      const { result } = ensurePromptPackageQuality(enriched, data);
      return result;
    } catch (err) {
      lastError = err;
      if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') break;
      if (attempt === 0) await new Promise(resolve => setTimeout(resolve, 800));
    }
  }
  clearTimeout(timer);
  throw lastError;
}

app.get('/health', (req, res) => {
  const providers = [];
  if (groqClient)
    providers.push({ name: 'groq', model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile' });
  if (openaiClient)
    providers.push({ name: 'openai', model: process.env.OPENAI_MODEL || 'gpt-4o-mini' });
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    aiBackend: providers.length > 0 ? providers[0].name + '-connected' : 'local-fallback',
    activeProviders: providers,
    model: providers.length > 0 ? providers[0].model : 'none',
  });
});

// ── Real auth endpoints ──────────────────────────────────────────

app.post('/api/auth/register', signupLimiter, async (req, res) => {
  const email = cleanEmail(req.body?.email);
  const name = cleanText(req.body?.name, 80);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const termsAccepted = Boolean(req.body?.termsAccepted);
  const marketingOptIn = Boolean(req.body?.marketingOptIn);
  const birthDate = req.body?.birthDate;

  if (!isValidEmail(email)) return res.status(400).json({ error: 'Enter a valid email.' });
  if (!name || name.length < 2) return res.status(400).json({ error: 'Enter your name.' });
  if (password.length < 8)
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  if (!termsAccepted)
    return res.status(400).json({ error: 'You must agree to the Terms and Privacy Policy.' });
  // COPPA: hard 13+ age gate — validate before any data is stored
  const dob = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) age--;
  if (!birthDate || isNaN(dob.getTime()) || age < 13)
    return res.status(403).json({ error: 'You must be 13 or older to create an account.' });

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing)
    return res
      .status(409)
      .json({ error: 'An account with this email already exists. Try signing in.' });

  const passwordHash = await bcrypt.hash(password, 12);
  const createdAt = new Date().toISOString();
  const unsubscribeToken = require('crypto').randomBytes(24).toString('hex');
  const result = db
    .prepare(
      'INSERT INTO users (email, name, password_hash, terms_accepted, marketing_opt_in, is_adult, created_at, unsubscribe_token) VALUES (?, ?, ?, ?, ?, 1, ?, ?)'
    )
    .run(
      email,
      name,
      passwordHash,
      termsAccepted ? 1 : 0,
      marketingOptIn ? 1 : 0,
      createdAt,
      unsubscribeToken
    );

  const token = jwt.sign({ userId: result.lastInsertRowid, email, name }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES,
  });

  // Welcome email — non-blocking, failure doesn't affect signup
  if (process.env.EMAIL_FROM) {
    const appUrl = process.env.APP_URL || `http://localhost:${process.env.PORT || 5173}`;
    mailer
      .sendMail({
        from: `"PromptPilot" <${process.env.EMAIL_FROM}>`,
        to: email,
        subject: 'Welcome to PromptPilot!',
        html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px">
          <h2 style="margin:0 0 8px;color:#14171f">Welcome, ${name}!</h2>
          <p style="color:#555">Your account is ready. Start crafting better AI prompts in seconds.</p>
          <a href="${appUrl}" style="display:inline-block;margin:20px 0;padding:12px 24px;background:#4355ff;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">Open PromptPilot</a>
          <p style="color:#888;font-size:13px">You're receiving this because you signed up at PromptPilot AI. <a href="${appUrl}/api/auth/unsubscribe?token=${unsubscribeToken}" style="color:#aaa">Unsubscribe</a></p>
        </div>
      `,
      })
      .catch(err => console.error('Welcome email error:', err.message));
  }

  res.json({ ok: true, token, user: { email, name, marketingOptIn } });
});

app.post('/api/auth/login', signupLimiter, async (req, res) => {
  const email = cleanEmail(req.body?.email);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email)) return res.status(400).json({ error: 'Enter a valid email.' });
  if (!password) return res.status(400).json({ error: 'Enter your password.' });

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user)
    return res.status(401).json({ error: 'No account found with this email. Try creating one.' });

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) return res.status(401).json({ error: 'Incorrect password.' });

  const token = jwt.sign({ userId: user.id, email: user.email, name: user.name }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES,
  });
  res.json({
    ok: true,
    token,
    user: { email: user.email, name: user.name, marketingOptIn: Boolean(user.marketing_opt_in) },
  });
});

app.get('/api/auth/me', (req, res) => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'No token.' });
  try {
    const payload = jwt.verify(auth.slice(7), JWT_SECRET);
    const user = db
      .prepare('SELECT email, name, marketing_opt_in FROM users WHERE id = ?')
      .get(payload.userId);
    if (!user) return res.status(401).json({ error: 'User not found.' });
    res.json({
      email: user.email,
      name: user.name,
      marketingOptIn: Boolean(user.marketing_opt_in),
    });
  } catch {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
  }
});

app.post('/api/auth/forgot-password', signupLimiter, async (req, res) => {
  const email = cleanEmail(req.body?.email);
  if (!isValidEmail(email)) return res.status(400).json({ error: 'Enter a valid email.' });

  const user = db.prepare('SELECT id, name FROM users WHERE email = ?').get(email);
  // Always return ok — don't reveal whether email exists
  if (!user) return res.json({ ok: true });

  const token = require('crypto').randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hour
  db.prepare('UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE id = ?').run(
    token,
    expires,
    user.id
  );

  const appUrl = process.env.APP_URL || `http://localhost:${process.env.PORT || 5173}`;
  const resetLink = `${appUrl}/reset-password.html?token=${token}`;

  try {
    await mailer.sendMail({
      from: `"PromptPilot" <${process.env.EMAIL_FROM}>`,
      to: email,
      subject: 'Reset your PromptPilot password',
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px">
          <h2 style="margin:0 0 8px">Reset your password</h2>
          <p style="color:#555">Hi ${user.name}, we got a request to reset your PromptPilot password.</p>
          <a href="${resetLink}" style="display:inline-block;margin:20px 0;padding:12px 24px;background:#4355ff;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">Reset password</a>
          <p style="color:#888;font-size:13px">This link expires in 1 hour. If you didn't request this, just ignore this email.</p>
        </div>
      `,
    });
    res.json({ ok: true });
  } catch (err) {
    console.error('Reset email error:', err.message);
    res.status(500).json({ error: 'Could not send reset email. Please try again.' });
  }
});

app.post('/api/auth/reset-password', signupLimiter, async (req, res) => {
  const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!token) return res.status(400).json({ error: 'Invalid reset link.' });
  if (password.length < 8)
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });

  const user = db
    .prepare('SELECT id, email, name, reset_token_expires FROM users WHERE reset_token = ?')
    .get(token);
  if (!user) return res.status(400).json({ error: 'Reset link is invalid or already used.' });
  if (new Date(user.reset_token_expires) < new Date())
    return res.status(400).json({ error: 'Reset link has expired. Please request a new one.' });

  const passwordHash = await bcrypt.hash(password, 12);
  db.prepare(
    'UPDATE users SET password_hash = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?'
  ).run(passwordHash, user.id);

  const jwtToken = jwt.sign({ userId: user.id, email: user.email, name: user.name }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES,
  });
  res.json({ ok: true, token: jwtToken, user: { email: user.email, name: user.name } });
});

// ── Legacy signup collector (kept for non-auth submissions) ──────
app.post('/api/signups', signupLimiter, async (req, res) => {
  const email = cleanEmail(req.body?.email);
  const name = cleanText(req.body?.name, 80);
  const source = cleanText(req.body?.source || 'app', 40);
  const authMode = cleanText(req.body?.authMode || 'signin', 40);
  const termsAccepted = Boolean(req.body?.termsAccepted);
  const marketingOptIn = Boolean(req.body?.marketingOptIn);

  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Enter a valid email.' });
  }

  if (!termsAccepted) {
    return res.status(400).json({ error: 'You must agree to the Terms and Privacy Policy.' });
  }

  const record = {
    email,
    name,
    source,
    authMode,
    termsAccepted,
    marketingOptIn,
    createdAt: new Date().toISOString(),
    userAgent: cleanText(req.get('user-agent'), 240),
  };

  try {
    await appendSignup(record);
    res.json({ ok: true, marketingOptIn });
  } catch (error) {
    console.error('Failed to save signup:', error);
    res.status(500).json({ error: 'Could not save sign-in details.' });
  }
});

app.post('/api/feedback', signupLimiter, async (req, res) => {
  const message = cleanText(req.body?.feedback || req.body?.message, 2000);
  const source = cleanText(req.body?.source || 'app', 40);
  const email = cleanEmail(req.body?.email || '');
  if (!message) {
    return res.status(400).json({ error: 'Feedback message is required.' });
  }
  const record = {
    message,
    source,
    email: email || undefined,
    createdAt: new Date().toISOString(),
    userAgent: cleanText(req.get('user-agent'), 240),
  };
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.appendFile(FEEDBACK_FILE, `${JSON.stringify(record)}\n`, 'utf8');
    db.prepare('INSERT INTO feedback (message, source, email, created_at) VALUES (?, ?, ?, ?)').run(
      record.message,
      record.source,
      record.email || null,
      record.createdAt
    );
    res.json({ ok: true });
  } catch (error) {
    console.error('Failed to save feedback:', error);
    res.status(500).json({ error: 'Could not save feedback.' });
  }
});

app.post('/api/generate', generateLimiter, async (req, res) => {
  const authPayload = optionalAuth(req);
  if (!authPayload) {
    const guestCheck = checkGuestLimit(req.ip || 'unknown');
    if (!guestCheck.allowed) {
      return res.status(429).json({
        guestLimitReached: true,
        used: guestCheck.used,
        limit: guestCheck.limit,
        error: `You've used all ${guestCheck.limit} free prompts for today. Sign in for unlimited access.`,
      });
    }
  }

  const validation = validateRequest(req.body || {});
  if (validation.error) {
    return res.status(400).json({ error: validation.error });
  }

  const { data } = validation;
  const skillLevel = cleanText(req.body?.skillLevel, 20) || 'normal';
  const userId = authPayload?.userId || null;
  const guestInfo = !authPayload
    ? {
        guestUsed:
          db.prepare('SELECT count FROM guest_counts WHERE ip = ?').get(req.ip || 'unknown')
            ?.count || 1,
        guestLimit: GUEST_DAILY_LIMIT,
      }
    : null;
  const truncationWarning = data.topicTruncated
    ? 'Your request was over 1200 characters and was trimmed. Consider splitting it into smaller parts for best results.'
    : null;

  const personalisationHint = getUserPersonalisationHint(userId);
  const personalised = Boolean(personalisationHint);

  if (!client) {
    const fallback = fallbackGenerate(data);
    const logId = logPrompt(data.topic, fallback, data.tool, skillLevel, userId);
    return res.json({
      ...fallback,
      promptLogId: logId,
      originalInput: data.topic,
      warning: 'AI is temporarily unavailable. A structured template was returned instead.',
      ...(guestInfo || {}),
    });
  }

  // Try providers in order: Groq (free) → OpenAI (paid credits) → local fallback
  const aiProviders = [
    groqClient && {
      c: groqClient,
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      name: 'groq',
    },
    openaiClient && {
      c: openaiClient,
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      name: 'openai',
    },
  ].filter(Boolean);

  let generated = null;
  let provenance = 'ai';
  let lastAiError = null;

  for (const provider of aiProviders) {
    try {
      generated = await generateWithOpenAI(
        data,
        personalisationHint,
        provider.c,
        provider.model,
        provider.name
      );
      provenance = provider.name;
      break;
    } catch (err) {
      console.error(`${provider.name} generation failed:`, err.message);
      lastAiError = err;
    }
  }

  if (generated) {
    const wordingIssues = promptPackageIssues(generated, data);
    if (wordingIssues.length) {
      const fallback = fallbackGenerate(data);
      const logId = logPrompt(data.topic, fallback, data.tool, skillLevel, userId);
      return res.json({
        ...fallback,
        promptLogId: logId,
        originalInput: data.topic,
        warning:
          truncationWarning ||
          'AI output did not pass quality checks, so a local prompt was returned.',
        ...(guestInfo || {}),
      });
    }
    const logId = logPrompt(data.topic, generated, data.tool, skillLevel, userId);
    return res.json({
      ...generated,
      promptLogId: logId,
      originalInput: data.topic,
      provenance,
      ...(personalised ? { personalised: true } : {}),
      ...(truncationWarning ? { warning: truncationWarning } : {}),
      ...(guestInfo || {}),
    });
  }

  // All AI providers failed — return local fallback
  console.error('All AI providers failed, using local fallback. Last error:', lastAiError?.message);
  const fallback = fallbackGenerate(data);
  const logId = logPrompt(data.topic, fallback, data.tool, skillLevel, userId);
  return res.status(502).json({
    ...fallback,
    promptLogId: logId,
    originalInput: data.topic,
    warning:
      truncationWarning ||
      'AI is temporarily unavailable. A structured template was returned instead.',
    ...(guestInfo || {}),
  });
});

app.post('/api/diagnose', generateLimiter, (req, res) => {
  const originalRequest = cleanText(req.body?.originalRequest, 1200);
  const badResponse = cleanText(req.body?.badResponse, 2000);

  if (!originalRequest) return res.status(400).json({ error: 'Provide your original request.' });
  if (!badResponse)
    return res.status(400).json({ error: 'Paste the AI response that did not work.' });

  const problems = [];
  const t = originalRequest.toLowerCase();
  const words = originalRequest.trim().split(/\s+/).length;

  if (words < 8)
    problems.push(
      `Too brief — only ${words} words left the AI guessing. Aim for at least 15 words.`
    );
  if (!/\b(i am a|i'm a|act as|as a|you are|i work|i'm an|i am an|my role)\b/i.test(t))
    problems.push(
      'No role or expert context was given — the AI defaulted to a generic response instead of a targeted one.'
    );
  if (
    !/\b(list|bullet|table|step|format|email|script|summary|checklist|plan|report|essay|outline)\b/i.test(
      t
    )
  )
    problems.push('No output format was specified. The AI chose how to respond on its own.');
  if (!/\b(for|because|i need|i want|goal|audience|purpose|so that|i'm trying)\b/i.test(t))
    problems.push(
      'No goal or target audience was stated — the AI could not tailor the depth or tone.'
    );
  if (!/\b(avoid|don't|do not|without|must|should|only|focus|specific|limit|max|tone)\b/i.test(t))
    problems.push(
      'No constraints were set. Without guardrails, AI defaults to broad, generic answers.'
    );

  const responseWords = badResponse.trim().split(/\s+/).length;
  if (responseWords < 30)
    problems.push('The AI gave a very short response — it needed more context to answer fully.');
  if (
    /^(certainly|of course|sure|here is|here are|i can help|i'd be happy)/i.test(badResponse.trim())
  )
    problems.push(
      'Response starts with filler phrases — a sign the prompt lacked clear direction.'
    );

  if (!problems.length)
    problems.push(
      'The prompt structure seems reasonable. Try switching to Deep mode or a different AI tool for this request.'
    );

  const validation = validateRequest({
    topic: originalRequest,
    tool: req.body?.tool || 'any-ai',
    searchMode: 'precision',
  });
  let improvedPrompt = '';
  if (!validation.error) improvedPrompt = fallbackGenerate(validation.data).optimizedPrompt;

  res.json({ problems, improvedPrompt });
});

const rateLimiter = makeRateLimiter(60 * 1000, 30); // 30 ratings/min per IP
app.post('/api/rate', rateLimiter, (req, res) => {
  const id = parseInt(req.body?.id, 10);
  const rating = cleanText(req.body?.rating, 20);
  if (!id || !['good', 'bad'].includes(rating))
    return res.status(400).json({ error: 'Invalid rating.' });

  // For authenticated users verify ownership — prevents cross-user rating
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    let userId = null;
    try {
      userId = jwt.verify(auth.slice(7), JWT_SECRET).userId;
    } catch {
      return res.status(401).json({ error: 'Session expired.' });
    }
    const log = db.prepare('SELECT user_id FROM prompt_logs WHERE id = ?').get(id);
    if (!log) return res.status(404).json({ error: 'Prompt not found.' });
    if (log.user_id !== userId) return res.status(403).json({ error: 'Not your prompt.' });
  }

  db.prepare('UPDATE prompt_logs SET rating = ? WHERE id = ?').run(rating, id);
  res.json({ ok: true });
});

app.post('/api/adapt', generateLimiter, (req, res) => {
  const validation = validateRequest({
    topic: req.body?.topic,
    tool: req.body?.tool,
    searchMode: req.body?.searchMode || 'normal',
  });
  if (validation.error) return res.status(400).json({ error: validation.error });
  const result = fallbackGenerate(validation.data);
  return res.json({ optimizedPrompt: result.optimizedPrompt });
});

app.post('/api/translate', generateLimiter, (req, res) => {
  const prompt = cleanText(req.body?.prompt, 2000);
  const toTool = cleanText(req.body?.toTool, 40).toLowerCase();
  if (!prompt) return res.status(400).json({ error: 'Paste a prompt to translate.' });
  if (!AI_TOOLS[toTool]) return res.status(400).json({ error: 'Choose a supported target tool.' });
  const validation = validateRequest({
    topic: prompt,
    tool: toTool,
    searchMode: req.body?.searchMode || 'normal',
  });
  if (validation.error) return res.status(400).json({ error: validation.error });
  const result = fallbackGenerate(validation.data);
  return res.json({ translatedPrompt: result.optimizedPrompt, tool: toTool });
});

// ── Firebase config for frontend ─────────────────────────────────
app.get('/api/config', (req, res) => {
  const apiKey = process.env.FIREBASE_API_KEY || '';
  const authDomain = process.env.FIREBASE_AUTH_DOMAIN || '';
  const projectId = process.env.FIREBASE_PROJECT_ID || '';
  res.json({
    firebase: apiKey ? { apiKey, authDomain, projectId } : null,
    providers: { google: Boolean(apiKey), apple: false },
  });
});

// ── Firebase social login ─────────────────────────────────────────
let firebaseAdmin = null;
(async () => {
  const pk = process.env.FIREBASE_PRIVATE_KEY;
  const ce = process.env.FIREBASE_CLIENT_EMAIL;
  const pid = process.env.FIREBASE_PROJECT_ID;
  if (pk && ce && pid) {
    try {
      const admin = require('firebase-admin');
      if (!admin.apps.length) {
        admin.initializeApp({
          credential: admin.credential.cert({
            projectId: pid,
            clientEmail: ce,
            privateKey: pk.replace(/\\n/g, '\n'),
          }),
        });
      }
      firebaseAdmin = admin;
      console.log('[firebase] Admin SDK initialized');
    } catch (err) {
      console.error('[firebase] Admin SDK init failed:', err.message);
    }
  }
})();

app.post('/api/auth/firebase', signupLimiter, async (req, res) => {
  const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken.trim() : '';
  if (!idToken) return res.status(400).json({ error: 'Missing idToken.' });
  if (!firebaseAdmin) return res.status(503).json({ error: 'Social login not configured yet.' });

  let decoded;
  try {
    decoded = await firebaseAdmin.auth().verifyIdToken(idToken);
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }

  const email = cleanEmail(decoded.email || '');
  const name = cleanText(decoded.name || email.split('@')[0], 80);
  const provider = decoded.firebase?.sign_in_provider || 'firebase';
  if (!isValidEmail(email)) return res.status(400).json({ error: 'No email from provider.' });

  let user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) {
    // COPPA: validate age before creating account from social login
    const birthDate = req.body?.birthDate;
    const dobS = new Date(birthDate);
    const todayS = new Date();
    let ageS = todayS.getFullYear() - dobS.getFullYear();
    const mS = todayS.getMonth() - dobS.getMonth();
    if (mS < 0 || (mS === 0 && todayS.getDate() < dobS.getDate())) ageS--;
    if (!birthDate || isNaN(dobS.getTime()) || ageS < 13)
      return res.status(403).json({ error: 'You must be 13 or older to create an account.' });

    const unsubscribeToken = require('crypto').randomBytes(24).toString('hex');
    const ins = db
      .prepare(
        'INSERT INTO users (email, name, password_hash, auth_provider, terms_accepted, marketing_opt_in, is_adult, created_at, unsubscribe_token) VALUES (?, ?, ?, ?, 1, 0, 1, ?, ?)'
      )
      .run(email, name, '', provider, new Date().toISOString(), unsubscribeToken);
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(ins.lastInsertRowid);
  }

  const token = jwt.sign({ userId: user.id, email: user.email, name: user.name }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES,
  });
  res.json({
    ok: true,
    token,
    user: { email: user.email, name: user.name, marketingOptIn: Boolean(user.marketing_opt_in) },
  });
});

// ── GDPR/CCPA: permanent account + data deletion ─────────────────
const accountDeleteLimiter = makeRateLimiter(60 * 1000, 3); // 3 attempts/min per IP
app.delete('/api/account', accountDeleteLimiter, (req, res) => {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized.' });
  let payload;
  try {
    payload = jwt.verify(auth.slice(7), JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Session expired.' });
  }
  const user = db.prepare('SELECT id, email FROM users WHERE id = ?').get(payload.userId);
  if (!user) return res.status(404).json({ error: 'Account not found.' });

  // Cascading hard delete — irreversible, no grace window (GDPR Art. 17 "without undue delay")
  db.transaction(() => {
    db.prepare('DELETE FROM prompt_logs WHERE user_id = ?').run(user.id);
    db.prepare('DELETE FROM feedback WHERE email = ?').run(user.email);
    db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
  })();

  res.json({ ok: true });
});

// ── Global error handler — never leak stack traces to clients ────
app.use((err, req, res, next) => {
  if (process.env.SENTRY_DSN) Sentry.captureException(err);
  console.error('[server error]', err.message);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

const PORT = process.env.PORT || 5173;
if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PromptPilot running on http://localhost:${PORT}`);
  });
}

// ── Server-side prompt history (authenticated users) ─────────────
app.get('/api/prompts', (req, res) => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer '))
    return res.status(401).json({ error: 'Sign in to view your prompt history.' });
  try {
    const payload = jwt.verify(auth.slice(7), JWT_SECRET);
    const prompts = db
      .prepare(
        'SELECT id, raw_prompt, optimized_prompt, quality_score, tool, intent, rating, created_at FROM prompt_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 50'
      )
      .all(payload.userId);
    res.json({ prompts });
  } catch {
    res.status(401).json({ error: 'Session expired.' });
  }
});

// ── User progress dashboard ─────────────────────────────────────
app.get('/api/progress', makeRateLimiter(60 * 1000, 20), (req, res) => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer '))
    return res.status(401).json({ error: 'Sign in to view your progress.' });
  let userId;
  try {
    userId = jwt.verify(auth.slice(7), JWT_SECRET).userId;
  } catch {
    return res.status(401).json({ error: 'Session expired.' });
  }

  const dailyScores = db
    .prepare(
      `SELECT DATE(created_at) as date,
              CAST(ROUND(AVG(quality_score)) AS INTEGER) as avg,
              COUNT(*) as count
       FROM prompt_logs
       WHERE user_id = ? AND quality_score > 0
         AND created_at >= DATE('now', '-30 days')
       GROUP BY DATE(created_at)
       ORDER BY date ASC`
    )
    .all(userId);

  const totals = db
    .prepare(
      `SELECT COUNT(*) as total,
              CAST(ROUND(AVG(CASE WHEN quality_score > 0 THEN quality_score END)) AS INTEGER) as allTimeAvg,
              MAX(quality_score) as bestScore
       FROM prompt_logs WHERE user_id = ?`
    )
    .get(userId);

  const goodRatings = db
    .prepare("SELECT COUNT(*) as n FROM prompt_logs WHERE user_id = ? AND rating = 'good'")
    .get(userId).n;

  const weeklyAvg =
    db
      .prepare(
        `SELECT CAST(ROUND(AVG(quality_score)) AS INTEGER) as avg
         FROM prompt_logs
         WHERE user_id = ? AND quality_score > 0
           AND created_at >= DATE('now', '-7 days')`
      )
      .get(userId).avg || 0;

  // Streak: consecutive days with at least one prompt
  const allDates = db
    .prepare(
      'SELECT DISTINCT DATE(created_at) as d FROM prompt_logs WHERE user_id = ? ORDER BY d DESC'
    )
    .all(userId)
    .map(r => r.d);

  let streak = 0;
  if (allDates.length) {
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    let checkDate = allDates[0] === today ? today : allDates[0] === yesterday ? yesterday : null;
    if (checkDate) {
      for (const d of allDates) {
        if (d === checkDate) {
          streak++;
          checkDate = new Date(new Date(checkDate + 'T12:00:00Z').getTime() - 86400000)
            .toISOString()
            .slice(0, 10);
        } else break;
      }
    }
  }

  // ── Voice profile ──────────────────────────────────────────────
  const intentRow = db
    .prepare(
      "SELECT intent, COUNT(*) as n FROM prompt_logs WHERE user_id = ? AND intent IS NOT NULL AND intent != '' GROUP BY intent ORDER BY n DESC LIMIT 1"
    )
    .get(userId);

  const tagRows = db
    .prepare(
      "SELECT tags FROM prompt_logs WHERE user_id = ? AND tags IS NOT NULL AND tags != '' LIMIT 200"
    )
    .all(userId);
  const tagCount = {};
  for (const row of tagRows) {
    for (const tag of row.tags.split(',')) {
      const t = tag.trim().toLowerCase();
      if (t) tagCount[t] = (tagCount[t] || 0) + 1;
    }
  }
  const topTags = Object.entries(tagCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(e => e[0]);

  const toolRow = db
    .prepare(
      'SELECT tool, COUNT(*) as n FROM prompt_logs WHERE user_id = ? AND tool IS NOT NULL GROUP BY tool ORDER BY n DESC LIMIT 1'
    )
    .get(userId);

  const wordRow = db
    .prepare(
      'SELECT ROUND(AVG(LENGTH(raw_prompt) / 5.0)) as avg FROM prompt_logs WHERE user_id = ? AND raw_prompt IS NOT NULL AND LENGTH(raw_prompt) > 10'
    )
    .get(userId);

  const allScores = db
    .prepare(
      'SELECT quality_score FROM prompt_logs WHERE user_id = ? AND quality_score > 0 ORDER BY created_at ASC'
    )
    .all(userId)
    .map(r => r.quality_score);
  let qualityTrend = 'new';
  if (allScores.length >= 5) {
    const half = Math.floor(allScores.length / 2);
    const olderAvg = allScores.slice(0, half).reduce((a, b) => a + b, 0) / half;
    const newerAvg = allScores.slice(half).reduce((a, b) => a + b, 0) / (allScores.length - half);
    qualityTrend =
      newerAvg > olderAvg + 5 ? 'improving' : newerAvg < olderAvg - 5 ? 'declining' : 'consistent';
  }

  res.json({
    streak,
    totalPrompts: totals.total || 0,
    weeklyAvg,
    allTimeAvg: totals.allTimeAvg || 0,
    bestScore: totals.bestScore || 0,
    goodRatings,
    dailyScores,
    profile: {
      dominantIntent: intentRow?.intent || null,
      topTags,
      favoredTool: toolRow?.tool || null,
      avgInputWords: wordRow?.avg ? Math.round(wordRow.avg) : 0,
      qualityTrend,
    },
  });
});

// ── One-click email unsubscribe ───────────────────────────────────
app.get('/api/auth/unsubscribe', (req, res) => {
  const token = typeof req.query.token === 'string' ? req.query.token.trim() : '';
  if (!token)
    return res
      .status(400)
      .send('<p style="font-family:sans-serif;padding:40px">Invalid unsubscribe link.</p>');
  const user = db.prepare('SELECT id, email FROM users WHERE unsubscribe_token = ?').get(token);
  if (!user)
    return res
      .status(400)
      .send(
        '<p style="font-family:sans-serif;padding:40px">This link is invalid or already used.</p>'
      );
  db.prepare('UPDATE users SET marketing_opt_in = 0 WHERE id = ?').run(user.id);
  const _appUrl = process.env.APP_URL || `http://localhost:${process.env.PORT || 5173}`;
  res.send(
    `<!DOCTYPE html><html><body style="font-family:sans-serif;text-align:center;padding:60px;color:#111"><h2 style="color:#4355ff">✓ Unsubscribed</h2><p><strong>${user.email}</strong> has been removed from tip emails.</p><a href="${_appUrl}" style="display:inline-block;margin-top:20px;padding:12px 24px;background:#4355ff;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">Return to PromptPilot AI</a></body></html>`
  );
});

// ── Update profile (name, marketing_opt_in) ───────────────────────
app.patch('/api/auth/profile', (req, res) => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer '))
    return res.status(401).json({ error: 'Not authenticated.' });
  try {
    const payload = jwt.verify(auth.slice(7), JWT_SECRET);
    const name = req.body?.name ? cleanText(req.body.name, 80) : null;
    const marketingOptIn =
      typeof req.body?.marketingOptIn === 'boolean' ? req.body.marketingOptIn : null;
    if (name !== null)
      db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, payload.userId);
    if (marketingOptIn !== null)
      db.prepare('UPDATE users SET marketing_opt_in = ? WHERE id = ?').run(
        marketingOptIn ? 1 : 0,
        payload.userId
      );
    const user = db
      .prepare('SELECT email, name, marketing_opt_in FROM users WHERE id = ?')
      .get(payload.userId);
    res.json({
      ok: true,
      user: { email: user.email, name: user.name, marketingOptIn: Boolean(user.marketing_opt_in) },
    });
  } catch {
    res.status(401).json({ error: 'Session expired.' });
  }
});

// ── Admin dashboard (owner email required) ────────────────────────
app.get('/admin', (req, res) => {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return res.status(401).send('Unauthorized');
  let payload;
  try {
    payload = jwt.verify(auth.slice(7), JWT_SECRET);
  } catch {
    return res.status(401).send('Unauthorized');
  }
  if (!OWNER_EMAIL || payload.email !== OWNER_EMAIL) return res.status(403).send('Forbidden');

  const totalUsers = db.prepare('SELECT COUNT(*) as n FROM users').get().n;
  const totalPrompts = db.prepare('SELECT COUNT(*) as n FROM prompt_logs').get().n;
  const guestPrompts = db
    .prepare('SELECT COUNT(*) as n FROM prompt_logs WHERE user_id IS NULL')
    .get().n;
  const userPrompts = db
    .prepare('SELECT COUNT(*) as n FROM prompt_logs WHERE user_id IS NOT NULL')
    .get().n;
  const avgQuality = Math.round(
    db.prepare('SELECT AVG(quality_score) as a FROM prompt_logs WHERE quality_score > 0').get().a ||
      0
  );
  const marketingOptIn = db
    .prepare('SELECT COUNT(*) as n FROM users WHERE marketing_opt_in = 1')
    .get().n;
  const byTool = db
    .prepare('SELECT tool, COUNT(*) as n FROM prompt_logs GROUP BY tool ORDER BY n DESC')
    .all();
  const recentUsers = db
    .prepare(
      'SELECT id, email, name, auth_provider, created_at FROM users ORDER BY created_at DESC LIMIT 25'
    )
    .all();
  const recentFeedback = db
    .prepare(
      'SELECT message, email, source, created_at FROM feedback ORDER BY created_at DESC LIMIT 10'
    )
    .all();
  const ratingStats = db
    .prepare(
      'SELECT rating, COUNT(*) as n FROM prompt_logs WHERE rating IS NOT NULL GROUP BY rating'
    )
    .all();
  const todayPrompts = db
    .prepare("SELECT COUNT(*) as n FROM prompt_logs WHERE created_at >= date('now')")
    .get().n;

  res.setHeader('Content-Type', 'text/html');
  res.send(`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>PromptPilot AI — Admin</title>
<style>
*{box-sizing:border-box}body{font-family:system-ui,sans-serif;margin:0;padding:24px;background:#f8fafc;color:#111}
h1{color:#4355ff;margin:0 0 4px}p.ts{color:#888;font-size:0.82rem;margin:0 0 24px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px;margin-bottom:24px}
.card{background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:16px}
.card .n{font-size:2rem;font-weight:700;color:#4355ff;line-height:1}.card .l{font-size:0.75rem;color:#666;margin-top:4px}
h2{margin:24px 0 8px;font-size:1rem;color:#374151}
table{width:100%;border-collapse:collapse;background:#fff;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;margin-bottom:24px}
th{background:#f9fafb;font-size:0.78rem;text-align:left;padding:10px 12px;color:#6b7280;border-bottom:1px solid #e5e7eb}
td{padding:9px 12px;font-size:0.85rem;border-bottom:1px solid #f3f4f6}tr:last-child td{border:none}
.fb{background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:12px 16px;margin-bottom:8px;font-size:0.85rem}
.fb .meta{color:#888;font-size:0.75rem;margin-bottom:4px}
</style></head><body>
<h1>PromptPilot AI Admin</h1>
<p class="ts">Dashboard · ${new Date().toUTCString()}</p>
<div class="grid">
  <div class="card"><div class="n">${totalUsers}</div><div class="l">Total Users</div></div>
  <div class="card"><div class="n">${marketingOptIn}</div><div class="l">Email Opt-In</div></div>
  <div class="card"><div class="n">${totalPrompts}</div><div class="l">Total Prompts</div></div>
  <div class="card"><div class="n">${todayPrompts}</div><div class="l">Prompts Today</div></div>
  <div class="card"><div class="n">${userPrompts}</div><div class="l">Auth Prompts</div></div>
  <div class="card"><div class="n">${guestPrompts}</div><div class="l">Guest Prompts</div></div>
  <div class="card"><div class="n">${avgQuality}</div><div class="l">Avg Quality</div></div>
  <div class="card"><div class="n">${ratingStats.find(r => r.rating === 'good')?.n || 0}</div><div class="l">👍 Ratings</div></div>
</div>
<h2>Prompts by Tool</h2>
<table><tr><th>Tool</th><th>Count</th></tr>${byTool.map(r => `<tr><td>${r.tool}</td><td>${r.n}</td></tr>`).join('')}</table>
<h2>Recent Users (last 25)</h2>
<table><tr><th>ID</th><th>Email</th><th>Name</th><th>Provider</th><th>Joined</th></tr>
${recentUsers.map(u => `<tr><td>${u.id}</td><td>${u.email}</td><td>${u.name}</td><td>${u.auth_provider || 'email'}</td><td>${(u.created_at || '').slice(0, 10)}</td></tr>`).join('')}</table>
<h2>Recent Feedback</h2>
${recentFeedback.map(f => `<div class="fb"><div class="meta">${f.email || 'anonymous'} · ${f.source || ''} · ${(f.created_at || '').slice(0, 10)}</div>${f.message}</div>`).join('')}
</body></html>`);
});

// ── Weekly tips email scheduler ──────────────────────────────────
// Runs every 24 hours; sends tips only on Mondays to opted-in users.
const WEEKLY_TIPS = [
  {
    subject: 'Tip: Add context to get better answers',
    body: 'Start every prompt with <b>WHO</b> you are, <b>WHAT</b> you need, and <b>WHY</b> — AI gives 40% better answers with this context.',
  },
  {
    subject: 'Tip: Use the right AI tool for the job',
    body: 'ChatGPT is great for drafts, Claude excels at reasoning, Perplexity for research. PromptPilot helps you target the right one.',
  },
  {
    subject: 'Tip: Structure your output format',
    body: "Tell AI exactly how to format the answer — bullet list, table, numbered steps — and you'll spend less time reformatting.",
  },
  {
    subject: 'Tip: Rate your prompts to improve faster',
    body: 'After each generated prompt, tap thumbs up/down. This trains your intuition for what makes a great prompt.',
  },
];

setInterval(
  async () => {
    if (!process.env.EMAIL_FROM) return;
    if (new Date().getDay() !== 1) return; // Mondays only

    const users = db
      .prepare('SELECT email, name, unsubscribe_token FROM users WHERE marketing_opt_in = 1')
      .all();
    if (!users.length) return;

    const weekNum = Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000));
    const tip = WEEKLY_TIPS[weekNum % WEEKLY_TIPS.length];
    const appUrl = process.env.APP_URL || `http://localhost:${PORT}`;

    let sent = 0;
    for (const user of users) {
      try {
        await mailer.sendMail({
          from: `"PromptPilot" <${process.env.EMAIL_FROM}>`,
          to: user.email,
          subject: tip.subject,
          html: `
          <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px">
            <h2 style="margin:0 0 8px;color:#14171f">${tip.subject}</h2>
            <p style="color:#555">Hi ${user.name}, here's your weekly prompt tip:</p>
            <p style="color:#14171f;font-size:16px;line-height:1.6;padding:16px;background:#f7f9fc;border-radius:8px">${tip.body}</p>
            <a href="${appUrl}" style="display:inline-block;margin:20px 0;padding:12px 24px;background:#4355ff;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">Try it now</a>
            <p style="color:#aaa;font-size:12px">To unsubscribe from tip emails, <a href="${appUrl}/api/auth/unsubscribe?token=${user.unsubscribe_token || ''}" style="color:#aaa">click here</a>.</p>
          </div>
        `,
        });
        sent += 1;
        await new Promise(r => setTimeout(r, 2000)); // avoid Gmail rate limits
      } catch (err) {
        console.error(`Tips email error for ${user.email}:`, err.message);
      }
    }
    console.log(`[tips] Sent weekly tip "${tip.subject}" to ${sent} users`);
  },
  24 * 60 * 60 * 1000
);

// Daily SQLite backup — runs once at startup then every 24 h
// Stores up to 7 timestamped snapshots in DATA_DIR/backups/; prunes older ones.
// Uses SQLite Online Backup API (db.backup) — non-blocking, consistent under load.
// ADR: docs/decisions/0003-sqlite-backup-strategy.md
async function runDailyBackup() {
  const backupsDir = path.join(DATA_DIR, 'backups');
  require('fs').mkdirSync(backupsDir, { recursive: true });

  const dateStr = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const destFile = `users-${dateStr}.db`;
  const destPath = path.join(backupsDir, destFile);

  try {
    await db.backup(destPath);
    console.log(`[backup] completed → ${destFile}`);
  } catch (err) {
    console.error(`[backup] failed: ${err.message}`);
    return;
  }

  // Prune backups older than 7 days
  try {
    const files = require('fs')
      .readdirSync(backupsDir)
      .filter(f => f.startsWith('users-') && f.endsWith('.db'))
      .sort(); // ISO date prefix sorts chronologically
    const toDelete = files.slice(0, Math.max(0, files.length - 7));
    for (const f of toDelete) {
      require('fs').unlinkSync(path.join(backupsDir, f));
      console.log(`[backup] pruned ${f}`);
    }
  } catch (err) {
    console.error(`[backup] prune error: ${err.message}`);
  }
}

runDailyBackup(); // run once at startup
setInterval(runDailyBackup, 24 * 60 * 60 * 1000);

module.exports = { app, db, rateLimitStore };
