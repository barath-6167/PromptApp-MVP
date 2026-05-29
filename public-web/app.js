const e = React.createElement;

const aiTools = [
  ['any-ai', 'Any AI'],
  ['chatgpt', 'ChatGPT'],
  ['claude', 'Claude'],
  ['gemini', 'Gemini'],
  ['grok', 'Grok'],
  ['meta-ai', 'Meta AI'],
  ['perplexity', 'Perplexity'],
  ['copilot', 'Copilot'],
];

const aiToolUrls = {
  chatgpt: 'https://chatgpt.com/',
  claude: 'https://claude.ai/new',
  gemini: 'https://gemini.google.com/app',
  grok: 'https://grok.com/',
  perplexity: 'https://www.perplexity.ai/',
  copilot: 'https://copilot.microsoft.com/',
  'meta-ai': 'https://www.meta.ai/',
};

const aiToolPrefill = {
  perplexity: text => `https://www.perplexity.ai/?q=${encodeURIComponent(text.slice(0, 1800))}`,
};

const searchModes = [
  ['normal', 'Normal', 'Minimal friction for everyday requests.'],
  ['precision', 'Precision', 'Adds structure, assumptions, and quality checks.'],
  ['deep', 'Deep', 'Adds verification, uncertainty, and source discipline.'],
];

const examplesByCategory = {
  student: [
    'I am a student. Teach me supply and demand with examples I can remember for my exam.',
    'Summarize the main causes of World War I so I can write a clear, focused essay.',
    'I have a math exam on quadratic equations. Give me a step-by-step solving method with examples.',
  ],
  creator: [
    'I am a content creator. Turn my morning routine idea into a YouTube Shorts script with a hook.',
    'Write a TikTok script about budgeting for beginners — 45 seconds, conversational, with a CTA.',
    'Create an Instagram caption for a photo of my workspace — motivating but authentic.',
  ],
  business: [
    'I run a small business. Create a customer win-back message that sounds human, not templated.',
    'I need to verify a vendor claim. Make a checklist that separates facts from assumptions.',
    'Draft a polite but firm reply to a client asking for a discount we cannot offer.',
  ],
  dev: [
    'Explain the difference between async/await and Promises in JavaScript with real examples.',
    'Write a Python function that reads a CSV file and filters rows where a column exceeds a threshold.',
    'Review my REST API design for user authentication and suggest security improvements.',
  ],
};

const promptTemplates = [
  {
    title: 'Creator Launch Script',
    category: 'Content creator',
    score: 92,
    age: 'Ready now',
    badges: ['Hook', 'CTA', 'Fact-check'],
    details: ['Short video', 'Reader-ready', 'Verification reminders', 'Reusable structure'],
    text: 'I am a content creator. Turn my product idea into a 45-second video script with a hook, story, CTA, and fact-check reminders.',
  },
  {
    title: 'Customer Recovery Reply',
    category: 'Support team',
    score: 88,
    age: 'Popular',
    badges: ['Calm tone', 'No fake policy'],
    details: ['Email', 'De-escalation', 'Missing info questions', 'Brand-safe'],
    text: 'I run customer support. Draft a calm reply to an upset customer about an unexpected invoice fee. Ask for missing details and avoid promising refunds.',
  },
  {
    title: 'Student Study Explainer',
    category: 'Student',
    score: 84,
    age: 'Beginner friendly',
    badges: ['Examples', 'Memory trick'],
    details: ['Simple language', 'Exam prep', 'Quiz me', 'Step-by-step'],
    text: 'I am a student. Explain photosynthesis simply with an example, a memory trick, and three practice questions.',
  },
  {
    title: 'Deep Research Checklist',
    category: 'Research',
    score: 90,
    age: 'Deep mode',
    badges: ['Sources', 'Claims', 'Risks'],
    details: ['Facts vs assumptions', 'Verification plan', 'Red flags', 'Decision support'],
    text: 'I need to evaluate a vendor claim. Build a checklist that separates facts, assumptions, risks, and claims I must verify before deciding.',
  },
];

const promptComparison = {
  humanAsk: 'Help me make a marketing plan.',
  humanAnswer: [
    'Here is a simple marketing plan:',
    '1. Identify your target audience.',
    '2. Post on social media.',
    '3. Run ads if you have budget.',
    '4. Track results and improve.',
    '',
    'Why this is weak: the answer is broadly true, but it does not know the business, timeline, launch goal, budget, channels, metrics, or what needs verification.',
  ].join('\n'),
  ppPrompt: [
    'Act as an expert marketing strategist.',
    'I need a practical 30-day launch marketing plan for a small business releasing a new product.',
    'Make it realistic for a small team and include audience, positioning, channels, content ideas, budget-light tactics, and success metrics.',
    'Use a weekly timeline and checklist. State assumptions, avoid fake statistics, flag anything that needs market research, and keep recommendations realistic.',
  ].join('\n'),
  ppAnswer: [
    '30-day launch plan',
    '',
    'Assumptions: small team, limited budget, one primary product, no paid research available.',
    '',
    'Week 1: Define buyer, pain point, offer, launch message, and proof points.',
    'Week 2: Build landing page, email list, launch posts, and 3 short product demos.',
    'Week 3: Warm up audience with problem-focused content, customer objections, and behind-the-scenes posts.',
    'Week 4: Launch with email, social posts, founder video, direct outreach, and daily FAQ responses.',
    '',
    'Metrics: email signups, landing-page conversion, replies, demo clicks, sales, and objections.',
    'Verify: audience size, competitor pricing, customer pain points, and any performance claims before publishing.',
    '',
    'Why this is better: it gives timeline, assumptions, deliverables, metrics, and verification tasks instead of generic advice.',
  ].join('\n'),
};

const demoFlow = [
  ['Human asks AI', 'bad', promptComparison.humanAsk],
  ['Typical answer', 'bad', promptComparison.humanAnswer],
  ['Prompt Pilot AI prompt', 'good', promptComparison.ppPrompt],
  ['Better AI answer', 'good', promptComparison.ppAnswer],
];

const landingComparisons = [
  {
    before: 'help me write a blog post',
    after:
      'Act as an expert content writer who creates engaging long-form articles.\nWrite a 600-word blog post on [topic] for a general audience.\nCover: (1) a compelling hook that states the main benefit, (2) 3 sections with clear subheadings, (3) a real-world example, (4) a clear CTA.\nTone: conversational but authoritative. No jargon. No invented statistics.',
  },
  {
    before: 'make a marketing plan for my business',
    after:
      'Act as an expert marketing strategist for small businesses.\nCreate a 30-day launch plan for [product/business]. Cover:\n(1) Target audience and core message, (2) Top 3 budget-light channels, (3) Week-by-week schedule, (4) 3 metrics to measure success.\nState all assumptions. Flag anything that needs market research before acting.',
  },
  {
    before: 'explain machine learning to me',
    after:
      'Act as an expert computer science teacher who makes complex topics approachable.\nExplain machine learning to a complete beginner:\n(1) One plain-English definition, (2) A real-world analogy they already know, (3) Three everyday examples, (4) What it does better than traditional code.\nEnd with one test question I can use to check my own understanding.',
  },
];

const sessionKey = 'promptpilot.web.session';
const settingsStorageKey = 'promptpilot.web.settings';
const chatHistoryStorageKey = 'promptpilot.web.chatHistory';
const streakKey = 'promptpilot.streak';

function scoreRoughPrompt(text) {
  if (!text || text.trim().split(/\s+/).length < 2) return { score: 0, tier: 'empty', tip: null };
  const t = text.toLowerCase();
  const words = text.trim().split(/\s+/).length;
  let score = 0;
  const missing = [];

  if (words >= 25) score += 20;
  else if (words >= 15) score += 14;
  else if (words >= 8) score += 8;
  else {
    score += 3;
    missing.push('Add more detail — describe what you need specifically');
  }

  if (
    /\b(i am a|i'm a|act as|as a|you are|i work|i'm an|i am an|my role|as your|for my)\b/i.test(t)
  )
    score += 20;
  else missing.push('Add your context: "I am a student / developer / creator…"');

  if (
    /\b(list|bullet|table|step.by.step|numbered|email|script|summary|checklist|plan|report|essay|outline|paragraph|format)\b/i.test(
      t
    )
  )
    score += 20;
  else missing.push('Specify the output: list, email, step-by-step, table…');

  if (
    /\b(because|for|to help|i need|i want|so that|goal|purpose|in order to|i'm trying|help me|audience)\b/i.test(
      t
    )
  )
    score += 20;
  else missing.push('Add your goal: "I need this to…" or "This is for…"');

  if (
    /\b(avoid|don't|do not|without|must|should|keep it|under|no more than|only|focus on|exclude|limit|max|tone)\b/i.test(
      t
    )
  )
    score += 20;
  else missing.push('Add a constraint: what to avoid, tone, length, or requirements');

  const tier = score >= 75 ? 'strong' : score >= 45 ? 'good' : score >= 20 ? 'weak' : 'start';
  return { score, tier, tip: missing[0] || null };
}

function analyzePromptPatterns(chatHistory) {
  if (chatHistory.length < 3) return null;
  const topChats = chatHistory
    .filter(c => {
      const score = c.turns[c.turns.length - 1]?.result?.qualityScore || 0;
      return score >= 50 || c.rating === 'good';
    })
    .slice(0, 20);
  if (topChats.length < 2) return null;
  const scores = topChats
    .map(c => c.turns[c.turns.length - 1]?.result?.qualityScore || 0)
    .filter(s => s > 0);
  const avgQuality = scores.length
    ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
    : 0;
  const toolCounts = {};
  topChats.forEach(c => {
    const tool = c.turns[0]?.tool || 'any-ai';
    toolCounts[tool] = (toolCounts[tool] || 0) + 1;
  });
  const topToolEntry = Object.entries(toolCounts).sort((a, b) => b[1] - a[1])[0];
  const topToolLabel = topToolEntry
    ? (aiTools.find(([v]) => v === topToolEntry[0]) || ['', 'Any AI'])[1]
    : null;
  const allTopics = topChats.map(c => c.turns[0]?.request || '').join(' ');
  const hasRoles = /\b(i am a|i'm a|act as|as a)\b/i.test(allTopics);
  const avgWords = Math.round(
    topChats.reduce((sum, c) => {
      return sum + (c.turns[0]?.request || '').trim().split(/\s+/).filter(Boolean).length;
    }, 0) / topChats.length
  );
  const half = Math.floor(chatHistory.length / 2);
  const older = chatHistory.slice(half);
  const newer = chatHistory.slice(0, half);
  const olderAvg = older.length
    ? Math.round(
        older.reduce((s, c) => s + (c.turns[c.turns.length - 1]?.result?.qualityScore || 0), 0) /
          older.length
      )
    : 0;
  const newerAvg = newer.length
    ? Math.round(
        newer.reduce((s, c) => s + (c.turns[c.turns.length - 1]?.result?.qualityScore || 0), 0) /
          newer.length
      )
    : 0;
  const improving = newerAvg > olderAvg + 5;
  return { avgQuality, topToolLabel, hasRoles, avgWords, improving, count: topChats.length };
}

function loadStreak() {
  try {
    return JSON.parse(localStorage.getItem(streakKey) || '{"count":0,"lastDate":""}');
  } catch {
    return { count: 0, lastDate: '' };
  }
}

function bumpStreak() {
  const today = new Date().toISOString().slice(0, 10);
  const s = loadStreak();
  if (s.lastDate === today) return s;
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const count = s.lastDate === yesterday ? s.count + 1 : 1;
  const updated = { count, lastDate: today };
  try {
    localStorage.setItem(streakKey, JSON.stringify(updated));
  } catch {
    /* unavailable in private mode */
  }
  return updated;
}

/** @param {Array} dailyScores @param {number} [nDays] @returns {Array} */
function buildChartDays(dailyScores, nDays) {
  const n = nDays || 14;
  const days = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    const found = dailyScores.find(function (s) {
      return s.date === d;
    });
    days.push(
      found
        ? { date: d, avg: found.avg, count: found.count, empty: false }
        : { date: d, avg: 0, count: 0, empty: true }
    );
  }
  return days;
}

/** @param {string} isoDate @returns {string} */
function formatChartDate(isoDate) {
  const d = new Date(isoDate + 'T12:00:00Z');
  return ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][d.getUTCDay()];
}

const defaultForm = {
  tool: 'any-ai',
  searchMode: 'normal',
  topic: '',
  avoid:
    'Avoid fake citations, unsupported claims, unnecessary jargon, overly long responses, and generic filler.',
};

const defaultGuardrail =
  'Avoid fake citations, unsupported claims, unnecessary jargon, overly long responses, and generic filler.';

