require('dotenv').config();

const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const OpenAI = require('openai');

const app = express();
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});
app.use(express.json({ limit: '64kb' }));

app.use('/web', express.static(path.join(__dirname, 'public-web')));
app.use(express.static(path.join(__dirname, 'public')));

const DATA_DIR = path.join(__dirname, 'data');
const SIGNUPS_FILE = path.join(DATA_DIR, 'signups.jsonl');

const client = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

const ALLOWED_USE_CASES = new Set([
  'marketing',
  'sales',
  'customer-support',
  'hr',
  'operations',
  'research',
  'writing',
  'image',
  'strategy',
  'coding',
]);

const AI_TOOLS = {
  'any-ai': {
    label: 'Any AI assistant',
    guidance: 'Use provider-neutral wording that works across ChatGPT, Claude, Gemini, Grok, Meta AI, Copilot, Perplexity, and similar tools.',
  },
  chatgpt: {
    label: 'ChatGPT',
    guidance: 'Use direct instructions, role, context, output format, and follow-up questions.',
  },
  claude: {
    label: 'Claude',
    guidance: 'Use clear context, explicit constraints, careful reasoning instructions, and concise final formatting.',
  },
  gemini: {
    label: 'Gemini',
    guidance: 'Use structured context, multimodal-friendly wording, source-checking requests, and clear output sections.',
  },
  grok: {
    label: 'Grok',
    guidance: 'Use direct wording, current-information checks, uncertainty flags, and practical recommendations.',
  },
  'meta-ai': {
    label: 'Meta AI',
    guidance: 'Use plain-language instructions, clear audience context, and simple reusable output structure.',
  },
  perplexity: {
    label: 'Perplexity',
    guidance: 'Use research-oriented instructions, source-aware wording, and verification steps.',
  },
  copilot: {
    label: 'Microsoft Copilot',
    guidance: 'Use workplace-friendly instructions, document-ready formatting, and action-oriented output.',
  },
};

const REQUIRED_FIELDS = ['topic'];

const SEARCH_MODES = {
  normal: {
    label: 'Normal search',
    description: 'Balanced answer with useful structure and practical next steps.',
  },
  precision: {
    label: 'Precision mode',
    description: 'Very detailed prompt with stricter assumptions, edge cases, and quality checks.',
  },
  deep: {
    label: 'Deep search',
    description: 'Research-style prompt that asks the AI to verify, compare, cite uncertainty, and separate facts from assumptions.',
  },
};

const DEFAULT_AVOID_PATTERN = /fake citations|unsupported claims|unnecessary jargon|generic filler|overly long responses/i;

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
  /before finalizing/i,
  /user request\s*:/i,
  /goal\s*:/i,
  /audience\s*:/i,
  /output format\s*:/i,
  /do not do this\s*:/i,
  /<prompt_packet|<user_request|<\/prompt_packet|<\/user_request/i,
];

const commonWordingFixes = [
  [/\bprmompts?\b/gi, (match) => (match.toLowerCase().endsWith('s') ? 'prompts' : 'prompt')],
  [/\bpromtps?\b/gi, (match) => (match.toLowerCase().endsWith('s') ? 'prompts' : 'prompt')],
  [/\bprmopts?\b/gi, (match) => (match.toLowerCase().endsWith('s') ? 'prompts' : 'prompt')],
  [/\bpromts?\b/gi, (match) => (match.toLowerCase().endsWith('s') ? 'prompts' : 'prompt')],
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
    'missingInfoQuestions',
    'whyItWorks',
    'verificationPlan',
    'redFlags',
    'qualityScore',
    'checklist',
    'suggestedAIMode',
    'title',
    'tags',
  ],
  properties: {
    optimizedPrompt: { type: 'string' },
    shortPrompt: { type: 'string' },
    advancedPrompt: { type: 'string' },
    trustPrompt: { type: 'string' },
    missingInfoQuestions: {
      type: 'array',
      items: { type: 'string' },
      minItems: 0,
      maxItems: 6,
    },
    whyItWorks: {
      type: 'array',
      items: { type: 'string' },
      minItems: 3,
      maxItems: 6,
    },
    verificationPlan: {
      type: 'array',
      items: { type: 'string' },
      minItems: 3,
      maxItems: 6,
    },
    redFlags: {
      type: 'array',
      items: { type: 'string' },
      minItems: 3,
      maxItems: 6,
    },
    qualityScore: { type: 'integer', minimum: 0, maximum: 100 },
    checklist: {
      type: 'object',
      additionalProperties: false,
      required: checklistKeys,
      properties: Object.fromEntries(checklistKeys.map((key) => [key, { type: 'boolean' }])),
    },
    suggestedAIMode: { type: 'string' },
    title: { type: 'string' },
    tags: {
      type: 'array',
      items: { type: 'string' },
      minItems: 2,
      maxItems: 6,
    },
  },
};