function formatFileSize(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function canReadFileText(file) {
  return file.type.startsWith('text/') || /\.(txt|md|csv|json|html|xml)$/i.test(file.name);
}

function fileMetadata(file) {
  return {
    id: `${file.name}-${file.size}-${file.lastModified}`,
    name: file.name,
    type: file.type || 'file',
    size: formatFileSize(file.size),
    text: '',
    binary: false,
  };
}

function readAttachment(file) {
  return new Promise(resolve => {
    const attachment = fileMetadata(file);

    if (!canReadFileText(file)) {
      resolve({ ...attachment, binary: true });
      return;
    }

    const reader = new FileReader();
    reader.onload = () =>
      resolve({ ...attachment, text: String(reader.result || '').slice(0, 1800) });
    reader.onerror = () => resolve(attachment);
    reader.readAsText(file);
  });
}

function attachmentContext(attachments) {
  if (!attachments.length) return '';
  const textFiles = attachments.filter(f => !f.binary && f.text);
  const binaryFiles = attachments.filter(f => f.binary);
  const parts = [];
  if (textFiles.length) {
    const snippets = textFiles.map(f => `--- ${f.name} ---\n${f.text}`).join('\n\n');
    parts.push(`Attached file content:\n\n${snippets}`);
  }
  if (binaryFiles.length) {
    parts.push(
      `Binary files attached (name only, content not readable): ${binaryFiles.map(f => f.name).join(', ')}`
    );
  }
  return parts.join('\n\n');
}

function nameFromEmail(email) {
  return email.split('@')[0].split(/[._-]/)[0] || 'Pilot';
}

function initialFromName(name) {
  return (
    String(name || 'P')
      .trim()
      .charAt(0)
      .toUpperCase() || 'P'
  );
}

const settingsTabs = [
  ['general', 'General'],
  ['notifications', 'Notifications'],
  ['personalization', 'Personalization'],
  ['apps', 'Apps'],
  ['data', 'Data controls'],
  ['security', 'Security'],
  ['account', 'Account'],
];

const settingOptions = {
  appearance: [
    ['auto', 'Auto'],
    ['light', 'Light'],
    ['dark', 'Dark'],
    ['glass', 'Glass'],
  ],
  contrast: [
    ['standard', 'Standard'],
    ['high', 'High'],
    ['soft', 'Soft'],
  ],
  accent: [
    ['ink', 'Ink'],
    ['ember', 'Ember'],
    ['violet', 'Violet'],
    ['rose', 'Rose'],
  ],
  language: [
    ['auto', 'Auto-detect'],
    ['en', 'English'],
    ['es', 'Spanish'],
    ['hi', 'Hindi'],
    ['fr', 'French'],
    ['te', 'Telugu'],
  ],
  productTips: [
    ['off', 'Off'],
    ['weekly', 'Weekly'],
    ['monthly', 'Monthly'],
  ],
  writingMemory: [
    ['off', 'Off'],
    ['local', 'Local'],
    ['balanced', 'Balanced'],
    ['detailed', 'Detailed'],
  ],
  audienceDetection: [
    ['auto', 'Auto'],
    ['student', 'Student'],
    ['creator', 'Creator'],
    ['founder', 'Founder'],
    ['business', 'Business'],
    ['developer', 'Developer'],
  ],
  startupView: [
    ['builder', 'Builder'],
    ['history', 'History'],
    ['templates', 'Prompt Kits'],
  ],
  defaultTool: aiTools,
  dataRetention: [
    ['device', 'This device'],
    ['signout', 'Until sign out'],
  ],
  safetyLevel: [
    ['standard', 'Standard'],
    ['strict', 'Strict'],
  ],
};

const languageCodes = {
  auto: 'en-US',
  en: 'en-US',
  es: 'es-ES',
  hi: 'hi-IN',
  fr: 'fr-FR',
  te: 'te-IN',
};

const defaultAppSettings = {
  appearance: 'auto',
  contrast: 'standard',
  accent: 'ink',
  language: 'auto',
  dictation: true,
  spokenLanguage: 'auto',
  promptAlerts: true,
  productTips: 'weekly',
  rememberTool: true,
  writingMemory: 'local',
  audienceDetection: 'auto',
  startupView: 'builder',
  defaultTool: 'any-ai',
  chatHistory: true,
  fileTextExtraction: true,
  dataRetention: 'device',
  sensitiveDataGuard: true,
  safetyLevel: 'standard',
  emailUpdates: false,
};

function loadAppSettings(storageKey) {
  try {
    return { ...defaultAppSettings, ...JSON.parse(localStorage.getItem(storageKey) || '{}') };
  } catch {
    return { ...defaultAppSettings };
  }
}

function settingLabel(key, value) {
  return (settingOptions[key] || []).find(([optionValue]) => optionValue === value)?.[1] || value;
}

function settingsPromptContext(settings) {
  const lines = [];
  if (settings.language !== 'auto')
    lines.push(`Preferred response language: ${settingLabel('language', settings.language)}.`);
  if (settings.audienceDetection !== 'auto')
    lines.push(
      `Assume the likely audience is: ${settingLabel('audienceDetection', settings.audienceDetection)}.`
    );
  if (settings.writingMemory === 'balanced')
    lines.push('Prefer a balanced writing style: concise, helpful, and not too casual.');
  if (settings.writingMemory === 'detailed')
    lines.push('Prefer a detailed writing style with clear structure and useful examples.');
  if (settings.sensitiveDataGuard)
    lines.push(
      'Avoid exposing private, sensitive, or unnecessary personal data in the final AI response.'
    );
  if (settings.safetyLevel === 'strict')
    lines.push(
      'Use strict safety and verification rules for risky, factual, legal, medical, financial, security, or technical claims.'
    );
  return lines.join('\n');
}

function SettingRow(row, settings, updateSetting) {
  const currentValue = row.value !== undefined ? row.value : settings[row.key];
  const commit = row.onChange || (value => updateSetting(row.key, value));
  const label = e(
    'span',
    { className: 'settings-label' },
    e('strong', null, row.label),
    row.note ? e('small', null, row.note) : null
  );

  let control = null;
  if (row.type === 'segmented') {
    control = e(
      'div',
      { className: 'settings-segmented' },
      row.options.map(([value, optionLabel]) =>
        e(
          'button',
          {
            key: value,
            type: 'button',
            className: currentValue === value ? 'active' : '',
            onClick: () => commit(value),
          },
          optionLabel
        )
      )
    );
  } else if (row.type === 'swatch') {
    control = e(
      'div',
      { className: 'settings-swatches' },
      row.options.map(([value, optionLabel]) =>
        e('button', {
          key: value,
          type: 'button',
          className: `settings-swatch ${currentValue === value ? 'active' : ''}`,
          'data-accent': value,
          onClick: () => commit(value),
          title: optionLabel,
          'aria-label': optionLabel,
        })
      )
    );
  } else if (row.type === 'toggle') {
    control = e(
      'button',
      {
        type: 'button',
        className: `settings-toggle ${currentValue ? 'on' : ''}`,
        'aria-pressed': Boolean(currentValue),
        onClick: () => commit(!currentValue),
      },
      e('span', null),
      e('b', null, currentValue ? 'On' : 'Off')
    );
  } else if (row.type === 'text') {
    control = e('input', {
      className: 'settings-input',
      value: currentValue || '',
      onChange: event => commit(event.target.value),
      maxLength: row.maxLength || 80,
    });
  } else if (row.type === 'action') {
    control = e(
      'button',
      {
        type: 'button',
        className: row.danger ? 'settings-action danger' : 'settings-action',
        onClick: row.onClick,
      },
      row.value
    );
  } else if (row.type === 'readonly') {
    control = e('b', { className: 'settings-value' }, currentValue);
  } else {
    control = e(
      'select',
      {
        className: 'settings-select',
        value: currentValue,
        onChange: event => commit(event.target.value),
      },
      row.options.map(([value, optionLabel]) => e('option', { key: value, value }, optionLabel))
    );
  }

  return e(
    'div',
    { key: row.key || row.label, className: `settings-row ${row.type || 'select'}` },
    label,
    control
  );
}

function settingRows(activeTab, settings, session, handlers) {
  const rowsByTab = {
    general: [
      {
        key: 'appearance',
        label: 'Appearance',
        note: 'Auto, Light, Dark, or Glass mode.',
        type: 'segmented',
        options: settingOptions.appearance,
      },
      {
        key: 'contrast',
        label: 'Contrast',
        note: 'Tune readability across the app.',
        type: 'segmented',
        options: settingOptions.contrast,
      },
      {
        key: 'accent',
        label: 'Accent color',
        note: 'Changes buttons, highlights, and active controls.',
        type: 'swatch',
        options: settingOptions.accent,
      },
      {
        key: 'language',
        label: 'Language',
        note: 'Also guides generated prompts.',
        type: 'select',
        options: settingOptions.language,
      },
      {
        key: 'dictation',
        label: 'Enable Dictation',
        note: 'Controls the microphone button in the request box.',
        type: 'toggle',
      },
      {
        key: 'spokenLanguage',
        label: 'Spoken language',
        note: 'Used by voice input when supported.',
        type: 'select',
        options: settingOptions.language,
      },
    ],
    notifications: [
      {
        key: 'promptAlerts',
        label: 'Prompt generation alerts',
        note: 'Keep lightweight success and error notices on.',
        type: 'toggle',
      },
      {
        key: 'productTips',
        label: 'Product tips',
        note: 'Choose how often Prompt Pilot AI should teach better prompting.',
        type: 'select',
        options: settingOptions.productTips,
      },
    ],
    personalization: [
      {
        key: 'rememberTool',
        label: 'Remember my AI tool',
        note: 'Keeps your last-used AI assistant as the default next time.',
        type: 'toggle',
      },
      {
        key: 'writingMemory',
        label: 'Writing style memory',
        note: 'Guides Prompt Pilot AI in the background.',
        type: 'select',
        options: settingOptions.writingMemory,
      },
      {
        key: 'audienceDetection',
        label: 'Default audience detection',
        note: 'Optional hint when your request is very short.',
        type: 'select',
        options: settingOptions.audienceDetection,
      },
    ],
    apps: [
      {
        key: 'startupView',
        label: 'Startup view',
        note: 'Jump to this section when selected.',
        type: 'select',
        options: settingOptions.startupView,
      },
      {
        key: 'iosApp',
        label: 'iOS app',
        note: 'Native app for iPhone and iPad.',
        type: 'readonly',
        value: 'Coming soon',
      },
      {
        key: 'androidApp',
        label: 'Android app',
        note: 'Native app for Android devices.',
        type: 'readonly',
        value: 'Coming soon',
      },
      {
        key: 'browserApp',
        label: 'Web app',
        note: 'Full desktop studio available now.',
        type: 'readonly',
        value: 'Available at /web',
      },
    ],
    data: [
      {
        key: 'chatHistory',
        label: 'Chat history',
        note: 'Save generated prompts on this device.',
        type: 'toggle',
      },
      {
        key: 'fileTextExtraction',
        label: 'File text extraction',
        note: 'Read text files locally before sending context.',
        type: 'toggle',
      },
      {
        key: 'dataRetention',
        label: 'Data retention',
        note: 'Choose when local chat data should be cleared.',
        type: 'select',
        options: settingOptions.dataRetention,
      },
      {
        key: 'clearLocalData',
        label: 'Clear local data',
        note: 'Deletes local chats and temporary attachments.',
        type: 'action',
        value: 'Clear',
        danger: true,
        onClick: handlers.clearLocalData,
      },
    ],
    security: [
      {
        key: 'sensitiveDataGuard',
        label: 'Sensitive-data guard',
        note: 'Adds privacy guardrails to generated prompts.',
        type: 'toggle',
      },
      {
        key: 'safetyLevel',
        label: 'Safety level',
        note: 'Strict adds stronger verification language.',
        type: 'select',
        options: settingOptions.safetyLevel,
      },
    ],
    account: [
      {
        key: 'displayName',
        label: 'Display name',
        note: 'Shown in your profile menu.',
        type: 'text',
        value: session?.name || '',
        onChange: handlers.updateProfileName,
        maxLength: 48,
      },
      { key: 'email', label: 'Email', type: 'readonly', value: session?.email || 'Local account' },
      {
        key: 'emailUpdates',
        label: 'Email updates',
        note: 'Prompt tips, feature news, and launch updates.',
        type: 'toggle',
      },
      {
        key: 'signOut',
        label: 'Sign out',
        note: 'Return to the sign-in screen.',
        type: 'action',
        value: 'Sign out',
        onClick: handlers.signOut,
      },
      {
        key: 'deleteAccount',
        label: 'Delete account',
        note: 'Permanently deletes your account and all data. This cannot be undone.',
        type: 'action',
        value: 'Delete account',
        danger: true,
        onClick: handlers.deleteAccount,
      },
      {
        key: 'aiDisclosure',
        label: 'AI provider',
        note: 'Prompt improvements are powered by OpenAI GPT-4o-mini.',
        type: 'readonly',
        value: 'OpenAI GPT-4o-mini',
      },
    ],
  };
  return rowsByTab[activeTab] || rowsByTab.general;
}

function SettingsPage(
  activeSettingsTab,
  setActiveSettingsTab,
  settings,
  updateSetting,
  handlers,
  onBack
) {
  return e(
    'section',
    { className: 'app-page settings-page' },
    e(
      'div',
      { className: 'app-page-top' },
      e(
        'button',
        { type: 'button', className: 'page-close', onClick: onBack, 'aria-label': 'Back' },
        '×'
      ),
      e(
        'div',
        null,
        e('h1', null, 'Settings'),
        e('p', null, 'Control your Prompt Pilot AI app experience.')
      )
    ),
    e(
      'div',
      { className: 'settings-layout' },
      e(
        'nav',
        { className: 'settings-nav' },
        settingsTabs.map(([id, label]) =>
          e(
            'button',
            {
              key: id,
              type: 'button',
              className: activeSettingsTab === id ? 'active' : '',
              onClick: () => setActiveSettingsTab(id),
            },
            label
          )
        )
      ),
      e(
        'div',
        { className: 'settings-panel' },
        settingRows(activeSettingsTab, settings, handlers.session, handlers).map(row =>
          SettingRow(row, settings, updateSetting)
        )
      )
    )
  );
}

function HelpPage({ onBack }) {
  const [bugReportOpen, setBugReportOpen] = React.useState(false);
  const [bugText, setBugText] = React.useState('');
  const [bugStatus, setBugStatus] = React.useState('');
  const [shortcutsOpen, setShortcutsOpen] = React.useState(false);

  async function submitBugReport() {
    const text = bugText.trim();
    if (!text) return;
    try {
      await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          feedback: text,
          source: 'web',
          createdAt: new Date().toISOString(),
        }),
      });
      setBugStatus('Thanks! Your report was sent.');
      setBugText('');
      setTimeout(() => {
        setBugReportOpen(false);
        setBugStatus('');
      }, 2000);
    } catch {
      setBugStatus('Could not send report. Try again.');
    }
  }

  function handleHelpRow(title) {
    if (title === 'Help center') {
      window.open('/docs.html', '_blank', 'noreferrer');
      return;
    }
    if (title === 'Release notes') {
      window.open('/docs.html#changelog', '_blank', 'noreferrer');
      return;
    }
    if (title === 'Download apps') {
      setBugStatus(
        'iOS and Android apps are coming soon. Prompt Pilot AI is available now on web at /web.'
      );
      return;
    }
    if (title === 'Keyboard shortcuts') {
      setShortcutsOpen(true);
      return;
    }
    if (title === 'Terms of Service') {
      window.open('/terms.html', '_blank', 'noreferrer');
      return;
    }
    if (title === 'Privacy Policy') {
      window.open('/privacy.html', '_blank', 'noreferrer');
      return;
    }
    if (title === 'Report a bug') {
      setBugReportOpen(true);
      return;
    }
    if (title === 'Chat support') {
      setBugStatus(
        'Live chat support is coming soon. In the meantime, use "Report a bug" to reach the team.'
      );
      return;
    }
  }

  const helpItems = [
    ['Help center', 'Browse setup guides and Prompt Pilot AI basics.'],
    ['Chat support', 'Talk to the team — coming soon.'],
    ['Release notes', 'See new prompt, web, and mobile changes.'],
    ['Download apps', 'iOS and Android apps — coming soon.'],
    ['Keyboard shortcuts', 'View faster ways to use the composer.'],
    ['Terms of Service', 'Read account and acceptable-use terms.'],
    ['Privacy Policy', 'Understand saved chats, files, and email preferences.'],
    ['Report a bug', 'Send app issues to the Prompt Pilot AI team.'],
  ];

  return e(
    'section',
    { className: 'app-page help-page' },
    e(
      'div',
      { className: 'app-page-top' },
      e(
        'button',
        { type: 'button', className: 'page-close', onClick: onBack, 'aria-label': 'Back' },
        '×'
      ),
      e(
        'div',
        null,
        e('h1', null, 'Help'),
        e('p', null, 'Support, docs, policies, and app resources.')
      )
    ),
    e(
      'div',
      { className: 'help-list' },
      helpItems.map(([title, detail]) =>
        e(
          'button',
          {
            key: title,
            type: 'button',
            className: 'help-row',
            onClick: () => handleHelpRow(title),
          },
          e('span', null, title),
          e('small', null, detail)
        )
      )
    ),
    bugStatus && !bugReportOpen ? e('p', { className: 'notice' }, bugStatus) : null,
    bugReportOpen
      ? e(
          'div',
          { className: 'bug-report-form' },
          e('h3', null, 'Report a bug'),
          e('textarea', {
            value: bugText,
            onChange: ev => setBugText(ev.target.value),
            placeholder: 'Describe the bug or issue you encountered…',
            rows: 4,
          }),
          bugStatus ? e('p', { className: 'notice' }, bugStatus) : null,
          e(
            'div',
            { className: 'card-actions' },
            e(
              'button',
              { type: 'button', className: 'apply-button', onClick: submitBugReport },
              'Send report'
            ),
            e(
              'button',
              {
                type: 'button',
                className: 'ask-button',
                onClick: () => {
                  setBugReportOpen(false);
                  setBugStatus('');
                },
              },
              'Cancel'
            )
          )
        )
      : null,
    shortcutsOpen
      ? e(
          'div',
          { className: 'shortcuts-modal' },
          e('h3', null, 'Keyboard shortcuts'),
          e(
            'ul',
            { className: 'list' },
            e('li', null, 'Esc — close panels and menus'),
            e('li', null, '⌘ + Enter — generate prompt'),
            e('li', null, '⌘ + K — copy current prompt')
          ),
          e(
            'button',
            { type: 'button', className: 'ask-button', onClick: () => setShortcutsOpen(false) },
            'Close'
          )
        )
      : null
  );
}