function cleanText(value, maxLength = 2000) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, maxLength);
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
  if (isImagePromptRequestText(text)) return 'image';
  if (/code|bug|api|function|app|database|react|node|python|java|typescript|android|ios/.test(targetText)) return 'coding';
  if (/study|exam|homework|learn|explain|student|class|essay|notes|assignment|what is|why does|how does|history|science|math|concept/.test(targetText)) return 'research';
  if (/youtube|tiktok|instagram|post|reel|script|caption|creator|content|newsletter|blog/.test(targetText)) return 'writing';
  if (/customer|support|reply|complaint|ticket|refund|angry|email response/.test(targetText)) return 'customer-support';
  if (/sell|sales|lead|prospect|outreach|follow.?up|pitch|cold email|demo meeting/.test(targetText)) return 'sales';
  if (/hire|hr|employee|interview|job description|performance review/.test(targetText)) return 'hr';
  if (/workflow|process|sop|operations|inventory|vendor|team process/.test(targetText)) return 'operations';
  if (/strategy|plan|roadmap|decision|market|competitor|business model/.test(targetText)) return 'strategy';
  if (/write|rewrite|improve|summarize|summarise|draft|message|letter|story|resume|bio|description/.test(targetText)) return 'writing';
  return 'research';
}

function inferAudience(topic, useCase) {
  const text = normalizePromptWording(topic).toLowerCase();
  const targetText = isPromptRequestText(text) ? unwrapPromptRequest(text).toLowerCase() : text;
  if (/student|exam|homework|class|assignment/.test(targetText)) return 'students or learners';
  if (/creator|youtube|tiktok|instagram|audience|followers/.test(targetText)) return 'content creators and their audience';
  if (/founder|startup|business|customer|sales|marketing|team|client|prospect|lead/.test(targetText)) return 'business users or team members';
  if (/parent|teacher|coach|patient|traveler|traveller|beginner/.test(targetText)) return 'non-technical everyday users';
  if (useCase === 'coding') return 'developers or technical users';
  return 'general users';
}

function inferGoal(topic, useCase) {
  const target = isPromptRequestText(topic) ? unwrapPromptRequest(topic) : topic;
  if (isImagePromptRequestText(topic)) return `Create a strong image-generation prompt for: ${target}`;
  const action = useCase === 'coding' ? 'solve or implement the technical request' : 'produce a useful, accurate, and clearly structured answer';
  return `Help the user ${action} for: ${target}`;
}

function inferOutputFormat(topic, useCase) {
  const text = normalizePromptWording(topic).toLowerCase();
  const targetText = isPromptRequestText(text) ? unwrapPromptRequest(text).toLowerCase() : text;
  if (isImagePromptRequestText(text)) return 'copy-paste-ready image generation prompt';
  if (/email|reply/.test(targetText)) return 'ready-to-send email';
  if (/table|compare|comparison/.test(targetText)) return 'comparison table';
  if (/checklist|steps|to.?do/.test(targetText)) return 'checklist';
  if (/script|video|reel|tiktok|youtube/.test(targetText)) return 'script with sections';
  if (/plan|roadmap|strategy/.test(targetText)) return 'step-by-step plan';
  if (/study|learn|explain/.test(targetText)) return 'clear explanation with examples';
  if (useCase === 'coding') return 'implementation steps with code where useful';
  return 'structured answer with bullets and next steps';
}

function isPromptRequestText(text) {
  return /\b(prompt|prompts|instruction|instructions)\b/i.test(String(text || ''));
}

function isImagePromptRequestText(text) {
  return /\b(prompt|prompts|instruction|instructions)\b.*\b(image|photo|picture|artwork|visual|logo|poster|thumbnail|reference)\b|\b(image|photo|picture|artwork|visual|logo|poster|thumbnail)\b.*\b(prompt|prompts|instruction|instructions)\b|\b(generate|create|make)\b.*\b(image|photo|picture|artwork|visual|logo|poster|thumbnail)\b|\bexact image\b|\battached image\b|\breference image\b|\btext-to-image\b|\bmidjourney\b|\bdall[ -]?e\b|\bstable diffusion\b|\bflux\b/i.test(String(text || ''));
}