function Icon(name) {
  const lineIcon = {
    viewBox: '0 0 24 24',
    width: '20',
    height: '20',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
    focusable: 'false',
  };

  if (name === 'docs') {
    return e(
      'svg',
      lineIcon,
      e('path', { d: 'M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z' }),
      e('path', { d: 'M14 2v5h5' }),
      e('path', { d: 'M9 13h6' }),
      e('path', { d: 'M9 17h6' }),
      e('path', { d: 'M9 9h1' })
    );
  }

  if (name === 'share') {
    return e(
      'svg',
      lineIcon,
      e('circle', { cx: 18, cy: 5, r: 3 }),
      e('circle', { cx: 6, cy: 12, r: 3 }),
      e('circle', { cx: 18, cy: 19, r: 3 }),
      e('line', { x1: 8.59, y1: 13.51, x2: 15.42, y2: 17.49 }),
      e('line', { x1: 15.41, y1: 6.51, x2: 8.59, y2: 10.49 })
    );
  }

  if (name === 'search') {
    return e(
      'svg',
      { ...lineIcon, width: '26', height: '26' },
      e('circle', { cx: 11, cy: 11, r: 7 }),
      e('path', { d: 'm20 20-3.8-3.8' })
    );
  }

  return null;
}

function DemoVisual() {
  return e(
    'div',
    { className: 'signin-demo', 'aria-hidden': 'true' },
    e('div', { className: 'cinema-grid' }),
    e('div', { className: 'cinema-beam beam-a' }),
    e('div', { className: 'cinema-beam beam-b' }),
    e(
      'div',
      { className: 'demo-track' },
      demoFlow.map(([label, tone, text], index) =>
        e(
          'article',
          { key: label, className: `demo-card ${tone}`, style: { '--delay': `${index * 0.7}s` } },
          e('span', null, label),
          e('p', null, text)
        )
      )
    )
  );
}

function TemplateCard(template, applyTemplate) {
  return e(
    'article',
    { key: template.title, className: 'prompt-template-card' },
    e(
      'div',
      { className: 'prompt-card-main' },
      e('div', { className: 'template-rail' }, e('span', { className: 'template-spark' }, 'PP')),
      e(
        'div',
        { className: 'prompt-card-content' },
        e(
          'div',
          { className: 'prompt-badges' },
          e('span', null, template.age),
          ...template.badges.map(badge => e('span', { key: badge }, badge))
        ),
        e('h2', null, template.title),
        e('p', { className: 'prompt-meta' }, `${template.category} / AI-ready prompt template`),
        e(
          'div',
          { className: 'detail-grid' },
          template.details.map(detail => e('span', { key: detail }, detail))
        ),
        e('p', { className: 'template-preview' }, template.text),
        e(
          'div',
          { className: 'card-actions' },
          e(
            'button',
            { type: 'button', className: 'apply-button', onClick: () => applyTemplate(template) },
            'Use this template'
          )
        )
      ),
      e(
        'div',
        { className: 'readiness-tube' },
        e(
          'div',
          { className: 'readiness-vessel' },
          e('div', {
            className: 'readiness-liquid',
            style: { '--fill-pct': `${template.score}%` },
          }),
          e('span', { className: 'readiness-bubble' })
        ),
        e('span', { className: 'readiness-pct' }, `${template.score}%`)
      )
    )
  );
}

function StarCascade() {
  return e(
    'div',
    { className: 'star-cascade', 'aria-hidden': 'true' },
    e('div', { className: 'star-zone sz-1' }),
    e('div', { className: 'star-zone sz-3' }),
    e('div', { className: 'star-zone sz-5' })
  );
}

function ComparisonWidget() {
  const [idx, setIdx] = React.useState(0);
  React.useEffect(() => {
    const t = setInterval(() => setIdx(i => (i + 1) % landingComparisons.length), 4200);
    return () => clearInterval(t);
  }, []);
  const { before, after } = landingComparisons[idx];
  return e(
    'div',
    { className: 'comparison-widget' },
    e(
      'div',
      { className: 'comparison-header' },
      e('span', { className: 'comparison-label label-before' }, 'You type'),
      e('span', { className: 'comparison-arrow' }, '→'),
      e('span', { className: 'comparison-label label-after' }, 'Prompt Pilot AI builds')
    ),
    e(
      'div',
      { className: 'comparison-body' },
      e('div', { className: 'comparison-before' }, before),
      e('div', { className: 'comparison-divider' }),
      e('div', { className: 'comparison-after' }, after)
    ),
    e(
      'div',
      { className: 'comparison-dots' },
      landingComparisons.map((_, i) =>
        e('button', {
          key: i,
          type: 'button',
          className: 'comparison-dot' + (i === idx ? ' active' : ''),
          onClick: () => setIdx(i),
          'aria-label': 'Example ' + (i + 1),
        })
      )
    )
  );
}

function App() {
  const [session, setSession] = React.useState(() => {
    try {
      return JSON.parse(localStorage.getItem(sessionKey) || 'null');
    } catch {
      return null;
    }
  });
  const [authMode, setAuthMode] = React.useState('signin');
  const [authForm, setAuthForm] = React.useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    birthDate: '',
    termsAccepted: false,
    marketingOptIn: false,
  });
  const [authError, setAuthError] = React.useState('');
  const [emailStep, setEmailStep] = React.useState('email');
  const [socialConfig, setSocialConfig] = React.useState(null);

  // Initialize Firebase from server config
  React.useEffect(() => {
    fetch('/api/config')
      .then(r => r.json())
      .then(cfg => {
        setSocialConfig(cfg);
        if (cfg?.firebase) {
          if (!firebase.apps?.length) firebase.initializeApp(cfg.firebase);
        }
      })
      .catch(() => {});
  }, []);

  // Verify stored token on mount; clear session if expired
  React.useEffect(() => {
    const stored = JSON.parse(localStorage.getItem(sessionKey) || 'null');
    if (!stored?.token || stored?.demo) return;
    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${stored.token}` } })
      .then(r => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(user => setSession(s => ({ ...s, ...user })))
      .catch(() => {
        localStorage.removeItem(sessionKey);
        setSession(null);
      });
  }, []);
  const [profileOpen, setProfileOpen] = React.useState(false);
  const [appSettings, setAppSettings] = React.useState(() => loadAppSettings(settingsStorageKey));
  const [form, setForm] = React.useState(() => ({
    ...defaultForm,
    tool: loadAppSettings(settingsStorageKey).defaultTool || defaultForm.tool,
  }));
  const [result, setResult] = React.useState(null);
  const [activePrompt, setActivePrompt] = React.useState('optimizedPrompt');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [copyStatus, setCopyStatus] = React.useState('');
  const [followUpAnswers, setFollowUpAnswers] = React.useState('');
  const [followUpCount, setFollowUpCount] = React.useState(0);
  const [isRefiningChat, setIsRefiningChat] = React.useState(false);
  const [activeSection, setActiveSection] = React.useState(appSettings.startupView || 'builder');
  const [accountPage, setAccountPage] = React.useState('');
  const [activeSettingsTab, setActiveSettingsTab] = React.useState('general');
  const [attachments, setAttachments] = React.useState([]);
  const [attachMenuOpen, setAttachMenuOpen] = React.useState(false);
  const [listening, setListening] = React.useState(false);
  const recognitionRef = React.useRef(null);
  const [currentChatId, setCurrentChatId] = React.useState(null);
  const [streak, setStreak] = React.useState(() => loadStreak());
  const [resultRating, setResultRating] = React.useState(null);
  const [progressData, setProgressData] = React.useState(null);
  const [progressLoading, setProgressLoading] = React.useState(false);
  const [activeExampleCategory, setActiveExampleCategory] = React.useState('student');
  const [pasteHint, setPasteHint] = React.useState('');
  const [skillLevel, setSkillLevel] = React.useState('normal');
  const [diagRequest, setDiagRequest] = React.useState('');
  const [diagResponse, setDiagResponse] = React.useState('');
  const [diagResult, setDiagResult] = React.useState(null);
  const [diagLoading, setDiagLoading] = React.useState(false);
  const [adaptations, setAdaptations] = React.useState({});
  const [adaptLoading, setAdaptLoading] = React.useState('');
  const [translateInput, setTranslateInput] = React.useState('');
  const [translateToTool, setTranslateToTool] = React.useState('chatgpt');
  const [translateResult, setTranslateResult] = React.useState('');
  const [translateLoading, setTranslateLoading] = React.useState(false);
  const [translateError, setTranslateError] = React.useState('');
  const [onboarded, setOnboarded] = React.useState(() => {
    try {
      return Boolean(localStorage.getItem('promptpilot.onboarded'));
    } catch {
      return false;
    }
  });
  const [guestUsage, setGuestUsage] = React.useState(null);
  const [chatHistory, setChatHistory] = React.useState(() => {
    try {
      return JSON.parse(localStorage.getItem(chatHistoryStorageKey) || '[]');
    } catch {
      return [];
    }
  });

  React.useEffect(() => {
    if (appSettings.chatHistory)
      localStorage.setItem(chatHistoryStorageKey, JSON.stringify(chatHistory));
  }, [chatHistory, appSettings.chatHistory]);

  React.useEffect(() => {
    localStorage.setItem(settingsStorageKey, JSON.stringify(appSettings));
    document.documentElement.dataset.appearance = appSettings.appearance;
    document.documentElement.dataset.contrast = appSettings.contrast;
    document.documentElement.dataset.accent = appSettings.accent;
    document.documentElement.lang = appSettings.language === 'auto' ? 'en' : appSettings.language;
  }, [appSettings]);

  React.useEffect(() => {
    function handlePointerDown(event) {
      if (!(event.target instanceof Element)) return;
      const insideProfile = event.target.closest('.profile-wrap');
      const insideComposer = event.target.closest('.composer-input');
      if (!insideProfile && !insideComposer) {
        setProfileOpen(false);
        setAttachMenuOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setProfileOpen(false);
        setAttachMenuOpen(false);
        setAccountPage('');
      }
      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        event.preventDefault();
        document.querySelector('.apply-button[type=submit]:not([disabled])')?.click();
      }
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault();
        if (result) {
          const text = result[activePrompt];
          if (text) navigator.clipboard.writeText(text);
        }
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      recognitionRef.current?.abort?.();
    };
  }, [result, activePrompt]);

  function toggleProfileMenu() {
    setProfileOpen(value => !value);
  }

  function updateAppSetting(key, value) {
    setAppSettings(current => ({ ...current, [key]: value }));

    if (key === 'defaultTool' || (key === 'rememberTool' && value)) {
      const nextTool = key === 'defaultTool' ? value : appSettings.defaultTool;
      setForm(current => ({ ...current, tool: nextTool || current.tool }));
    }

    if (key === 'startupView') {
      setActiveSection(value);
      setTimeout(
        () =>
          document.getElementById(value)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
        50
      );
    }

    if (key === 'emailUpdates' && session) {
      const nextSession = { ...session, marketingOptIn: value };
      setSession(nextSession);
      localStorage.setItem(sessionKey, JSON.stringify(nextSession));
    }

    if (key === 'chatHistory' && value) {
      localStorage.setItem(chatHistoryStorageKey, JSON.stringify(chatHistory));
    }
  }

  function updateProfileName(name) {
    const nextName = String(name || '').slice(0, 48);
    const nextSession = { ...session, name: nextName || 'Pilot' };
    setSession(nextSession);
    localStorage.setItem(sessionKey, JSON.stringify(nextSession));
  }

  function clearLocalData() {
    localStorage.removeItem(chatHistoryStorageKey);
    setChatHistory([]);
    setCurrentChatId(null);
    setResult(null);
    setAttachments([]);
    setFollowUpAnswers('');
  }

  async function submitAuth(event) {
    event.preventDefault();
    setAuthError('');
    const email = authForm.email.trim();
    const name = authMode === 'create' ? authForm.name.trim() : nameFromEmail(email);
    const password = authForm.password;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAuthError('Enter a valid email to continue.');
      return;
    }
    if (authMode === 'create' && name.length < 2) {
      setAuthError('Enter your name to create an account.');
      return;
    }
    if (authMode === 'create' && password.length < 8) {
      setAuthError('Password must be at least 8 characters.');
      return;
    }
    if (authMode === 'create' && password !== authForm.confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    if (!authForm.termsAccepted) {
      setAuthError('You must agree to the Terms and Privacy Policy.');
      return;
    }
    if (authMode === 'create') {
      const dob = new Date(authForm.birthDate);
      const today = new Date();
      let age = today.getFullYear() - dob.getFullYear();
      const m = today.getMonth() - dob.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
      if (!authForm.birthDate || isNaN(dob.getTime()) || age < 13) {
        setAuthError('You must be 13 or older to create an account.');
        return;
      }
    }

    try {
      const endpoint = authMode === 'create' ? '/api/auth/register' : '/api/auth/login';
      const body =
        authMode === 'create'
          ? {
              email,
              name,
              password,
              birthDate: authForm.birthDate,
              termsAccepted: authForm.termsAccepted,
              marketingOptIn: authForm.marketingOptIn,
            }
          : { email, password };
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || 'Could not sign in.');
      const nextSession = {
        name: json.user.name,
        email: json.user.email,
        token: json.token,
        marketingOptIn: json.user.marketingOptIn,
        createdAt: new Date().toISOString(),
      };
      setAppSettings(c => ({ ...c, emailUpdates: json.user.marketingOptIn }));
      localStorage.setItem(sessionKey, JSON.stringify(nextSession));
      setSession(nextSession);
      setProfileOpen(false);
    } catch (err) {
      setAuthError(err.message || 'Something went wrong. Please try again.');
    }
  }

  function continueAsGuest() {
    if (!authForm.termsAccepted) {
      setAuthError('Please accept the Terms and Privacy Policy to continue.');
      return;
    }
    const nextSession = { name: 'Guest', demo: true, createdAt: new Date().toISOString() };
    localStorage.setItem(sessionKey, JSON.stringify(nextSession));
    setSession(nextSession);
    setAuthError('');
  }

  function handleEmailContinue(ev) {
    ev.preventDefault();
    setAuthError('');
    if (!authForm.termsAccepted) {
      setAuthError('Please accept the Terms and Privacy Policy to continue.');
      return;
    }
    const email = authForm.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAuthError('Enter a valid email address.');
      return;
    }
    setEmailStep('password');
  }

  async function continueWithGoogle() {
    setAuthError('');
    if (!authForm.termsAccepted) {
      setAuthError('Please accept the Terms and Privacy Policy to continue.');
      return;
    }
    const dobG = new Date(authForm.birthDate);
    const todayG = new Date();
    let ageG = todayG.getFullYear() - dobG.getFullYear();
    const mG = todayG.getMonth() - dobG.getMonth();
    if (mG < 0 || (mG === 0 && todayG.getDate() < dobG.getDate())) ageG--;
    if (!authForm.birthDate || isNaN(dobG.getTime()) || ageG < 13) {
      setAuthError('You must be 13 or older to create an account.');
      return;
    }
    if (!socialConfig?.providers?.google) {
      setAuthError('Google sign-in is not configured yet.');
      return;
    }
    try {
      const provider = new firebase.auth.GoogleAuthProvider();
      const result = await firebase.auth().signInWithPopup(provider);
      const idToken = await result.user.getIdToken();
      const res = await fetch('/api/auth/firebase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken, birthDate: authForm.birthDate }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Google sign-in failed.');
      const nextSession = { token: json.token, ...json.user };
      localStorage.setItem(sessionKey, JSON.stringify(nextSession));
      setSession(nextSession);
    } catch (err) {
      setAuthError(err.message || 'Google sign-in failed.');
    }
  }

  function signOut() {
    localStorage.removeItem(sessionKey);
    if (appSettings.dataRetention === 'signout') {
      localStorage.removeItem(chatHistoryStorageKey);
      setChatHistory([]);
    }
    setSession(null);
    setProfileOpen(false);
    setResult(null);
    setAccountPage('');
    setAttachments([]);
    setFollowUpCount(0);
    setIsRefiningChat(false);
    setCurrentChatId(null);
  }

  async function deleteAccount() {
    if (!window.confirm('Permanently delete your account and all data? This cannot be undone.'))
      return;
    try {
      const res = await fetch('/api/account', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.token}` },
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || 'Could not delete account.');
      }
      signOut();
    } catch (err) {
      alert(err.message || 'Something went wrong. Please try again.');
    }
  }

  function update(field, value) {
    if (field === 'topic') {
      setFollowUpCount(0);
      setIsRefiningChat(false);
      setCurrentChatId(null);
    }
    if (field === 'tool' && appSettings.rememberTool) {
      setAppSettings(current => ({ ...current, defaultTool: value }));
    }
    setForm(current => ({ ...current, [field]: value }));
  }

  async function handleAttachmentUpload(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    if (attachments.length >= 6) {
      setError('Up to 6 files per prompt. Remove one to add another.');
      event.target.value = '';
      return;
    }
    const slots = 6 - attachments.length;
    const nextAttachments = await Promise.all(
      files
        .slice(0, slots)
        .map(file =>
          appSettings.fileTextExtraction
            ? readAttachment(file)
            : Promise.resolve(fileMetadata(file))
        )
    );
    setAttachments(current => [...current, ...nextAttachments].slice(0, 6));
    setAttachMenuOpen(false);
    event.target.value = '';
  }

  function openAttachmentPicker(inputId) {
    document.getElementById(inputId)?.click();
  }

  function removeAttachment(id) {
    setAttachments(current => current.filter(file => file.id !== id));
  }

  function buildGeneratePayload() {
    const skillCtx =
      skillLevel === 'beginner'
        ? 'Explain clearly and simply. Avoid technical jargon. Keep the response accessible to a complete beginner.'
        : skillLevel === 'expert'
          ? 'Assume domain expertise. Be precise and technical. Skip introductory basics and use industry terminology.'
          : '';
    return {
      ...form,
      skillLevel,
      context: [attachmentContext(attachments), settingsPromptContext(appSettings), skillCtx]
        .filter(Boolean)
        .join('\n\n'),
      avoid: defaultGuardrail,
      hasImageAttachmentClient: attachments.some(f => f.type.startsWith('image/')),
    };
  }

  function toggleVoiceInput() {
    if (!appSettings.dictation) {
      setError('Dictation is turned off in Settings.');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Voice input is not supported in this browser yet.');
      return;
    }

    if (listening) {
      recognitionRef.current?.stop?.();
      setListening(false);
      return;
    }

    const langKey =
      appSettings.spokenLanguage === 'auto' ? appSettings.language : appSettings.spokenLanguage;
    const recognition = new SpeechRecognition();
    recognition.lang = languageCodes[langKey] || 'en-US';
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = event => {
      const transcript = Array.from(event.results)
        .map(result => result[0]?.transcript || '')
        .join(' ')
        .trim();
      if (transcript) {
        update('topic', `${form.topic ? `${form.topic} ` : ''}${transcript}`.trim());
      }
    };
    recognition.onerror = () => {
      setError('Voice input could not start. Check microphone permissions and try again.');
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setError('');
    setListening(true);
    recognition.start();
  }

  function saveChatTurn(json) {
    if (!appSettings.chatHistory) {
      setCurrentChatId(null);
      return null;
    }

    const turn = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      createdAt: new Date().toISOString(),
      request: form.topic,
      tool: form.tool,
      searchMode: form.searchMode,
      attachments: attachments.map(({ name, type, size }) => ({ name, type, size })),
      result: json,
    };

    if (isRefiningChat && currentChatId) {
      setChatHistory(current =>
        current.map(chat =>
          chat.id === currentChatId
            ? {
                ...chat,
                title: json.title || chat.title,
                updatedAt: turn.createdAt,
                turns: [...chat.turns, turn],
              }
            : chat
        )
      );
      return currentChatId;
    }

    const chatId = crypto.randomUUID ? crypto.randomUUID() : `chat-${Date.now()}`;
    const chat = {
      id: chatId,
      title: json.title || form.topic.slice(0, 60) || 'Prompt Pilot AI chat',
      createdAt: turn.createdAt,
      updatedAt: turn.createdAt,
      turns: [turn],
    };
    setChatHistory(current => [chat, ...current].slice(0, 40));
    setCurrentChatId(chatId);
    return chatId;
  }

  function loadChat(chat) {
    const latestTurn = chat.turns[chat.turns.length - 1];
    if (!latestTurn) return;
    setForm(current => ({
      ...current,
      tool: latestTurn.tool || current.tool,
      searchMode: latestTurn.searchMode || current.searchMode,
      topic: latestTurn.request || current.topic,
    }));
    setResult(latestTurn.result);
    setActivePrompt('optimizedPrompt');
    setAttachments([]);
    setFollowUpAnswers('');
    setCurrentChatId(chat.id);
    setTimeout(
      () => document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' }),
      50
    );
  }

  function deleteChat(chatId) {
    if (!window.confirm('Delete this saved prompt?')) return;
    setChatHistory(current => current.filter(chat => chat.id !== chatId));
    if (currentChatId === chatId) setCurrentChatId(null);
  }

  async function fetchProgress() {
    if (!session?.token) return;
    setProgressLoading(true);
    try {
      const res = await fetch('/api/progress', {
        headers: { Authorization: `Bearer ${session.token}` },
      });
      if (res.ok) setProgressData(await res.json());
    } catch {
      /* silent */
    } finally {
      setProgressLoading(false);
    }
  }

  function goToSection(sectionId, event) {
    event?.preventDefault();
    setActiveSection(sectionId);
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (sectionId === 'progress' && !progressData) fetchProgress();
  }

  function openAccountPage(page, settingsTab = 'general') {
    setProfileOpen(false);
    setActiveSettingsTab(settingsTab);
    setAccountPage(page);
  }

  function closeAccountPage() {
    setAccountPage('');
  }

  function useExample(text) {
    setForm(current => ({ ...current, topic: text }));
    setResult(null);
    setAttachments([]);
    setFollowUpCount(0);
    setIsRefiningChat(false);
    setCurrentChatId(null);
    setActiveSection('builder');
    document.getElementById('builder').scrollIntoView({ behavior: 'smooth' });
  }

  function applyTemplate(template) {
    setForm(current => ({
      ...current,
      topic: template.text,
      searchMode: template.category === 'Research' ? 'deep' : 'precision',
    }));
    setResult(null);
    setAttachments([]);
    setFollowUpCount(0);
    setIsRefiningChat(false);
    setCurrentChatId(null);
    setActiveSection('builder');
    document.getElementById('builder').scrollIntoView({ behavior: 'smooth' });
  }

  async function launchInAI() {
    if (!promptText) return;
    const tool = form.tool;
    const toolLabel = (aiTools.find(([v]) => v === tool) || ['', 'AI'])[1];
    const prefillFn = aiToolPrefill[tool];

    if (prefillFn) {
      window.open(prefillFn(promptText), '_blank', 'noreferrer');
      setPasteHint(`Opening ${toolLabel} — your prompt is already in the search box.`);
      setTimeout(() => setPasteHint(''), 3000);
    } else {
      await navigator.clipboard.writeText(promptText);
      setPasteHint(
        `✓ Prompt copied! ${toolLabel} is opening — just press Cmd+V (Mac) or Ctrl+V (Windows) to paste it, then hit Enter.`
      );
      setTimeout(() => {
        window.open(aiToolUrls[tool], '_blank', 'noreferrer');
      }, 400);
      setTimeout(() => setPasteHint(''), 6000);
    }
  }

  function rateResult(rating) {
    setResultRating(rating);
    if (currentChatId) {
      setChatHistory(current =>
        current.map(chat => (chat.id === currentChatId ? { ...chat, rating } : chat))
      );
    }
    // Send to server — non-blocking, silent on failure
    const logId = result?.promptLogId;
    if (session?.token && logId) {
      fetch('/api/rate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({ id: logId, rating }),
      }).catch(() => {});
    }
  }

  async function runDiagnosis() {
    if (!diagRequest.trim() || !diagResponse.trim()) return;
    setDiagLoading(true);
    setDiagResult(null);
    try {
      const response = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originalRequest: diagRequest,
          badResponse: diagResponse,
          tool: form.tool,
        }),
      });
      const json = await response.json();
      setDiagResult(json);
    } catch {
      setDiagResult({ problems: ['Could not analyze. Please try again.'], improvedPrompt: '' });
    } finally {
      setDiagLoading(false);
    }
  }

  function dismissOnboarding() {
    try {
      localStorage.setItem('promptpilot.onboarded', '1');
    } catch {
      /* unavailable in private mode */
    }
    setOnboarded(true);
  }

  async function adaptForTool(targetTool) {
    if (adaptations[targetTool] || !result) return;
    setAdaptLoading(targetTool);
    try {
      const response = await fetch('/api/adapt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: form.topic, tool: targetTool, searchMode: form.searchMode }),
      });
      const json = await response.json();
      if (json.optimizedPrompt)
        setAdaptations(prev => ({ ...prev, [targetTool]: json.optimizedPrompt }));
    } catch {
      /* adapt fetch failure is non-fatal; UI shows no result */
    } finally {
      setAdaptLoading('');
    }
  }

  async function runTranslate() {
    if (!translateInput.trim()) return;
    setTranslateLoading(true);
    setTranslateResult('');
    setTranslateError('');
    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: translateInput, toTool: translateToTool }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || 'Could not translate.');
      setTranslateResult(json.translatedPrompt);
    } catch (err) {
      setTranslateError(err.message || 'Translation failed.');
    } finally {
      setTranslateLoading(false);
    }
  }

  async function generatePrompt(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);
    setResultRating(null);
    try {
      const token = session?.token && !session?.demo ? session.token : null;
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(buildGeneratePayload()),
      });
      const json = await response.json();
      if (json.guestLimitReached) {
        setError(
          `You've used all ${json.limit} free prompts for today. Sign in for unlimited access.`
        );
        return;
      }
      if (!response.ok && json.error) throw new Error(json.error);
      setResult(json);
      saveChatTurn(json);
      setStreak(bumpStreak());
      if (!session && json.guestUsed)
        setGuestUsage({ used: json.guestUsed, limit: json.guestLimit });
      setActivePrompt('optimizedPrompt');
      setFollowUpAnswers('');
      if (appSettings.promptAlerts) {
        setCopyStatus('Prompt ready');
        setTimeout(() => setCopyStatus(''), 1600);
      }
      if (isRefiningChat) {
        setIsRefiningChat(false);
      } else {
        setFollowUpCount(0);
      }
    } catch (err) {
      setError(err.message || String(err));
    } finally {
      setLoading(false);
    }
  }

  async function copyText(text) {
    await navigator.clipboard.writeText(text || '');
    setCopyStatus('Copied');
    setTimeout(() => setCopyStatus(''), 1600);
  }

  function refineWithAnswers() {
    if (!followUpAnswers.trim()) return;
    setForm(current => ({
      ...current,
      context: `${current.context ? `${current.context}\n\n` : ''}Answers to Prompt Pilot AI follow-up questions:\n${followUpAnswers.trim()}`,
    }));
    setResult(null);
    setFollowUpAnswers('');
    setFollowUpCount(count => count + 1);
    setIsRefiningChat(true);
    setActiveSection('builder');
  }

  const promptText = result ? result[activePrompt] : '';
  const filteredTemplates = promptTemplates;
  const qualityDisplay = result?.qualityScore ? `${result.qualityScore}%` : '—';
  const provenanceLabel =
    result?.provenance === 'openai'
      ? 'Generated by AI'
      : result?.provenance === 'local-fallback'
        ? 'Local fallback'
        : 'Generated';
  const liveScore = scoreRoughPrompt(form.topic);
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const weekChats = chatHistory.filter(c => c.createdAt >= oneWeekAgo);
  const avgScore =
    weekChats.length > 0
      ? Math.round(
          weekChats.reduce(
            (sum, c) => sum + (c.turns[c.turns.length - 1]?.result?.qualityScore || 0),
            0
          ) / weekChats.length
        )
      : 0;
  const patterns = analyzePromptPatterns(chatHistory);

  if (!session) {
    return e(
      'div',
      { className: 'signin-page' },
      e('div', { className: 'wave-band wave-band-1', 'aria-hidden': 'true' }),
      e('div', { className: 'wave-band wave-band-2', 'aria-hidden': 'true' }),
      e(StarCascade, null),
      e(
        'div',
        { className: 'signin-inner' },
        e(
          'div',
          { className: 'signin-left' },
          e(
            'div',
            { className: 'landing-brand' },
            e('span', { className: 'mark' }, 'PP'),
            e('span', null, 'PROMPTPILOT AI')
          ),
          e(
            'h1',
            { className: 'landing-h1' },
            'Stop giving AI ',
            e('em', null, 'half-formed'),
            ' requests.'
          ),
          e(
            'p',
            { className: 'landing-sub' },
            'Prompt Pilot AI turns your rough idea into a structured, LLM-ready prompt your AI actually understands — in seconds.'
          ),
          e(
            'div',
            { className: 'landing-features' },
            e('span', { className: 'feature-tick' }, 'Trust Pack included'),
            e('span', { className: 'feature-tick' }, '3 prompt modes'),
            e('span', { className: 'feature-tick' }, '4 prompt variants'),
            e('span', { className: 'feature-tick' }, 'Works with any AI tool')
          ),
          e(ComparisonWidget, null),
          e(
            'div',
            { className: 'tool-strip-row' },
            e('span', { className: 'tool-strip-label' }, 'Works with'),
            ['ChatGPT', 'Claude', 'Gemini', 'Grok', 'Perplexity', 'Copilot'].map(t =>
              e('span', { key: t, className: 'tool-badge' }, t)
            )
          )
        ),
        e(
          'section',
          { className: 'signin-panel' },
          e(
            'div',
            { className: 'brand dark' },
            e('span', { className: 'mark' }, 'PP'),
            e('span', null, 'Prompt Pilot AI')
          ),
          e('h1', null, 'Welcome back'),
          e('p', { className: 'lead' }, 'Better prompts in seconds.'),
          emailStep === 'email'
            ? e(
                'div',
                null,
                e(
                  'button',
                  {
                    type: 'button',
                    className: 'new-google-btn',
                    onClick: continueWithGoogle,
                  },
                  e(
                    'svg',
                    {
                      width: '18',
                      height: '18',
                      viewBox: '0 0 48 48',
                      style: { marginRight: '10px', flexShrink: 0 },
                    },
                    e('path', {
                      fill: '#EA4335',
                      d: 'M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z',
                    }),
                    e('path', {
                      fill: '#4285F4',
                      d: 'M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z',
                    }),
                    e('path', {
                      fill: '#FBBC05',
                      d: 'M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z',
                    }),
                    e('path', {
                      fill: '#34A853',
                      d: 'M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z',
                    }),
                    e('path', { fill: 'none', d: 'M0 0h48v48H0z' })
                  ),
                  'Continue with Google'
                ),
                e('div', { className: 'new-auth-or' }, e('span', null, 'OR')),
                e(
                  'form',
                  { onSubmit: handleEmailContinue },
                  e('input', {
                    className: 'new-auth-input',
                    type: 'email',
                    placeholder: 'Enter your email',
                    value: authForm.email,
                    onChange: ev => setAuthForm(c => ({ ...c, email: ev.target.value })),
                    autoComplete: 'email',
                    required: true,
                  }),
                  e('input', {
                    className: 'new-auth-input',
                    type: 'date',
                    placeholder: 'Date of birth',
                    value: authForm.birthDate,
                    onChange: ev => setAuthForm(c => ({ ...c, birthDate: ev.target.value })),
                    min: '1900-01-01',
                    max: new Date(new Date().setFullYear(new Date().getFullYear() - 13))
                      .toISOString()
                      .split('T')[0],
                    style: { marginBottom: '4px' },
                  }),
                  e(
                    'div',
                    { className: 'new-terms-row' },
                    e('input', {
                      type: 'checkbox',
                      id: 'terms-web',
                      checked: authForm.termsAccepted,
                      onChange: ev =>
                        setAuthForm(c => ({ ...c, termsAccepted: ev.target.checked })),
                    }),
                    e(
                      'label',
                      { htmlFor: 'terms-web' },
                      'I agree to the ',
                      e('a', { href: '/terms.html', target: '_blank', rel: 'noreferrer' }, 'Terms'),
                      ' and ',
                      e(
                        'a',
                        { href: '/privacy.html', target: '_blank', rel: 'noreferrer' },
                        'Privacy Policy'
                      ),
                      '.'
                    )
                  ),
                  e(
                    'div',
                    { className: 'new-terms-row' },
                    e('input', {
                      type: 'checkbox',
                      id: 'marketing-web',
                      checked: authForm.marketingOptIn,
                      onChange: ev =>
                        setAuthForm(c => ({ ...c, marketingOptIn: ev.target.checked })),
                    }),
                    e(
                      'label',
                      { htmlFor: 'marketing-web' },
                      'Email me prompt tips and product updates.'
                    )
                  ),
                  authError && e('p', { className: 'auth-error' }, authError),
                  e('button', { type: 'submit', className: 'new-auth-btn' }, 'Continue with email')
                ),
                e(
                  'button',
                  {
                    type: 'button',
                    className: 'new-link-btn',
                    style: {
                      marginTop: '14px',
                      display: 'block',
                      width: '100%',
                      textAlign: 'center',
                    },
                    onClick: continueAsGuest,
                  },
                  'Continue as guest'
                )
              )
            : e(
                'div',
                null,
                e(
                  'div',
                  { className: 'new-email-header' },
                  e(
                    'button',
                    {
                      type: 'button',
                      className: 'new-back-btn',
                      onClick: () => {
                        setEmailStep('email');
                        setAuthError('');
                      },
                    },
                    '← Back'
                  ),
                  e('span', null, authForm.email)
                ),
                e(
                  'div',
                  { className: 'new-auth-switch' },
                  e(
                    'button',
                    {
                      type: 'button',
                      className: authMode === 'signin' ? 'active' : '',
                      onClick: () => {
                        setAuthMode('signin');
                        setAuthError('');
                      },
                    },
                    'Sign in'
                  ),
                  e(
                    'button',
                    {
                      type: 'button',
                      className: authMode === 'create' ? 'active' : '',
                      onClick: () => {
                        setAuthMode('create');
                        setAuthError('');
                      },
                    },
                    'Create account'
                  )
                ),
                e(
                  'form',
                  { className: 'signin-form', onSubmit: submitAuth },
                  authMode === 'create'
                    ? e(
                        'div',
                        { className: 'field' },
                        e('label', null, 'Name'),
                        e('input', {
                          value: authForm.name,
                          onChange: ev => setAuthForm(c => ({ ...c, name: ev.target.value })),
                          placeholder: 'Your name',
                          required: true,
                        })
                      )
                    : null,
                  e(
                    'div',
                    { className: 'field' },
                    e(
                      'div',
                      {
                        style: {
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        },
                      },
                      e('label', null, 'Password'),
                      authMode === 'signin'
                        ? e(
                            'a',
                            { href: '/reset-password.html', className: 'new-forgot-link' },
                            'Forgot?'
                          )
                        : null
                    ),
                    e('input', {
                      type: 'password',
                      value: authForm.password,
                      onChange: ev => setAuthForm(c => ({ ...c, password: ev.target.value })),
                      placeholder:
                        authMode === 'create' ? 'Min. 8 characters' : 'Enter your password',
                      required: true,
                      autoComplete: authMode === 'create' ? 'new-password' : 'current-password',
                    })
                  ),
                  authMode === 'create'
                    ? e(
                        'div',
                        { className: 'field' },
                        e('label', null, 'Confirm password'),
                        e('input', {
                          type: 'password',
                          value: authForm.confirmPassword,
                          onChange: ev =>
                            setAuthForm(c => ({ ...c, confirmPassword: ev.target.value })),
                          placeholder: 'Re-enter password',
                          required: true,
                          autoComplete: 'new-password',
                        })
                      )
                    : null,
                  authError && e('p', { className: 'auth-error' }, authError),
                  e(
                    'button',
                    { type: 'submit' },
                    authMode === 'create' ? 'Create account' : 'Sign in'
                  )
                )
              )
        )
      )
    );
  }

  return e(
    'div',
    { className: 'studio-app' },
    accountPage === 'settings'
      ? SettingsPage(
          activeSettingsTab,
          setActiveSettingsTab,
          appSettings,
          updateAppSetting,
          { session, updateProfileName, clearLocalData, signOut, deleteAccount },
          closeAccountPage
        )
      : null,
    accountPage === 'help' ? e(HelpPage, { onBack: closeAccountPage }) : null,
    e(
      'header',
      { className: 'studio-header' },
      e(
        'div',
        { className: 'studio-brand' },
        e('span', { className: 'mark' }, 'PP'),
        e('strong', null, 'PROMPTPILOT AI')
      ),
      e(
        'nav',
        { className: 'studio-tabs' },
        e(
          'a',
          {
            href: '#builder',
            className: activeSection === 'builder' ? 'active' : '',
            onClick: event => goToSection('builder', event),
          },
          'Builder'
        ),
        e(
          'a',
          {
            href: '#diagnose',
            className: activeSection === 'diagnose' ? 'active' : '',
            onClick: event => goToSection('diagnose', event),
          },
          'Fix bad response'
        ),
        e(
          'a',
          {
            href: '#translate',
            className: activeSection === 'translate' ? 'active' : '',
            onClick: event => goToSection('translate', event),
          },
          'Translate'
        ),
        e(
          'a',
          {
            href: '#history',
            className: activeSection === 'history' ? 'active' : '',
            onClick: event => goToSection('history', event),
          },
          'Chat history ',
          e('b', null, chatHistory.length)
        ),
        e(
          'a',
          {
            href: '#templates',
            className: activeSection === 'templates' ? 'active' : '',
            onClick: event => goToSection('templates', event),
          },
          'Prompt Kits ',
          e('b', null, filteredTemplates.length)
        ),
        session
          ? e(
              'a',
              {
                href: '#progress',
                className: activeSection === 'progress' ? 'active' : '',
                onClick: event => goToSection('progress', event),
              },
              '📈 Progress'
            )
          : null
      ),
      e(
        'div',
        { className: 'top-actions' },
        e(
          'a',
          {
            className: 'icon-button',
            href: '/docs.html',
            target: '_blank',
            rel: 'noreferrer',
            title: 'Documentation',
            'aria-label': 'Open documentation',
          },
          Icon('docs')
        ),
        e(
          'a',
          {
            className: 'icon-button',
            href: '#',
            title: 'Instagram',
            'aria-label': 'Follow on Instagram',
          },
          e(
            'svg',
            {
              width: 18,
              height: 18,
              viewBox: '0 0 24 24',
              fill: 'none',
              stroke: 'currentColor',
              strokeWidth: 1.9,
              strokeLinecap: 'round',
              strokeLinejoin: 'round',
            },
            e('rect', { x: 2, y: 2, width: 20, height: 20, rx: 5, ry: 5 }),
            e('path', { d: 'M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z' }),
            e('line', { x1: 17.5, y1: 6.5, x2: 17.51, y2: 6.5 })
          )
        ),
        e(
          'a',
          {
            className: 'icon-button',
            href: '#',
            title: 'X (Twitter)',
            'aria-label': 'Follow on X',
          },
          e(
            'svg',
            { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'currentColor' },
            e('path', {
              d: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.737-8.835L2.25 2.25h6.865l4.259 5.631 4.87-5.631zm-1.161 17.52h1.833L7.084 4.126H5.117z',
            })
          )
        ),
        streak.count >= 2
          ? e(
              'span',
              { className: 'streak-badge', title: `${streak.count}-day prompt streak!` },
              '🔥 ',
              `${streak.count}d`
            )
          : null,
        e(
          'div',
          { className: 'profile-wrap' },
          e(
            'button',
            {
              type: 'button',
              className: 'icon-button profile-button',
              onClick: toggleProfileMenu,
              'aria-label': 'Open profile menu',
              'aria-expanded': profileOpen,
            },
            initialFromName(session.name)
          ),
          profileOpen
            ? e(
                'div',
                { className: 'profile-menu' },
                e(
                  'div',
                  { className: 'profile-info' },
                  e('strong', null, session.name || 'Guest'),
                  session.email ? e('small', null, session.email) : null
                ),
                e(
                  'button',
                  {
                    type: 'button',
                    className: 'profile-action',
                    onClick: () => openAccountPage('settings', 'personalization'),
                  },
                  'Personalization'
                ),
                e(
                  'button',
                  {
                    type: 'button',
                    className: 'profile-action',
                    onClick: () => openAccountPage('settings'),
                  },
                  'Settings'
                ),
                e(
                  'button',
                  {
                    type: 'button',
                    className: 'profile-action',
                    onClick: () => openAccountPage('help'),
                  },
                  'Help'
                ),
                e(
                  'button',
                  { type: 'button', className: 'mini-ghost', onClick: signOut },
                  session.demo ? 'Sign in' : 'Sign out'
                )
              )
            : null
        )
      )
    ),
    e(
      'main',
      { className: 'studio-layout' },
      !onboarded
        ? e(
            'div',
            { className: 'onboarding-tip-web' },
            e(
              'div',
              { className: 'onboarding-steps' },
              e(
                'div',
                { className: 'onboarding-step' },
                e('span', { className: 'step-num' }, '1'),
                e('span', null, 'Type your rough idea')
              ),
              e('span', { className: 'step-arrow' }, '→'),
              e(
                'div',
                { className: 'onboarding-step' },
                e('span', { className: 'step-num' }, '2'),
                e('span', null, 'We optimize it for your AI tool')
              ),
              e('span', { className: 'step-arrow' }, '→'),
              e(
                'div',
                { className: 'onboarding-step' },
                e('span', { className: 'step-num' }, '3'),
                e('span', null, 'Copy & get a far better answer')
              )
            ),
            e(
              'button',
              {
                type: 'button',
                className: 'onboarding-dismiss',
                onClick: dismissOnboarding,
                'aria-label': 'Dismiss',
              },
              'Got it ×'
            )
          )
        : null,
      e(
        'section',
        { className: 'prompt-feed' },
        e(
          'article',
          { className: 'composer-card', id: 'builder' },
          e(
            'div',
            { className: 'composer-main' },
            e('h1', null, 'Build a better AI prompt'),
            e(
              'form',
              { onSubmit: generatePrompt },
              e(
                'div',
                { className: 'field full' },
                e('label', null, 'Your request'),
                e(
                  'div',
                  { className: 'composer-input' },
                  e('textarea', {
                    value: form.topic,
                    onChange: event => update('topic', event.target.value),
                    placeholder:
                      'Example: I am a creator. Turn this product idea into a short video script with a hook, story, CTA, and fact-check reminders.',
                    required: true,
                  }),
                  e('input', {
                    id: 'web-file-input',
                    className: 'file-input',
                    type: 'file',
                    multiple: true,
                    accept: '*/*',
                    onChange: handleAttachmentUpload,
                  }),
                  e('input', {
                    id: 'web-picture-input',
                    className: 'file-input',
                    type: 'file',
                    multiple: true,
                    accept: 'image/*',
                    onChange: handleAttachmentUpload,
                  }),
                  e('input', {
                    id: 'web-doc-input',
                    className: 'file-input',
                    type: 'file',
                    multiple: true,
                    accept: '.pdf,.doc,.docx,.txt,.md,.csv,.json',
                    onChange: handleAttachmentUpload,
                  }),
                  e(
                    'div',
                    { className: 'composer-tools left' },
                    e(
                      'button',
                      {
                        type: 'button',
                        className: 'composer-icon-button',
                        onClick: () => setAttachMenuOpen(value => !value),
                        'aria-label': 'Add attachment',
                        'aria-expanded': attachMenuOpen,
                      },
                      '+'
                    ),
                    attachMenuOpen
                      ? e(
                          'div',
                          { className: 'attach-menu' },
                          e(
                            'button',
                            {
                              type: 'button',
                              onClick: () => openAttachmentPicker('web-file-input'),
                            },
                            '📁 Files'
                          ),
                          e(
                            'button',
                            {
                              type: 'button',
                              onClick: () => openAttachmentPicker('web-picture-input'),
                            },
                            '🖼️ Pictures'
                          ),
                          e(
                            'button',
                            {
                              type: 'button',
                              onClick: () => openAttachmentPicker('web-doc-input'),
                            },
                            '📄 Docs'
                          )
                        )
                      : null
                  ),
                  e(
                    'div',
                    { className: 'composer-tools right' },
                    e(
                      'button',
                      {
                        type: 'button',
                        className: `composer-icon-button ${listening ? 'active' : ''}`,
                        onClick: toggleVoiceInput,
                        'aria-label': 'Voice input',
                      },
                      listening ? '■' : '🎙'
                    )
                  )
                )
              ),
              form.topic.length > 5
                ? e(
                    'div',
                    { className: 'quality-meter' },
                    e(
                      'div',
                      { className: 'quality-bar-wrap' },
                      e('div', {
                        className: `quality-bar qt-${liveScore.tier}`,
                        style: { width: `${Math.max(4, liveScore.score)}%` },
                      })
                    ),
                    e(
                      'div',
                      { className: 'qm-row' },
                      e(
                        'span',
                        { className: `quality-label qt-${liveScore.tier}` },
                        liveScore.tier === 'strong'
                          ? '✓ Strong prompt'
                          : liveScore.tier === 'good'
                            ? 'Good start'
                            : liveScore.tier === 'weak'
                              ? 'Needs detail'
                              : 'Keep typing…'
                      ),
                      e('span', { className: 'quality-score' }, `${liveScore.score}/100`)
                    ),
                    liveScore.tip
                      ? e('p', { className: 'quality-tip' }, `Tip: ${liveScore.tip}`)
                      : null
                  )
                : null,
              attachments.length
                ? e(
                    'div',
                    { className: 'attachment-list' },
                    attachments.map(file =>
                      e(
                        'button',
                        {
                          key: file.id,
                          type: 'button',
                          onClick: () => removeAttachment(file.id),
                          title: 'Remove attachment',
                        },
                        `${file.name}${file.binary ? ' (binary)' : ''} ×`
                      )
                    )
                  )
                : null,
              e(
                'div',
                { className: 'form-grid compact' },
                e(
                  'div',
                  { className: 'field' },
                  e('label', null, 'AI tool'),
                  e(
                    'select',
                    { value: form.tool, onChange: event => update('tool', event.target.value) },
                    aiTools.map(([value, label]) => e('option', { key: value, value }, label))
                  )
                ),
                e(
                  'div',
                  { className: 'field' },
                  e('label', null, 'Mode'),
                  e(
                    'select',
                    {
                      value: form.searchMode,
                      onChange: event => update('searchMode', event.target.value),
                    },
                    searchModes.map(([value, label]) => e('option', { key: value, value }, label))
                  )
                )
              ),
              e(
                'div',
                { className: 'field full' },
                e('label', null, 'My level'),
                e(
                  'div',
                  { className: 'skill-toggle' },
                  [
                    ['beginner', 'Beginner'],
                    ['normal', 'Normal'],
                    ['expert', 'Expert'],
                  ].map(([level, label]) =>
                    e(
                      'button',
                      {
                        key: level,
                        type: 'button',
                        className: `skill-btn${skillLevel === level ? ' active' : ''}`,
                        onClick: () => setSkillLevel(level),
                      },
                      label
                    )
                  )
                )
              ),
              e(
                'div',
                { className: 'card-actions' },
                e(
                  'button',
                  { type: 'submit', disabled: loading, className: 'apply-button' },
                  loading ? 'Generating...' : 'Generate Prompt'
                )
              )
            ),
            error && e('p', { className: 'notice error' }, error)
          )
        ),
        result
          ? e(
              React.Fragment,
              null,
              guestUsage && !session
                ? e(
                    'div',
                    { className: 'guest-counter-bar' },
                    `${guestUsage.used} of ${guestUsage.limit} free prompts used today — `,
                    e(
                      'button',
                      {
                        type: 'button',
                        className: 'link-btn',
                        onClick: () => {
                          document
                            .getElementById('signin-section')
                            ?.scrollIntoView({ behavior: 'smooth' });
                        },
                      },
                      'Sign in for unlimited'
                    )
                  )
                : null,
              e(
                'article',
                { className: 'prompt-result-card result-card', id: 'results' },
                e(
                  'div',
                  { className: 'prompt-card-main' },
                  e(
                    'div',
                    { className: 'template-rail result-rail' },
                    e('span', { className: 'template-spark' }, 'AI'),
                    e('small', null, qualityDisplay),
                    e('em', null, 'quality')
                  ),
                  e(
                    'div',
                    { className: 'prompt-card-content' },
                    e(
                      'div',
                      { className: 'prompt-badges' },
                      e('span', null, provenanceLabel),
                      e('span', null, result.suggestedAIMode || 'Ready to copy')
                    ),
                    e(
                      'div',
                      { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
                      e('h2', { style: { margin: 0 } }, result.title || 'Generated prompt'),
                      result.personalised
                        ? e('span', { className: 'personalised-badge' }, 'Personalised ✦')
                        : null
                    ),
                    e(
                      'div',
                      { className: 'tabs' },
                      [
                        ['optimizedPrompt', 'Optimized'],
                        ['shortPrompt', 'Short'],
                        ['advancedPrompt', 'Advanced'],
                        ['trustPrompt', 'Trust Pack'],
                      ].map(([key, label]) =>
                        e(
                          'button',
                          {
                            key,
                            className: `tab ${activePrompt === key ? 'active' : ''}`,
                            type: 'button',
                            onClick: () => setActivePrompt(key),
                          },
                          label
                        )
                      )
                    ),
                    e('div', { className: 'prompt-box' }, promptText),
                    e(
                      'div',
                      { className: 'card-actions' },
                      e(
                        'button',
                        {
                          type: 'button',
                          className: 'apply-button',
                          onClick: () => copyText(promptText),
                        },
                        'Copy for AI'
                      ),
                      form.tool !== 'any-ai' && aiToolUrls[form.tool]
                        ? e(
                            'button',
                            { type: 'button', className: 'launch-btn', onClick: launchInAI },
                            `Open in ${(aiTools.find(([v]) => v === form.tool) || ['', 'AI'])[1]}`
                          )
                        : null,
                      copyStatus && e('span', { className: 'subtle' }, copyStatus)
                    ),
                    pasteHint ? e('p', { className: 'paste-toast' }, pasteHint) : null,
                    e(
                      'div',
                      { className: 'rating-bar' },
                      e('span', { className: 'rating-label' }, 'Did the AI give a great answer?'),
                      e(
                        'div',
                        { className: 'rating-buttons' },
                        e(
                          'button',
                          {
                            type: 'button',
                            className: `rating-btn${resultRating === 'good' ? ' rate-good' : ''}`,
                            onClick: () => rateResult('good'),
                          },
                          '👍 Yes'
                        ),
                        e(
                          'button',
                          {
                            type: 'button',
                            className: `rating-btn${resultRating === 'bad' ? ' rate-bad' : ''}`,
                            onClick: () => rateResult('bad'),
                          },
                          '👎 Needs work'
                        )
                      ),
                      resultRating === 'good'
                        ? e(
                            'span',
                            { className: 'rating-msg' },
                            '✓ Noted — your next prompt will be better tailored.'
                          )
                        : null,
                      resultRating === 'bad'
                        ? e(
                            'span',
                            { className: 'rating-msg' },
                            '→ Try Refine below, switch to Deep mode, or add more context.'
                          )
                        : null
                    ),
                    result.changes?.length
                      ? e(
                          'div',
                          { className: 'improvement-card' },
                          e('h3', { className: 'improvement-heading' }, 'What we improved'),
                          e(
                            'ul',
                            { className: 'improvement-list' },
                            result.changes.map(item =>
                              e(
                                'li',
                                { key: item, className: 'improvement-item' },
                                e('span', { className: 'improvement-bullet' }, '✦'),
                                item
                              )
                            )
                          ),
                          result.originalInput
                            ? e(
                                'div',
                                { className: 'original-input-box' },
                                e('span', { className: 'original-input-label' }, 'Your original:'),
                                e(
                                  'span',
                                  { className: 'original-input-text' },
                                  result.originalInput
                                )
                              )
                            : null
                        )
                      : null,
                    result.whyItWorks?.length
                      ? e(
                          React.Fragment,
                          null,
                          e('h3', null, 'Why this works'),
                          e(
                            'ul',
                            { className: 'list' },
                            result.whyItWorks.map(item => e('li', { key: item }, item))
                          )
                        )
                      : null,
                    result.missingInfoQuestions?.length
                      ? e(
                          React.Fragment,
                          null,
                          e('h3', null, 'If you want it sharper'),
                          e(
                            'ul',
                            { className: 'list' },
                            result.missingInfoQuestions.map(item => e('li', { key: item }, item))
                          ),
                          e(
                            'div',
                            { className: 'field' },
                            e('label', null, 'Refine: tell the AI what to adjust'),
                            e('textarea', {
                              value: followUpAnswers,
                              onChange: event => setFollowUpAnswers(event.target.value),
                              placeholder: 'Answer the questions above, then click Refine.',
                            })
                          ),
                          e(
                            'div',
                            { className: 'card-actions' },
                            e(
                              'button',
                              {
                                type: 'button',
                                className: 'ask-button',
                                onClick: refineWithAnswers,
                              },
                              'Refine'
                            )
                          )
                        )
                      : null,
                    result.verificationPlan?.length
                      ? e(
                          React.Fragment,
                          null,
                          e('h3', null, 'Verification steps'),
                          e(
                            'div',
                            { className: 'vp-list' },
                            result.verificationPlan.map((item, i) =>
                              e(
                                'div',
                                { key: i, className: 'vp-item' },
                                e('span', { className: 'vp-num' }, i + 1),
                                item
                              )
                            )
                          )
                        )
                      : null,
                    result.redFlags?.length
                      ? e(
                          React.Fragment,
                          null,
                          e('h3', null, '⚠ Watch for these'),
                          e(
                            'div',
                            { className: 'rf-list' },
                            result.redFlags.map((item, i) =>
                              e(
                                'div',
                                { key: i, className: 'rf-item' },
                                e('em', { className: 'rf-icon' }, '⚠'),
                                item
                              )
                            )
                          )
                        )
                      : null,
                    result.tags?.length
                      ? e(
                          'div',
                          { className: 'tags-strip' },
                          result.tags.map(tag =>
                            e('span', { key: tag, className: 'tag-pill' }, `#${tag}`)
                          )
                        )
                      : null,
                    e(
                      'div',
                      { className: 'adapt-section' },
                      e(
                        'div',
                        { className: 'adapt-row' },
                        e('span', { className: 'adapt-label' }, 'Adapt for:'),
                        aiTools
                          .filter(([v]) => v !== 'any-ai' && v !== form.tool && aiToolUrls[v])
                          .map(([toolVal, toolLabel]) =>
                            e(
                              'button',
                              {
                                key: toolVal,
                                type: 'button',
                                className: `adapt-btn${adaptations[toolVal] ? ' done' : ''}`,
                                onClick: () => adaptForTool(toolVal),
                                disabled: adaptLoading === toolVal,
                              },
                              adaptLoading === toolVal
                                ? '…'
                                : adaptations[toolVal]
                                  ? `✓ ${toolLabel}`
                                  : toolLabel
                            )
                          )
                      ),
                      Object.entries(adaptations).map(([toolVal, adaptedPrompt]) =>
                        e(
                          'div',
                          { key: toolVal, className: 'adapt-result' },
                          e(
                            'div',
                            { className: 'adapt-result-header' },
                            e(
                              'strong',
                              null,
                              `For ${(aiTools.find(([v]) => v === toolVal) || ['', toolVal])[1]}`
                            ),
                            e(
                              'button',
                              {
                                type: 'button',
                                onClick: () => navigator.clipboard.writeText(adaptedPrompt),
                              },
                              'Copy'
                            )
                          ),
                          e('div', { className: 'adapt-prompt-box' }, adaptedPrompt)
                        )
                      )
                    )
                  )
                )
              )
            )
          : null,
        e(
          'div',
          { className: 'feed-section-title', id: 'templates' },
          e('h2', null, 'Prompt kit recommendations'),
          e('span', null, `${filteredTemplates.length} templates available`)
        ),
        filteredTemplates.map(template => TemplateCard(template, applyTemplate)),
        e(
          'section',
          { className: 'library-panel diag-panel', id: 'translate' },
          e('h2', null, 'Translate a prompt'),
          e(
            'p',
            { className: 'subtle' },
            'Paste any AI prompt and reformat it for a different tool — useful when you have a ChatGPT-style prompt but want to use Claude, or vice versa.'
          ),
          e(
            'div',
            { className: 'field' },
            e('label', null, 'Your existing prompt'),
            e('textarea', {
              value: translateInput,
              onChange: ev => setTranslateInput(ev.target.value),
              placeholder: 'Paste any prompt here — from ChatGPT, Claude, or anywhere else…',
              rows: 5,
            })
          ),
          e(
            'div',
            { className: 'field' },
            e('label', null, 'Translate for'),
            e(
              'select',
              { value: translateToTool, onChange: ev => setTranslateToTool(ev.target.value) },
              aiTools
                .filter(([v]) => v !== 'any-ai')
                .map(([v, l]) => e('option', { key: v, value: v }, l))
            )
          ),
          e(
            'div',
            { className: 'card-actions' },
            e(
              'button',
              {
                type: 'button',
                className: 'apply-button',
                onClick: runTranslate,
                disabled: translateLoading || !translateInput.trim(),
              },
              translateLoading ? 'Translating…' : 'Translate prompt'
            )
          ),
          translateError ? e('p', { className: 'notice error' }, translateError) : null,
          translateResult
            ? e(
                React.Fragment,
                null,
                e(
                  'h3',
                  null,
                  `Reformatted for ${(aiTools.find(([v]) => v === translateToTool) || ['', translateToTool])[1]}`
                ),
                e('div', { className: 'prompt-box' }, translateResult),
                e(
                  'div',
                  { className: 'card-actions' },
                  e(
                    'button',
                    {
                      type: 'button',
                      className: 'apply-button',
                      onClick: () => navigator.clipboard.writeText(translateResult),
                    },
                    'Copy'
                  ),
                  e(
                    'button',
                    {
                      type: 'button',
                      className: 'ask-button',
                      onClick: () => {
                        setTranslateInput('');
                        setTranslateResult('');
                      },
                    },
                    'Clear'
                  )
                )
              )
            : null
        ),
        e(
          'section',
          { className: 'library-panel diag-panel', id: 'diagnose' },
          e('h2', null, 'Fix a bad AI response'),
          e(
            'p',
            { className: 'subtle' },
            'Paste your original request and the AI answer that did not work. We will diagnose why and give you a better prompt.'
          ),
          e(
            'div',
            { className: 'field' },
            e('label', null, 'Your original request'),
            e('textarea', {
              value: diagRequest,
              onChange: ev => setDiagRequest(ev.target.value),
              placeholder: 'What did you ask the AI?',
              rows: 3,
            })
          ),
          e(
            'div',
            { className: 'field' },
            e('label', null, 'What the AI returned'),
            e('textarea', {
              value: diagResponse,
              onChange: ev => setDiagResponse(ev.target.value),
              placeholder: 'Paste the AI response here…',
              rows: 4,
            })
          ),
          e(
            'div',
            { className: 'card-actions' },
            e(
              'button',
              {
                type: 'button',
                className: 'apply-button',
                onClick: runDiagnosis,
                disabled: diagLoading || !diagRequest.trim() || !diagResponse.trim(),
              },
              diagLoading ? 'Analyzing…' : 'Diagnose & Fix'
            )
          ),
          diagResult
            ? e(
                'div',
                { className: 'diag-result' },
                e('h3', null, 'What went wrong'),
                e(
                  'ul',
                  { className: 'list' },
                  diagResult.problems.map((p, i) => e('li', { key: i }, p))
                ),
                diagResult.improvedPrompt
                  ? e(
                      React.Fragment,
                      null,
                      e('h3', null, 'Improved prompt'),
                      e('div', { className: 'prompt-box' }, diagResult.improvedPrompt),
                      e(
                        'div',
                        { className: 'card-actions' },
                        e(
                          'button',
                          {
                            type: 'button',
                            className: 'apply-button',
                            onClick: () => {
                              setForm(c => ({ ...c, topic: diagResult.improvedPrompt }));
                              goToSection('builder');
                            },
                          },
                          'Use this prompt'
                        ),
                        e(
                          'button',
                          {
                            type: 'button',
                            className: 'ask-button',
                            onClick: () => navigator.clipboard.writeText(diagResult.improvedPrompt),
                          },
                          'Copy'
                        )
                      )
                    )
                  : null
              )
            : null
        ),
        e(
          'section',
          { className: 'library-panel', id: 'history' },
          e('h2', null, 'Chat history'),
          weekChats.length > 0
            ? e(
                'div',
                { className: 'week-stats' },
                e(
                  'div',
                  { className: 'week-stat' },
                  e('strong', null, weekChats.length),
                  e('span', null, 'this week')
                ),
                avgScore > 0
                  ? e(
                      'div',
                      { className: 'week-stat' },
                      e('strong', null, `${avgScore}%`),
                      e('span', null, 'avg quality')
                    )
                  : null,
                streak.count >= 2
                  ? e(
                      'div',
                      { className: 'week-stat' },
                      e('strong', null, `${streak.count}d`),
                      e('span', null, 'streak 🔥')
                    )
                  : null
              )
            : null,
          patterns
            ? e(
                'div',
                { className: 'patterns-card' },
                e('h3', null, 'Your prompt style'),
                e(
                  'div',
                  { className: 'week-stats' },
                  patterns.avgQuality > 0
                    ? e(
                        'div',
                        { className: 'week-stat' },
                        e('strong', null, `${patterns.avgQuality}%`),
                        e('span', null, 'avg quality')
                      )
                    : null,
                  patterns.avgWords > 0
                    ? e(
                        'div',
                        { className: 'week-stat' },
                        e('strong', null, `~${patterns.avgWords} words`),
                        e('span', null, 'avg prompt')
                      )
                    : null,
                  patterns.topToolLabel
                    ? e(
                        'div',
                        { className: 'week-stat' },
                        e('strong', null, patterns.topToolLabel),
                        e('span', null, 'top tool')
                      )
                    : null
                ),
                e(
                  'p',
                  { className: 'quality-tip', style: { margin: '10px 0 0' } },
                  patterns.hasRoles
                    ? '✓ You give role context consistently — that is a strong habit.'
                    : 'Tip: start prompts with "I am a [role]…" for better results.',
                  patterns.improving ? ' Your quality scores are trending up.' : ''
                )
              )
            : null,
          chatHistory.length
            ? chatHistory.map(chat => {
                const latestTurn = chat.turns[chat.turns.length - 1];
                return e(
                  'article',
                  {
                    key: chat.id,
                    className: `saved-row ${chat.id === currentChatId ? 'active' : ''}`,
                  },
                  e(
                    'div',
                    null,
                    e('strong', null, chat.title),
                    e('p', null, latestTurn?.request || 'Prompt Pilot AI chat'),
                    e(
                      'small',
                      null,
                      `${chat.turns.length} ${chat.turns.length === 1 ? 'turn' : 'turns'}`
                    )
                  ),
                  e(
                    'div',
                    { className: 'card-actions' },
                    e(
                      'button',
                      { type: 'button', className: 'ask-button', onClick: () => loadChat(chat) },
                      'Open'
                    ),
                    e(
                      'button',
                      {
                        type: 'button',
                        className: 'round-action danger',
                        onClick: () => deleteChat(chat.id),
                      },
                      'Delete'
                    )
                  )
                );
              })
            : e('div', { className: 'empty' }, 'No chats yet.')
        )
      ),
      session
        ? e(
            'section',
            { className: 'library-panel', id: 'progress' },
            e('h2', null, 'My Progress'),
            progressLoading
              ? e('p', { className: 'subtle' }, 'Loading…')
              : progressData
                ? e(
                    React.Fragment,
                    null,
                    e(
                      'div',
                      { className: 'progress-stats' },
                      e(
                        'div',
                        { className: 'progress-stat' },
                        e(
                          'div',
                          { className: 'progress-stat-value' },
                          progressData.streak > 0 ? `${progressData.streak} 🔥` : '—'
                        ),
                        e('div', { className: 'progress-stat-label' }, 'day streak')
                      ),
                      e(
                        'div',
                        { className: 'progress-stat' },
                        e(
                          'div',
                          { className: 'progress-stat-value' },
                          progressData.weeklyAvg > 0 ? progressData.weeklyAvg : '—'
                        ),
                        e('div', { className: 'progress-stat-label' }, 'avg this week')
                      ),
                      e(
                        'div',
                        { className: 'progress-stat' },
                        e('div', { className: 'progress-stat-value' }, progressData.totalPrompts),
                        e('div', { className: 'progress-stat-label' }, 'total prompts')
                      ),
                      e(
                        'div',
                        { className: 'progress-stat' },
                        e(
                          'div',
                          { className: 'progress-stat-value' },
                          progressData.bestScore > 0 ? progressData.bestScore : '—'
                        ),
                        e('div', { className: 'progress-stat-label' }, 'best score')
                      )
                    ),
                    progressData.dailyScores.length > 0
                      ? e(
                          React.Fragment,
                          null,
                          e(
                            'p',
                            { className: 'progress-chart-title' },
                            'Quality score — last 14 days'
                          ),
                          e(
                            'div',
                            { className: 'progress-chart' },
                            buildChartDays(progressData.dailyScores).map(function (day) {
                              return e(
                                'div',
                                { key: day.date, className: 'progress-chart-col' },
                                e('div', {
                                  className: 'progress-chart-bar',
                                  style: {
                                    height:
                                      day.empty || !day.avg
                                        ? '3px'
                                        : `${Math.max(8, Math.round(day.avg * 0.72))}px`,
                                    background:
                                      day.empty || !day.avg
                                        ? 'rgba(128,128,128,0.15)'
                                        : day.avg >= 80
                                          ? '#4ade80'
                                          : day.avg >= 55
                                            ? '#fbbf24'
                                            : '#f87171',
                                  },
                                }),
                                e(
                                  'div',
                                  { className: 'progress-chart-label' },
                                  formatChartDate(day.date)
                                )
                              );
                            })
                          )
                        )
                      : e(
                          'p',
                          { className: 'subtle' },
                          'Generate a few prompts to see your quality trend here.'
                        ),
                    progressData.goodRatings > 0
                      ? e(
                          'p',
                          { className: 'progress-nudge' },
                          `👍 ${progressData.goodRatings} prompt${progressData.goodRatings === 1 ? '' : 's'} rated helpful`
                        )
                      : null,
                    progressData.profile &&
                      (progressData.profile.dominantIntent ||
                        (progressData.profile.topTags && progressData.profile.topTags.length > 0) ||
                        progressData.profile.favoredTool)
                      ? e(
                          'div',
                          { className: 'voice-profile-card' },
                          e('h3', { className: 'voice-profile-heading' }, 'Your Prompt Style'),
                          progressData.profile.dominantIntent
                            ? e(
                                'div',
                                { className: 'voice-profile-row' },
                                e('span', { className: 'voice-profile-label' }, 'Intent'),
                                e(
                                  'span',
                                  { className: 'voice-profile-value' },
                                  progressData.profile.dominantIntent
                                )
                              )
                            : null,
                          progressData.profile.topTags && progressData.profile.topTags.length > 0
                            ? e(
                                'div',
                                { className: 'voice-profile-row' },
                                e('span', { className: 'voice-profile-label' }, 'Top topics'),
                                e(
                                  'div',
                                  { className: 'voice-profile-tags' },
                                  progressData.profile.topTags.map(function (tag) {
                                    return e(
                                      'span',
                                      { key: tag, className: 'voice-profile-tag' },
                                      tag
                                    );
                                  })
                                )
                              )
                            : null,
                          progressData.profile.favoredTool
                            ? e(
                                'div',
                                { className: 'voice-profile-row' },
                                e('span', { className: 'voice-profile-label' }, 'Favourite AI'),
                                e(
                                  'span',
                                  { className: 'voice-profile-value' },
                                  (aiTools.find(function (t) {
                                    return t[0] === progressData.profile.favoredTool;
                                  }) || ['', progressData.profile.favoredTool])[1]
                                )
                              )
                            : null,
                          progressData.profile.avgInputWords > 0
                            ? e(
                                'div',
                                { className: 'voice-profile-row' },
                                e('span', { className: 'voice-profile-label' }, 'Typical length'),
                                e(
                                  'span',
                                  { className: 'voice-profile-value' },
                                  `${progressData.profile.avgInputWords} words`
                                )
                              )
                            : null,
                          progressData.profile.qualityTrend &&
                            progressData.profile.qualityTrend !== 'new'
                            ? e(
                                'div',
                                { className: 'voice-profile-row' },
                                e('span', { className: 'voice-profile-label' }, 'Quality trend'),
                                e(
                                  'span',
                                  {
                                    className:
                                      'voice-profile-trend voice-profile-trend--' +
                                      progressData.profile.qualityTrend,
                                  },
                                  progressData.profile.qualityTrend === 'improving'
                                    ? '↗ Improving'
                                    : progressData.profile.qualityTrend === 'declining'
                                      ? '↘ Declining'
                                      : '→ Consistent'
                                )
                              )
                            : null
                        )
                      : null
                  )
                : e('button', { type: 'button', onClick: fetchProgress }, 'Load my progress')
          )
        : null
    )
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(e(App));