function hasImageAttachment(data) {
  return /\bimage\/(jpeg|jpg|png|webp|heic|gif)\b|\.(jpe?g|png|webp|heic|gif)\b|\battached image\b|\breference image\b|\battached reference\b/i.test(
    `${data.topic} ${data.context}`
  );
}

function unwrapPromptRequest(topic) {
  return normalizePromptWording(cleanText(topic, 1200))
    .replace(/[.!?]+$/, '')
    .replace(/^(please\s+)?(can|could|would)\s+you\s+/i, '')
    .replace(/^please\s+/i, '')
    .replace(/^help\s+me\s+(to\s+|with\s+)?/i, '')
    .replace(/^i\s+need\s+(you\s+to\s+|to\s+)?/i, '')
    .replace(/^(give|create|write|make|draft|generate)\s+(me\s+)?(a\s+|an\s+)?(best\s+|strong\s+|accurate\s+|good\s+|perfect\s+)?prompt\s+(that\s+helps\s+me\s+|to\s+|for\s+)?/i, '')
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

function uniquePromptLines(prompt) {
  const seen = new Set();
  return String(prompt || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => {
      const key = line.toLowerCase().replace(/[^\w]+/g, ' ').trim();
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
  const actionLike = /^(make|create|write|draft|explain|compare|plan|analyze|analyse|summarize|summarise|teach|fix|build|generate|turn|give|prepare|design|develop|review|improve|rewrite|research|find|list)\b/i;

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

  if (/\b(plan|strategy|roadmap|checklist|script|email|message|reply|summary|outline|schedule|budget|lesson|guide)\b/i.test(simplified) && !actionLike.test(simplified)) {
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
  if (/\b(ideas|examples|posts|questions|captions|steps|tips|options|names|prompts|scripts|emails|messages|plans)$/i.test(text)) return text;
  return `${/^[aeiou]/i.test(text) ? 'an' : 'a'} ${text}`;
}

function isHighStakes(data) {
  return /legal|lawsuit|contract|medical|health|medicine|diagnosis|symptom|finance|financial|invest|investment|tax|compliance|security|privacy|safety|emergency|insurance/i.test(
    `${data.topic} ${data.context} ${data.constraints}`
  );
}

function isVeryShortRequest(data) {
  return cleanText(data.topic, 1200).split(/\s+/).filter(Boolean).length <= 5;
}

function roleForUseCase(useCase) {
  const roles = {
    coding: 'expert technical problem solver',
    image: 'expert image-generation prompt engineer',
    research: 'expert research and explanation assistant',
    writing: 'expert writing and communication assistant',
    'customer-support': 'expert customer support assistant',
    sales: 'expert sales communication assistant',
    hr: 'expert HR and workplace communication assistant',
    operations: 'expert operations and process design assistant',
    strategy: 'expert strategy assistant',
    marketing: 'expert marketing assistant',
  };
  return roles[useCase] || 'expert AI assistant';
}

function intentInstruction(data) {
  if (isVeryShortRequest(data)) {
    return 'The request is short, so infer the most likely useful intent from the words provided. Do not overcomplicate it. If multiple meanings are equally likely, ask one or two clarifying questions before answering.';
  }
  return 'Infer the user\'s intent from the request and keep the answer focused on that intent. Do not add unrelated advice.';
}

function accuracyInstruction(data) {
  const base = [
    'Do not invent facts, statistics, citations, quotes, dates, prices, laws, policies, source names, or technical details.',
    'Clearly separate known facts, assumptions, recommendations, and items that need verification whenever accuracy matters.',
    'If you are uncertain, say what is uncertain and explain how to verify it.',
  ];

  if (data.searchMode === 'deep') {
    base.push('Use a deeper verification mindset: compare alternatives, mark claims that may require current sources, and list what should be checked externally if browsing or source access is unavailable.');
  } else if (data.searchMode === 'precision') {
    base.push('Use a precision pass: check ambiguity, edge cases, conflicting constraints, and whether the final answer actually satisfies the user.');
  }

  return base;
}

function validateRequest(body) {
  const topic = normalizePromptWording(cleanText(body.topic || body.prompt || body.request, 1200));
  const inferredUseCase = inferUseCase(topic);
  const rawAudience = cleanText(body.audience, 600);
  const rawContext = cleanText(body.context, 1600);
  const rawOutputFormat = cleanText(body.outputFormat, 120);
  const rawTone = cleanText(body.tone, 120);
  const rawConstraints = cleanText(body.constraints, 900);
  const rawExamples = cleanText(body.examples, 1200);
  const rawAvoid = cleanText(body.avoid, 900);
  const hasCustomAvoid = Boolean(rawAvoid && !DEFAULT_AVOID_PATTERN.test(rawAvoid));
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
    constraints: rawConstraints || 'Ask clarifying questions if needed. Do not invent facts. Flag what must be verified.',
    examples: rawExamples,
    avoid: rawAvoid || 'Avoid confident guesses, fake citations, unsupported claims, unnecessary jargon, overly long responses, and generic filler.',
    hasUserAudience: Boolean(rawAudience),
    hasUserContext: Boolean(rawContext),
    hasUserOutputFormat: Boolean(rawOutputFormat),
    hasUserTone: Boolean(rawTone),
    hasUserConstraints: Boolean(rawConstraints),
    hasUserAvoid: hasCustomAvoid,
  };

  const missing = REQUIRED_FIELDS.filter((field) => !data[field]);
  if (missing.length) {
    return { error: `Missing required field${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}` };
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
  return {
    clearGoal: data.goal.length >= 12,
    audienceDefined: data.audience.length >= 8,
    contextProvided: data.context.length >= 20,
    formatDefined: Boolean(data.outputFormat),
    constraintsDefined: data.constraints.length >= 8,
    examplesIncluded: data.examples.length >= 10,
    avoidanceDefined: data.avoid.length >= 8,
    riskAcknowledged: /legal|medical|finance|financial|tax|health|compliance|security/i.test(
      `${data.topic} ${data.goal} ${data.context} ${data.constraints}`
    )
      ? data.avoid.length >= 8 || data.constraints.length >= 20
      : true,
  };
}

function calculateQualityScore(checklist, data) {
  const weights = {
    clearGoal: 18,
    audienceDefined: 14,
    contextProvided: 16,
    formatDefined: 12,
    constraintsDefined: 12,
    examplesIncluded: 8,
    avoidanceDefined: 8,
    riskAcknowledged: 12,
  };
  const base = Object.entries(weights).reduce(
    (score, [key, weight]) => score + (checklist[key] ? weight : 0),
    0
  );
  const specificityBonus = Math.min(8, Math.floor((data.topic.length + data.context.length) / 160));
  const modeBonus = data.searchMode === 'precision' ? 4 : data.searchMode === 'deep' ? 6 : 0;
  return Math.max(0, Math.min(100, base + specificityBonus + modeBonus));
}

function missingQuestions(checklist, data) {
  if (isImagePromptRequestText(data.topic)) {
    const questions = [];
    if (!hasImageAttachment(data)) questions.push('Can you attach the reference image or describe the exact visual style?');
    questions.push('Should the generated image keep the same aspect ratio, crop, and background as the reference?');
    questions.push('Should the result be photorealistic, illustrated, cinematic, product-style, or another visual style?');
    return questions.slice(0, 3);
  }

  const questions = [];
  if (!checklist.clearGoal) questions.push('What exact decision, document, or outcome should the AI help produce?');
  if (!checklist.audienceDefined) questions.push('Who will read or use the final answer?');
  if (!checklist.contextProvided) questions.push('What background details should the AI know before answering?');
  if (!checklist.formatDefined) questions.push('Should the answer be a table, email, checklist, plan, script, or another format?');
  if (!checklist.constraintsDefined) questions.push('Are there limits for length, budget, tone, sources, timing, or tools?');
  if (!checklist.examplesIncluded) questions.push('Do you have an example of a good answer or style to copy?');
  if (!checklist.avoidanceDefined) questions.push('What should the AI avoid doing or assuming?');
  if (!checklist.riskAcknowledged) questions.push('Does this need verification, disclaimers, or human review because it is high-stakes?');
  return questions.slice(0, 6);
}

function cleanPromptOutput(prompt) {
  const blockedLabel = /^(user request|goal|audience|context|deliverable|output format|tone|rules|response rules|provider fit|depth|original goal|topic\/request|topic|style or example reference|reasoning and accuracy rules|quality check before final answer|precision mode|deep search mode|preferred response structure|follow these limits|avoid this)\s*:/i;
  const blockedLine = /^(silently identify|do not show this internal analysis|do not reveal hidden chain-of-thought|before finalizing|before the final answer, run a final quality check|for complex or research-heavy parts, break the task into sub-questions internally)/i;
  const cleaned = String(prompt || '')
    .split('\n')
    .map((line) => line.trimEnd())
    .map((line) => line.trim().replace(blockedLabel, '').trim())
    .filter((line) => !blockedLine.test(line))
    .filter(Boolean)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return uniquePromptLines(normalizePromptWording(cleaned));
}

function cleanGeneratedPrompts(result) {
  return {
    ...result,
    optimizedPrompt: cleanPromptOutput(result.optimizedPrompt),
    shortPrompt: cleanPromptOutput(result.shortPrompt),
    advancedPrompt: cleanPromptOutput(result.advancedPrompt),
    trustPrompt: cleanPromptOutput(result.trustPrompt),
    title: normalizePromptWording(result.title || ''),
    suggestedAIMode: normalizePromptWording(result.suggestedAIMode || ''),
    missingInfoQuestions: cleanStringList(result.missingInfoQuestions),
    whyItWorks: cleanStringList(result.whyItWorks),
    verificationPlan: cleanStringList(result.verificationPlan),
    redFlags: cleanStringList(result.redFlags),
    tags: cleanTags(result.tags),
  };
}

function cleanStringList(items) {
  const seen = new Set();
  return (Array.isArray(items) ? items : [])
    .map((item) => normalizePromptWording(item))
    .filter(Boolean)
    .filter((item) => {
      const key = item.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function cleanTags(tags) {
  const seen = new Set();
  return (Array.isArray(tags) ? tags : [])
    .map((tag) => normalizePromptWording(tag).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, ''))
    .filter(Boolean)
    .filter((tag) => {
      if (seen.has(tag)) return false;
      seen.add(tag);
      return true;
    })
    .slice(0, 6);
}

function truncateClean(value, maxLength = 80) {
  const text = normalizePromptWording(value);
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

function buildImagePrompt(data, depth = 'optimized') {
  const attachedReference = hasImageAttachment(data);
  const target = unwrapPromptRequest(data.topic) || data.topic;
  const referenceLine = attachedReference
    ? 'Use the attached reference image as the primary visual guide.'
    : `Create an image based on this request: ${sentenceCase(target)}.`;
  const fidelityLine = attachedReference
    ? 'Match the reference as closely as possible in subject, composition, framing, camera angle, perspective, lighting, color palette, background, style, texture, mood, and level of detail.'
    : 'Make the image visually specific, polished, and complete, with clear subject placement, composition, lighting, background, style, and mood.';
  const safetyLine =
    'Do not add extra objects, text, logos, watermarks, borders, distorted anatomy, random decorations, or unrelated background details.';
  const exactnessLine =
    'If exact duplication is not possible, create the closest faithful version while preserving the same overall look and visual intent.';

  if (depth === 'short') {
    return [
      referenceLine,
      fidelityLine,
      safetyLine,
      exactnessLine,
      'Output only the final image.',
    ].join('\n');
  }

  const lines = [
    referenceLine,
    fidelityLine,
    'Preserve the main subject, proportions, spatial relationships, visual hierarchy, lighting direction, color balance, and overall atmosphere.',
    safetyLine,
    exactnessLine,
  ];

  if (data.hasUserConstraints) lines.push(`Respect this constraint: ${data.constraints}.`);

  if (depth === 'advanced') {
    lines.push(
      'Before generating, visually inspect the reference for subject, setting, composition, lens feel, lighting, colors, materials, textures, style, and any details that must remain consistent.',
      'Generate one cohesive final image, not a collage, explanation, or list of options.'
    );
  } else {
    lines.push('Generate one cohesive final image, not an explanation or list of options.');
  }

  return lines.join('\n');
}

function buildImageTrustPrompt(data) {
  const lines = [
    hasImageAttachment(data)
      ? 'Use the attached reference image as the main visual guide.'
      : `Create an image based on this request: ${sentenceCase(unwrapPromptRequest(data.topic) || data.topic)}.`,
    'Match the requested composition, style, lighting, color palette, subject placement, background, and mood as closely as the image tool allows.',
    'Do not invent text, logos, watermarks, private identity details, or extra objects that are not requested or visible in the reference.',
    'If exact duplication is not possible, create the closest faithful version while keeping the same visual intent.',
    'Output only the final image.',
  ];
  return lines.join('\n');
}

function buildPrompt(data, depth = 'optimized') {
  if (isImagePromptRequestText(data.topic)) {
    return buildImagePrompt(data, depth);
  }

  const target = AI_TOOLS[data.tool];
  const role = `Act as an ${roleForUseCase(data.useCase)}.`;
  const audienceSentence =
    data.hasUserAudience || (data.audience && data.audience !== 'general users')
      ? `Write it so it is useful for ${data.audience}.`
      : 'Make it easy to understand and useful for the person asking.';
  const contextSentence = data.context
    ? `Use this background context while answering: ${data.context}.`
    : 'If important context is missing, make only reasonable assumptions and state them briefly.';
  const exampleSentence = data.examples ? `Match this useful style or reference when helpful: ${data.examples}` : '';
  const verificationSentence =
    data.searchMode === 'deep'
      ? 'Separate facts from assumptions, flag anything that needs current verification, and do not invent citations, statistics, dates, prices, policies, or source names.'
      : data.searchMode === 'precision'
        ? 'Be precise, check for ambiguity, avoid unsupported claims, and include only details that directly improve the answer.'
        : 'Use accurate plain language, and say when a fact or recommendation is uncertain.';

  if (depth === 'short') {
    return [
      role,
      promptTaskSentence(data.topic),
      `${audienceSentence} Return it as a ${data.outputFormat}. ${toneSentence(data.tone)} ${verificationSentence}`,
    ].join('\n');
  }

  const lines = [
    role,
    promptTaskSentence(data.topic),
    `${audienceSentence} Return it as a ${data.outputFormat}. ${toneSentence(data.tone)}`,
    'Make the answer specific, useful, and easy to act on.',
    contextSentence,
    verificationSentence,
    'If critical information is missing, ask up to three concise clarifying questions. Otherwise, make reasonable assumptions and state them briefly.',
  ];

  if (data.hasUserConstraints) lines.push(`Respect this constraint: ${data.constraints}.`);
  if (data.hasUserAvoid) lines.push(avoidSentence(data.avoid));
  if (data.tool !== 'any-ai') lines.push(`Use wording that works well in ${target.label}.`);

  if (data.examples) {
    lines.push(exampleSentence);
  }

  if (data.searchMode === 'precision') {
    lines.push(
      'Use a precision pass: resolve ambiguity, cover edge cases, and keep the final answer tightly aligned with the request.'
    );
  }

  if (data.searchMode === 'deep') {
    lines.push(
      'For research-heavy claims, separate facts from assumptions and list what should be verified with current or primary sources.'
    );
  }

  if (depth === 'advanced') {
    lines.push(
      'Organize the response so it starts with the final usable answer, then gives brief assumptions, important tradeoffs or verification needs, and clear next actions.'
    );
  }

  return lines.filter(Boolean).join('\n');
}

function buildTrustPrompt(data) {
  if (isImagePromptRequestText(data.topic)) {
    return buildImageTrustPrompt(data);
  }

  const target = AI_TOOLS[data.tool];
  const opening = data.tool === 'any-ai'
    ? 'Act as a careful, source-aware assistant.'
    : `Act as a careful, source-aware assistant using ${target.label}.`;
  return [
    `${opening} ${promptTaskSentence(data.topic)}`,
    intentInstruction(data),
    `${data.hasUserAudience || data.audience !== 'general users' ? `Write it so it is useful for ${data.audience}. ` : ''}Return it as a ${data.outputFormat}. ${toneSentence(data.tone)}`,
    data.context ? `Use this context: ${data.context}` : 'If context is missing, state reasonable assumptions briefly.',
    data.hasUserConstraints ? `Respect this constraint: ${data.constraints}.` : '',
    data.hasUserAvoid ? avoidSentence(data.avoid) : '',
    'If critical information is missing, ask up to three concise clarifying questions. Otherwise, make reasonable assumptions and state them briefly.',
    ...accuracyInstruction(data),
    'End with one practical next step the user can take before relying on the answer.',
  ].join('\n');
}

function promptPackageIssues(result, data) {
  const issues = [];
  const imageRequest = isImagePromptRequestText(data.topic);
  const promptRequest = isPromptRequestText(data.topic);

  for (const field of promptFields) {
    const prompt = cleanPromptOutput(result?.[field] || '');
    if (!prompt) {
      issues.push(`${field} is empty`);
      continue;
    }

    if (prompt.length < 60 && field !== 'shortPrompt') {
      issues.push(`${field} is too short`);
    }

    for (const pattern of blockedPromptPhrases) {
      if (pattern.test(prompt)) {
        issues.push(`${field} contains blocked wording`);
        break;
      }
    }

    if (imageRequest) {
      if (recursivePromptPattern.test(prompt)) {
        issues.push(`${field} is recursive instead of image-ready`);
      }
      if (!/reference|attached|image|visual/i.test(prompt)) {
        issues.push(`${field} does not describe the image-generation task`);
      }
    } else if (promptRequest && recursivePromptPattern.test(prompt)) {
      issues.push(`${field} asks for another prompt instead of the final task`);
    }
  }

  if (!Array.isArray(result?.missingInfoQuestions)) issues.push('missingInfoQuestions is not an array');
  if (!Array.isArray(result?.whyItWorks) || result.whyItWorks.length < 3) issues.push('whyItWorks is incomplete');
  if (!Number.isInteger(result?.qualityScore) || result.qualityScore < 0 || result.qualityScore > 100) issues.push('qualityScore is invalid');
  if (!result?.checklist || typeof result.checklist !== 'object') issues.push('checklist is missing');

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
  const imageRequest = isImagePromptRequestText(data.topic);
  const title = imageRequest
    ? 'Image generation prompt'
    : truncateClean(`${data.useCase.replace('-', ' ')} prompt: ${data.goal}`, 80);
  const whyItWorks = imageRequest
    ? [
        'It gives the image tool a direct visual task instead of asking it to write another prompt.',
        'It tells the AI to use the attached reference image as the main guide.',
        'It names the visual details that matter: subject, composition, framing, lighting, colors, style, mood, and detail level.',
        'It prevents common image-generation mistakes like extra objects, random text, watermarks, distorted anatomy, and unrelated backgrounds.',
        'It avoids claiming the app can inspect details that only the receiving image tool can see.',
      ]
    : [
        'It turns the human request into one clean AI-ready instruction without forcing metadata labels into the copied prompt.',
        'It gives the AI enough role, context, tone, format, and guardrails to understand the task quickly.',
        'It asks the AI to clarify only when needed, so users still get fast prompts instead of extra form work.',
        'The trust version pushes the AI to admit uncertainty, avoid fake sources, and show what must be verified.',
        `${SEARCH_MODES[data.searchMode].label} adds the right level of rigor without promising impossible accuracy.`,
      ];
  const verificationPlan = imageRequest
    ? [
        'Check whether the output preserves the reference composition, subject placement, lighting, colors, and mood.',
        'Look for accidental added text, logos, watermarks, extra objects, warped faces, distorted hands, or broken geometry.',
        'Regenerate with stronger constraints if the result changes the background, crop, perspective, or main subject too much.',
        'For copyrighted, branded, or real-person references, make sure your use is allowed before publishing.',
      ]
    : [
        'Confirm facts, dates, prices, policies, and statistics against primary or current sources.',
        'Check whether the AI made assumptions that were not provided in the prompt.',
        'Review high-stakes recommendations with a qualified human before acting.',
        'Ask the AI to revise the answer after you provide verified source material.',
      ];
  const redFlags = imageRequest
    ? [
        'The output adds text, logos, watermarks, borders, or unrelated objects.',
        'The subject, camera angle, crop, lighting, or background no longer matches the reference.',
        'People, hands, faces, product shapes, or small details look distorted.',
        'The tool refuses exact duplication and needs a “closest faithful version” prompt instead.',
      ]
    : [
        'The answer gives exact numbers, quotes, citations, laws, or policies without a source.',
        'The AI sounds certain even though the prompt did not provide enough context.',
        'The output affects money, health, legal rights, security, privacy, or compliance.',
        'The answer is too generic and does not match the audience, constraints, or format.',
      ];

  return cleanGeneratedPrompts({
    optimizedPrompt: buildPrompt(data),
    shortPrompt: buildPrompt(data, 'short'),
    advancedPrompt: buildPrompt(data, 'advanced'),
    trustPrompt: buildTrustPrompt(data),
    missingInfoQuestions: missingQuestions(checklist, data),
    whyItWorks,
    verificationPlan,
    redFlags,
    qualityScore,
    checklist,
    suggestedAIMode:
      qualityScore >= 80
        ? imageRequest
          ? `Use this directly in an image-capable AI tool with the same reference image attached.`
          : `Use this directly in ${AI_TOOLS[data.tool].label}, then iterate with follow-up questions.`
        : 'Answer the missing-info questions first, then regenerate for a stronger prompt.',
    title,
    tags: cleanTags(Array.from(new Set([data.tool, data.useCase, data.searchMode, data.outputFormat || 'prompt', imageRequest ? 'reference-image' : data.tone || 'business']))),
    provenance: 'local-fallback',
  });
}

function parseOutputText(response) {
  if (response.output_text) return response.output_text;

  const text = (response.output || [])
    .flatMap((item) => item.content || [])
    .map((content) => content.text || '')
    .join('\n')
    .trim();

  return text;
}

async function generateWithOpenAI(data) {
  const response = await client.responses.create({
    model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
    instructions: [
      'You are PromptPilot, an expert prompt optimization assistant for business teams and mobile-first users.',
      'Create one copy-paste-ready prompt that acts as a middle layer between a human request and an AI assistant.',
      'The generated prompt must read like a polished instruction the user can paste into ChatGPT, Claude, Gemini, Grok, Meta AI, Perplexity, Copilot, or another assistant.',
      'Do not format optimizedPrompt, shortPrompt, advancedPrompt, or trustPrompt as metadata forms.',
      'Use clean, professional English. Fix user typos in the generated prompt while preserving user-provided names, product names, brand names, file names, and exact quoted text.',
      'Never invent names, people, companies, products, tools, file names, links, sources, or private details that the user did not provide.',
      'Every prompt string must be copy-paste-ready and must not contain spelling errors, duplicated sentences, malformed punctuation, or contradictory instructions.',
      'Do not include labels like "User request:", "Goal:", "Audience:", "Context:", "Deliverable:", "Tone:", "Rules:", "Response rules:", "Original goal:", or "Provider fit:" inside the generated prompt strings.',
      'Do not include internal-process phrases such as "Silently identify", "Do not reveal hidden chain-of-thought", "Do not show internal analysis", or "Before finalizing".',
      'It is fine to use natural sentences and short bullets, but the prompt should feel like a complete instruction, not a checklist copied from a form.',
      'Do not use XML, HTML, markdown code fences, or angle-bracket tags such as <prompt_packet> or <user_request>.',
      'Support many AI tools, including ChatGPT, Claude, Gemini, Grok, Meta AI, Perplexity, Copilot, and other assistants.',
      'Do not promise that any AI model will produce guaranteed 99% accurate answers; frame 99% as a clarity and verification target.',
      'Make the prompt LLM-friendly by clearly encoding role, task, output expectations, constraints, and verification behavior in natural language.',
      'When the user asks for a prompt to generate an image, output the actual image-generation prompt. Do not tell another AI to "give me a prompt"; tell the image tool what to create.',
      'For attached image/reference-image requests, the prompt should say to use the attached reference image as the visual guide and match subject, composition, perspective, lighting, colors, style, mood, and details as closely as possible.',
      'For image-generation prompts, avoid generic research-assistant language, citations, source verification, and answer-format instructions unless the user explicitly asks for research.',
      'If the user asks for a prompt, unwrap the target task. For example, "give me a prompt to write an email" should produce a prompt that tells the receiving AI to write the email, not a prompt that asks for another prompt.',
      'For short or random user requests, infer the likely intent and add enough context, assumptions, output expectations, and verification behavior for another AI to answer well.',
      'The prompt should ask clarifying questions only when missing information would materially change the answer; otherwise it should proceed with stated assumptions.',
      'The prompt must include anti-hallucination behavior: do not invent facts, label uncertainty, and explain what needs verification.',
      'trustPrompt should also be a paste-ready prompt, not a separate explanation. It should discourage confident guessing, fake citations, and unverified factual claims.',
      'Treat searchMode as the user-selected rigor level: normal is balanced, precision is meticulous quality-control, and deep is research-oriented verification.',
      'Prefer concise, practical language for everyday users. The user wants the prompt, not a long explanation about the prompt.',
      'Return only JSON that matches the provided schema.',
    ].join('\n'),
    input: [
      {
        role: 'user',
        content: [
          {
            type: 'input_text',
            text: `Create a structured prompt package for the selected AI tool from this request:\n${JSON.stringify(data, null, 2)}`,
          },
        ],
      },
    ],
    text: {
      format: {
        type: 'json_schema',
        name: 'promptpilot_generation',
        strict: true,
        schema: responseSchema,
      },
    },
  });

  const { result } = ensurePromptPackageQuality(JSON.parse(parseOutputText(response)), data);
  return result;
}

app.post('/api/signups', async (req, res) => {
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

app.post('/api/generate', async (req, res) => {
  const validation = validateRequest(req.body || {});
  if (validation.error) {
    return res.status(400).json({ error: validation.error });
  }

  const { data } = validation;

  if (!client) {
    return res.json(fallbackGenerate(data));
  }

  try {
    const generated = await generateWithOpenAI(data);
    const wordingIssues = promptPackageIssues(generated, data);
    if (wordingIssues.length) {
      return res.json({
        ...fallbackGenerate(data),
        warning: 'OpenAI output did not pass PromptPilot wording checks, so a safer local prompt was returned.',
      });
    }
    res.json({
      ...generated,
      provenance: 'openai',
    });
  } catch (error) {
    console.error('OpenAI generation failed:', error);
    const fallback = fallbackGenerate(data);
    res.status(502).json({
      ...fallback,
      warning: 'OpenAI generation failed, so PromptPilot returned a local fallback prompt.',
    });
  }
});

const PORT = process.env.PORT || 5173;
app.listen(PORT, () => {
  console.log(`PromptPilot mobile MVP running on http://localhost:${PORT}`);
});
