const e = React.createElement;

function apiUrl(path) {
  const base = (window.PROMPTPILOT_API_BASE || '').replace(/\/$/, '');
  return `${base}${path}`;
}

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

const searchModes = [
  ['normal', 'Fast', 'Everyday prompt, minimal friction.'],
  ['precision', 'Precision', 'Stronger structure and fewer assumptions.'],
  ['deep', 'Deep', 'Verification-heavy prompt for research or decisions.'],
];

const examples = [
  'I am a student. Explain photosynthesis in a way I can remember for my exam.',
  'I am a creator. Make a 45-second TikTok script about budgeting for beginners.',
  'I run a small business. Write a follow-up email to a lead who has not replied.',
  'Compare three CRM tools and tell me what claims I should verify before choosing.',
];

const promptComparison = {
  humanAsk: 'Write a good reply to an angry customer.',
  humanAnswer: [
    'Hi, we are sorry for the inconvenience.',
    'We understand your concern and will look into the issue.',
    'Please send us more details so we can help.',
    '',
    'Why this is weak: it is polite, but generic. It does not mention the invoice fee, the review process, what information is needed, or how to avoid making unsupported promises.',
  ].join('\n'),
  ppPrompt: [
    'Act as an expert customer support assistant.',
    'Draft a calm ready-to-send email under 180 words for an angry customer who says our invoice has an unexpected fee.',
    'De-escalate the complaint, acknowledge the concern, explain that we will review the charge, and keep the relationship professional.',
    'Do not blame the customer, do not invent refund policies, and ask for the invoice number if needed.',
  ].join('\n'),
  ppAnswer: [
    'Subject: We will review this invoice charge',
    '',
    'Hi [Customer Name],',
    '',
    'Thank you for bringing this to our attention. I understand how frustrating it is to see an unexpected fee on an invoice.',
    '',
    'I am going to review the charge with our billing details before giving you an answer, so I do not want to guess or provide the wrong explanation. Could you send the invoice number or a screenshot of the fee?',
    '',
    'Once I have that, I will check what happened and follow up with the next step.',
    '',
    'Why this is better: it is specific, calm, asks for the missing detail, avoids fake policy claims, and gives the customer a clear next action.',
  ].join('\n'),
};

const demoFlow = [
  ['Human asks AI', 'bad', promptComparison.humanAsk],
  ['Typical answer', 'bad', promptComparison.humanAnswer],
  ['PromptPilot prompt', 'good', promptComparison.ppPrompt],
  ['Better AI answer', 'good', promptComparison.ppAnswer],
];

const sessionKey = 'promptpilot.session';
const settingsStorageKey = 'promptpilot.settings';
const chatHistoryStorageKey = 'promptpilot.chatHistory';

const socialLinks = {
  docs: '/docs.html',
  instagram: 'https://instagram.com/promptpilotapp',
  twitter: 'https://x.com/promptpilotapp',
};

const defaultForm = {
  tool: 'any-ai',
  searchMode: 'normal',
  topic: '',
  useCase: '',
  goal: '',
  audience: '',
  context: '',
  outputFormat: '',
  tone: '',
  constraints: '',
  examples: '',
  avoid: 'Avoid fake citations, unsupported claims, unnecessary jargon, overly long responses, and generic filler.',
};

const defaultGuardrail = 'Avoid fake citations, unsupported claims, unnecessary jargon, overly long responses, and generic filler.';

const checklistLabels = {
  clearGoal: 'Clear goal',
  audienceDefined: 'Reader fit',
  contextProvided: 'Context',
  formatDefined: 'Answer shape',
  constraintsDefined: 'Constraints',
  examplesIncluded: 'Examples',
  avoidanceDefined: 'Guardrails',
  riskAcknowledged: 'Risk handled',
};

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
  };
}

function readAttachment(file) {
  return new Promise((resolve) => {
    const attachment = fileMetadata(file);

    if (!canReadFileText(file)) {
      resolve(attachment);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => resolve({ ...attachment, text: String(reader.result || '').slice(0, 1800) });
    reader.onerror = () => resolve(attachment);
    reader.readAsText(file);
  });
}

function attachmentContext(attachments) {
  if (!attachments.length) return '';
  const fileList = attachments.map((file) => `${file.name} (${file.type}, ${file.size})`).join('; ');
  const snippets = attachments
    .filter((file) => file.text)
    .map((file) => `Readable excerpt from ${file.name}: ${file.text}`)
    .join('\n\n');
  return [`Attached files for context: ${fileList}.`, snippets].filter(Boolean).join('\n\n');
}

function nameFromEmail(email) {
  return email.split('@')[0].split(/[._-]/)[0] || 'Pilot';
}

function initialFromName(name) {
  return cleanInitial(name || 'P');
}

function cleanInitial(value) {
  return String(value || 'P').trim().charAt(0).toUpperCase() || 'P';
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
    ['results', 'Results'],
    ['history', 'History'],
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
  auto: 'en',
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
  if (settings.language !== 'auto') lines.push(`Preferred response language: ${settingLabel('language', settings.language)}.`);
  if (settings.audienceDetection !== 'auto') lines.push(`Assume the likely audience is: ${settingLabel('audienceDetection', settings.audienceDetection)}.`);
  if (settings.writingMemory === 'balanced') lines.push('Prefer a balanced writing style: concise, helpful, and not too casual.');
  if (settings.writingMemory === 'detailed') lines.push('Prefer a detailed writing style with clear structure and useful examples.');
  if (settings.sensitiveDataGuard) lines.push('Avoid exposing private, sensitive, or unnecessary personal data in the final AI response.');
  if (settings.safetyLevel === 'strict') lines.push('Use strict safety and verification rules for risky, factual, legal, medical, financial, security, or technical claims.');
  return lines.join('\n');
}

const helpItems = [
  ['Help center', 'Browse setup guides and PromptPilot basics.'],
  ['Release notes', 'See new prompt and mobile changes.'],
  ['Download apps', 'Install PromptPilot on iOS, Android, and desktop.'],
  ['Keyboard shortcuts', 'View faster ways to use the composer.'],
  ['Terms of Service', 'Read account and acceptable-use terms.'],
  ['Privacy Policy', 'Understand saved chats, files, and email preferences.'],
  ['Report a bug', 'Send app issues to the PromptPilot team.'],
];

function SettingRow(row, settings, updateSetting) {
  const currentValue = row.value !== undefined ? row.value : settings[row.key];
  const commit = row.onChange || ((value) => updateSetting(row.key, value));
  const label = e('span', { className: 'settings-label' }, e('strong', null, row.label), row.note ? e('small', null, row.note) : null);

  let control = null;
  if (row.type === 'segmented') {
    control = e(
      'div',
      { className: 'settings-segmented' },
      row.options.map(([value, optionLabel]) =>
        e('button', { key: value, type: 'button', className: currentValue === value ? 'active' : '', onClick: () => commit(value) }, optionLabel)
      )
    );
  } else if (row.type === 'swatch') {
    control = e(
      'div',
      { className: 'settings-swatches' },
      row.options.map(([value, optionLabel]) =>
        e('button', { key: value, type: 'button', className: `settings-swatch ${currentValue === value ? 'active' : ''}`, 'data-accent': value, onClick: () => commit(value), title: optionLabel, 'aria-label': optionLabel })
      )
    );
  } else if (row.type === 'toggle') {
    control = e('button', { type: 'button', className: `settings-toggle ${currentValue ? 'on' : ''}`, 'aria-pressed': Boolean(currentValue), onClick: () => commit(!currentValue) }, e('span', null), e('b', null, currentValue ? 'On' : 'Off'));
  } else if (row.type === 'text') {
    control = e('input', { className: 'settings-input', value: currentValue || '', onChange: (event) => commit(event.target.value), maxLength: row.maxLength || 80 });
  } else if (row.type === 'action') {
    control = e('button', { type: 'button', className: row.danger ? 'settings-action danger' : 'settings-action', onClick: row.onClick }, row.value);
  } else if (row.type === 'readonly') {
    control = e('b', { className: 'settings-value' }, currentValue);
  } else {
    control = e('select', { className: 'settings-select', value: currentValue, onChange: (event) => commit(event.target.value) }, row.options.map(([value, optionLabel]) => e('option', { key: value, value }, optionLabel)));
  }

  return e('div', { key: row.key || row.label, className: `settings-row ${row.type || 'select'}` }, label, control);
}

function settingRows(activeTab, settings, session, handlers) {
  const rowsByTab = {
    general: [
      { key: 'appearance', label: 'Appearance', note: 'Auto, Light, Dark, or Glass mode.', type: 'segmented', options: settingOptions.appearance },
      { key: 'contrast', label: 'Contrast', note: 'Tune readability across the app.', type: 'segmented', options: settingOptions.contrast },
      { key: 'accent', label: 'Accent color', note: 'Changes buttons, highlights, and active controls.', type: 'swatch', options: settingOptions.accent },
      { key: 'language', label: 'Language', note: 'Also guides generated prompts.', type: 'select', options: settingOptions.language },
      { key: 'dictation', label: 'Enable Dictation', note: 'Controls the microphone button in the request box.', type: 'toggle' },
      { key: 'spokenLanguage', label: 'Spoken language', note: 'Used by voice input when supported.', type: 'select', options: settingOptions.language },
    ],
    notifications: [
      { key: 'promptAlerts', label: 'Prompt generation alerts', note: 'Keep lightweight success and error notices on.', type: 'toggle' },
      { key: 'productTips', label: 'Product tips', note: 'Choose how often PromptPilot should teach better prompting.', type: 'select', options: settingOptions.productTips },
    ],
    personalization: [
      { key: 'rememberTool', label: 'Remember my AI tool', note: 'Keeps your selected AI assistant as the default.', type: 'toggle' },
      { key: 'defaultTool', label: 'Default AI tool', note: 'Used in new prompt chats.', type: 'select', options: settingOptions.defaultTool },
      { key: 'writingMemory', label: 'Writing style memory', note: 'Guides PromptPilot in the background.', type: 'select', options: settingOptions.writingMemory },
      { key: 'audienceDetection', label: 'Default audience detection', note: 'Optional hint when your request is very short.', type: 'select', options: settingOptions.audienceDetection },
    ],
    apps: [
      { key: 'startupView', label: 'Startup view', note: 'Jump to this section when selected.', type: 'select', options: settingOptions.startupView },
      { key: 'iosApp', label: 'iOS app', type: 'readonly', value: 'Ready' },
      { key: 'androidApp', label: 'Android app', type: 'readonly', value: 'Ready' },
      { key: 'browserApp', label: 'Browser app', type: 'readonly', value: 'Connected' },
    ],
    data: [
      { key: 'chatHistory', label: 'Chat history', note: 'Save generated prompts on this device.', type: 'toggle' },
      { key: 'fileTextExtraction', label: 'File text extraction', note: 'Read text files locally before sending context.', type: 'toggle' },
      { key: 'dataRetention', label: 'Data retention', note: 'Choose when local chat data should be cleared.', type: 'select', options: settingOptions.dataRetention },
      { key: 'clearLocalData', label: 'Clear local data', note: 'Deletes local chats and temporary attachments.', type: 'action', value: 'Clear', danger: true, onClick: handlers.clearLocalData },
    ],
    security: [
      { key: 'sensitiveDataGuard', label: 'Sensitive-data guard', note: 'Adds privacy guardrails to generated prompts.', type: 'toggle' },
      { key: 'safetyLevel', label: 'Safety level', note: 'Strict adds stronger verification language.', type: 'select', options: settingOptions.safetyLevel },
      { key: 'password', label: 'Password', type: 'readonly', value: session?.demo ? 'Guest mode' : 'Enabled' },
      { key: 'sessions', label: 'Sessions', type: 'readonly', value: 'This device' },
    ],
    account: [
      { key: 'displayName', label: 'Display name', note: 'Shown in your profile menu.', type: 'text', value: session?.name || '', onChange: handlers.updateProfileName, maxLength: 48 },
      { key: 'email', label: 'Email', type: 'readonly', value: session?.email || 'Local account' },
      { key: 'emailUpdates', label: 'Email updates', note: 'Prompt tips, feature news, and launch updates.', type: 'toggle' },
      { key: 'signOut', label: 'Sign out', note: 'Return to the sign-in screen.', type: 'action', value: 'Sign out', onClick: handlers.signOut },
    ],
  };
  return rowsByTab[activeTab] || rowsByTab.general;
}

function SettingsPage(activeSettingsTab, setActiveSettingsTab, settings, updateSetting, handlers, onBack) {
  return e(
    'section',
    { className: 'app-page settings-page' },
    e('div', { className: 'app-page-top' }, e('button', { type: 'button', className: 'page-close', onClick: onBack, 'aria-label': 'Back' }, '×'), e('div', null, e('h1', null, 'Settings'), e('p', null, 'Control your PromptPilot app experience.'))),
    e(
      'div',
      { className: 'settings-layout' },
      e('nav', { className: 'settings-nav' }, settingsTabs.map(([id, label]) => e('button', { key: id, type: 'button', className: activeSettingsTab === id ? 'active' : '', onClick: () => setActiveSettingsTab(id) }, label))),
      e('div', { className: 'settings-panel' }, settingRows(activeSettingsTab, settings, handlers.session, handlers).map((row) => SettingRow(row, settings, updateSetting)))
    )
  );
}

function HelpPage(onBack) {
  return e(
    'section',
    { className: 'app-page help-page' },
    e('div', { className: 'app-page-top' }, e('button', { type: 'button', className: 'page-close', onClick: onBack, 'aria-label': 'Back' }, '×'), e('div', null, e('h1', null, 'Help'), e('p', null, 'Support, docs, policies, and app resources.'))),
    e('div', { className: 'help-list' }, helpItems.map(([title, detail]) => e('button', { key: title, type: 'button', className: 'help-row' }, e('span', null, title), e('small', null, detail))))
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

  if (name === 'instagram') {
    return e(
      'svg',
      lineIcon,
      e('rect', { x: 3, y: 3, width: 18, height: 18, rx: 5 }),
      e('circle', { cx: 12, cy: 12, r: 4 }),
      e('circle', { cx: 17.5, cy: 6.5, r: 1.1, fill: 'currentColor', stroke: 'none' })
    );
  }

  if (name === 'x') {
    return e(
      'svg',
      { viewBox: '0 0 24 24', width: '18', height: '18', fill: 'currentColor', 'aria-hidden': 'true', focusable: 'false' },
      e('path', { d: 'M18.24 2h3.24l-7.07 8.08L22.73 22h-6.52l-5.1-6.67L5.27 22H2.03l7.56-8.64L1.61 2h6.68l4.6 6.08L18.24 2Zm-1.14 17.9h1.79L7.3 3.99H5.38L17.1 19.9Z' })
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
          { key: label, className: `demo-card ${tone}`, style: { '--delay': `${index * 0.75}s` } },
          e('span', null, label),
          e('p', null, text)
        )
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
  const [authForm, setAuthForm] = React.useState({ name: '', email: '', password: '', confirmPassword: '', termsAccepted: false, marketingOptIn: false });
  const [authError, setAuthError] = React.useState('');
  const [profileOpen, setProfileOpen] = React.useState(false);
  const [appSettings, setAppSettings] = React.useState(() => loadAppSettings(settingsStorageKey));
  const [form, setForm] = React.useState(() => ({ ...defaultForm, tool: loadAppSettings(settingsStorageKey).defaultTool || defaultForm.tool }));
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
  const [chatHistory, setChatHistory] = React.useState(() => {
    try {
      return JSON.parse(localStorage.getItem(chatHistoryStorageKey) || '[]');
    } catch {
      return [];
    }
  });

  React.useEffect(() => {
    if (appSettings.chatHistory) localStorage.setItem(chatHistoryStorageKey, JSON.stringify(chatHistory));
  }, [chatHistory, appSettings.chatHistory]);

  React.useEffect(() => {
    localStorage.setItem(settingsStorageKey, JSON.stringify(appSettings));
    document.documentElement.dataset.appearance = appSettings.appearance;
    document.documentElement.dataset.contrast = appSettings.contrast;
    document.documentElement.dataset.accent = appSettings.accent;
    document.documentElement.lang = (appSettings.language === 'auto' ? 'en' : appSettings.language);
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
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      recognitionRef.current?.abort?.();
    };
  }, []);

  function toggleProfileMenu() {
    setProfileOpen((value) => !value);
  }

  function updateAppSetting(key, value) {
    setAppSettings((current) => ({ ...current, [key]: value }));

    if (key === 'defaultTool' || (key === 'rememberTool' && value)) {
      const nextTool = key === 'defaultTool' ? value : appSettings.defaultTool;
      setForm((current) => ({ ...current, tool: nextTool || current.tool }));
    }

    if (key === 'startupView') {
      setActiveSection(value);
      setTimeout(() => document.getElementById(value)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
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
    const email = authForm.email.trim();
    const password = authForm.password;
    const name = authMode === 'create' ? authForm.name.trim() : nameFromEmail(email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAuthError('Enter a valid email to continue.');
      return;
    }
    if (authMode === 'create' && name.length < 2) {
      setAuthError('Enter your name to create an account.');
      return;
    }
    if (password.length < 8) {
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

    try {
      const response = await fetch(apiUrl('/api/signups'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          name,
          authMode,
          termsAccepted: authForm.termsAccepted,
          marketingOptIn: authForm.marketingOptIn,
          source: 'mobile',
        }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || 'Could not sign in.');
      const nextSession = { name, email, authMode, termsAccepted: authForm.termsAccepted, marketingOptIn: authForm.marketingOptIn, createdAt: new Date().toISOString() };
      setAppSettings((current) => ({ ...current, emailUpdates: authForm.marketingOptIn }));
      localStorage.setItem(sessionKey, JSON.stringify(nextSession));
      setSession(nextSession);
      setProfileOpen(false);
      setAuthError('');
    } catch (err) {
      setAuthError(err.message || String(err));
    }
  }

  function continueAsGuest() {
    const nextSession = { name: 'Guest Pilot', email: 'guest@promptpilot.app', createdAt: new Date().toISOString(), demo: true };
    localStorage.setItem(sessionKey, JSON.stringify(nextSession));
    setSession(nextSession);
    setAuthError('');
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

  function update(field, value) {
    if (field === 'topic') {
      setFollowUpCount(0);
      setIsRefiningChat(false);
      setCurrentChatId(null);
    }
    if (field === 'tool' && appSettings.rememberTool) {
      setAppSettings((current) => ({ ...current, defaultTool: value }));
    }
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleAttachmentUpload(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    const nextAttachments = await Promise.all(files.slice(0, 6).map((file) => (appSettings.fileTextExtraction ? readAttachment(file) : Promise.resolve(fileMetadata(file)))));
    setAttachments((current) => [...current, ...nextAttachments].slice(0, 6));
    setAttachMenuOpen(false);
    event.target.value = '';
  }

  function openAttachmentPicker(inputId) {
    document.getElementById(inputId)?.click();
  }

  function removeAttachment(id) {
    setAttachments((current) => current.filter((file) => file.id !== id));
  }

  function buildGeneratePayload() {
    return {
      ...form,
      audience: '',
      outputFormat: '',
      context: [form.context, attachmentContext(attachments), settingsPromptContext(appSettings)].filter(Boolean).join('\n\n'),
      avoid: defaultGuardrail,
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

    const recognition = new SpeechRecognition();
    recognition.lang = languageCodes[appSettings.spokenLanguage === 'auto' ? appSettings.language : appSettings.spokenLanguage] || 'en-US';
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript || '')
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
      setChatHistory((current) =>
        current.map((chat) =>
          chat.id === currentChatId
            ? { ...chat, title: json.title || chat.title, updatedAt: turn.createdAt, turns: [...chat.turns, turn] }
            : chat
        )
      );
      return currentChatId;
    }

    const chatId = crypto.randomUUID ? crypto.randomUUID() : `chat-${Date.now()}`;
    const chat = {
      id: chatId,
      title: json.title || form.topic.slice(0, 60) || 'PromptPilot chat',
      createdAt: turn.createdAt,
      updatedAt: turn.createdAt,
      turns: [turn],
    };
    setChatHistory((current) => [chat, ...current].slice(0, 40));
    setCurrentChatId(chatId);
    return chatId;
  }

  function loadChat(chat) {
    const latestTurn = chat.turns[chat.turns.length - 1];
    if (!latestTurn) return;
    setForm((current) => ({
      ...current,
      tool: latestTurn.tool || current.tool,
      searchMode: latestTurn.searchMode || current.searchMode,
      topic: latestTurn.request || current.topic,
      context: '',
    }));
    setResult(latestTurn.result);
    setActivePrompt('optimizedPrompt');
    setAttachments([]);
    setFollowUpAnswers('');
    setCurrentChatId(chat.id);
    setActiveSection('results');
    setTimeout(() => document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' }), 50);
  }

  function deleteChat(chatId) {
    setChatHistory((current) => current.filter((chat) => chat.id !== chatId));
    if (currentChatId === chatId) setCurrentChatId(null);
  }

  function goToSection(sectionId, event) {
    event?.preventDefault();
    setActiveSection(sectionId);
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
    setForm((current) => ({ ...current, topic: text }));
    setResult(null);
    setAttachments([]);
    setFollowUpCount(0);
    setIsRefiningChat(false);
    setCurrentChatId(null);
    setActiveSection('builder');
    document.getElementById('builder').scrollIntoView({ behavior: 'smooth' });
  }

  async function generatePrompt(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await fetch(apiUrl('/api/generate'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildGeneratePayload()),
      });
      const json = await response.json();
      if (!response.ok && json.error) throw new Error(json.error);
      setResult(json);
      saveChatTurn(json);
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
      setActiveSection('results');
      setTimeout(() => document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' }), 50);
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
    setForm((current) => ({
      ...current,
      context: `${current.context ? `${current.context}\n\n` : ''}Answers to PromptPilot follow-up questions:\n${followUpAnswers.trim()}`,
    }));
    setResult(null);
    setFollowUpAnswers('');
    setFollowUpCount((count) => count + 1);
    setIsRefiningChat(true);
    setActiveSection('builder');
    document.getElementById('builder').scrollIntoView({ behavior: 'smooth' });
  }

  const promptText = result ? result[activePrompt] : '';

  if (!session) {
    return e(
      'div',
      { className: 'app-shell' },
      e(
        'section',
        { className: 'signin-screen' },
        DemoVisual(),
        e(
          'div',
          { className: 'signin-card' },
          e('div', { className: 'signin-brand' }, e('span', { className: 'brand-mark' }, 'PP'), e('span', null, 'PromptPilot')),
          e('h1', null, authMode === 'create' ? 'Create account' : 'Sign in'),
          e('p', { className: 'signin-copy' }, 'Create clearer AI prompts in seconds.'),
          e(
            'div',
            { className: 'auth-tabs' },
            e('button', { type: 'button', className: authMode === 'signin' ? 'active' : '', onClick: () => { setAuthMode('signin'); setAuthError(''); } }, 'Sign in'),
            e('button', { type: 'button', className: authMode === 'create' ? 'active' : '', onClick: () => { setAuthMode('create'); setAuthError(''); } }, 'Create account')
          ),
          e(
            'form',
            { onSubmit: submitAuth, className: 'signin-form' },
            authMode === 'create' ? e('div', { className: 'field' }, e('label', null, 'Name'), e('input', { value: authForm.name, onChange: (event) => setAuthForm((current) => ({ ...current, name: event.target.value })), placeholder: 'Your name', required: true })) : null,
            e('div', { className: 'field' }, e('label', null, 'Email'), e('input', { type: 'email', value: authForm.email, onChange: (event) => setAuthForm((current) => ({ ...current, email: event.target.value })), placeholder: 'you@example.com', required: true })),
            e('div', { className: 'field' }, e('label', null, 'Password'), e('input', { type: 'password', value: authForm.password, onChange: (event) => setAuthForm((current) => ({ ...current, password: event.target.value })), placeholder: 'At least 8 characters', required: true, minLength: 8 })),
            authMode === 'create' ? e('div', { className: 'field' }, e('label', null, 'Confirm password'), e('input', { type: 'password', value: authForm.confirmPassword, onChange: (event) => setAuthForm((current) => ({ ...current, confirmPassword: event.target.value })), placeholder: 'Repeat password', required: true, minLength: 8 })) : null,
            e('label', { className: 'check-row' }, e('input', { type: 'checkbox', checked: authForm.termsAccepted, onChange: (event) => setAuthForm((current) => ({ ...current, termsAccepted: event.target.checked })), required: true }), e('span', null, 'I agree to the ', e('a', { href: '/terms.html', target: '_blank', rel: 'noreferrer' }, 'Terms and Conditions'), ' and ', e('a', { href: '/privacy.html', target: '_blank', rel: 'noreferrer' }, 'Privacy Policy'), '.')),
            e('label', { className: 'check-row' }, e('input', { type: 'checkbox', checked: authForm.marketingOptIn, onChange: (event) => setAuthForm((current) => ({ ...current, marketingOptIn: event.target.checked })) }), e('span', null, 'Email me prompt tips, feature updates, newsletters, and offers.')),
            authError && e('p', { className: 'auth-error' }, authError),
            e('button', { type: 'submit' }, authMode === 'create' ? 'Create account' : 'Sign in'),
            e('button', { type: 'button', className: 'ghost', onClick: continueAsGuest }, 'Continue as guest')
          )
        )
      )
    );
  }

  return e(
    'div',
    { className: 'app-shell' },
    accountPage === 'settings'
      ? SettingsPage(
          activeSettingsTab,
          setActiveSettingsTab,
          appSettings,
          updateAppSetting,
          { session, updateProfileName, clearLocalData, signOut },
          closeAccountPage
        )
      : null,
    accountPage === 'help' ? HelpPage(closeAccountPage) : null,
    e(
      'header',
      { className: 'topbar' },
      e(
        'div',
        { className: 'topbar-inner' },
        e('div', { className: 'brand' }, e('span', { className: 'brand-mark' }, 'PP'), e('span', null, 'PromptPilot')),
        e(
          'div',
          { className: 'top-actions' },
          e('a', { className: 'icon-button', href: socialLinks.docs, target: '_blank', rel: 'noreferrer', title: 'Documentation', 'aria-label': 'Open documentation' }, Icon('docs')),
          e('a', { className: 'icon-button instagram-button', href: socialLinks.instagram, target: '_blank', rel: 'noreferrer', title: 'Follow on Instagram', 'aria-label': 'Follow PromptPilot on Instagram' }, Icon('instagram')),
          e('a', { className: 'icon-button x-button', href: socialLinks.twitter, target: '_blank', rel: 'noreferrer', title: 'Follow on X', 'aria-label': 'Follow PromptPilot on X' }, Icon('x')),
          e(
            'div',
            { className: 'profile-wrap' },
            e('button', { type: 'button', className: 'icon-button profile-button', onClick: toggleProfileMenu, 'aria-label': 'Open profile menu', 'aria-expanded': profileOpen }, initialFromName(session.name)),
            profileOpen
              ? e(
                  'div',
                  { className: 'profile-menu' },
                  e('button', { type: 'button', className: 'profile-action', onClick: () => openAccountPage('settings', 'personalization') }, 'Personalization'),
                  e('button', { type: 'button', className: 'profile-action', onClick: () => openAccountPage('settings', 'account') }, 'Profile'),
                  e('button', { type: 'button', className: 'profile-action', onClick: () => openAccountPage('settings') }, 'Settings'),
                  e('button', { type: 'button', className: 'profile-action', onClick: () => openAccountPage('help') }, 'Help'),
                  e('button', { type: 'button', className: 'mini-ghost', onClick: signOut }, 'Sign out')
                )
              : null
          )
        )
      )
    ),
    e(
      'section',
      { className: 'mobile-tabbar' },
      e('a', { href: '#builder', className: activeSection === 'builder' ? 'active' : '', onClick: (event) => goToSection('builder', event) }, 'Builder'),
      e('a', { href: '#history', className: activeSection === 'history' ? 'active' : '', onClick: (event) => goToSection('history', event) }, 'Chat history ', e('b', null, chatHistory.length))
    ),
    e(
      'main',
      { className: 'main' },
      e(
        'section',
        { className: 'panel', id: 'builder' },
        e('h2', null, 'What do you want to ask AI?'),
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
                onChange: (event) => update('topic', event.target.value),
                placeholder: 'Example: I am a student. Explain inflation in simple words with examples and a quick memory trick.',
                required: true,
              }),
              e('input', { id: 'mobile-file-input', className: 'file-input', type: 'file', multiple: true, accept: '*/*', onChange: handleAttachmentUpload }),
              e('input', { id: 'mobile-picture-input', className: 'file-input', type: 'file', multiple: true, accept: 'image/*', onChange: handleAttachmentUpload }),
              e('input', { id: 'mobile-doc-input', className: 'file-input', type: 'file', multiple: true, accept: '.pdf,.doc,.docx,.txt,.md,.csv,.json', onChange: handleAttachmentUpload }),
              e(
                'div',
                { className: 'composer-tools left' },
                e('button', { type: 'button', className: 'composer-icon-button', onClick: () => setAttachMenuOpen((value) => !value), 'aria-label': 'Add attachment', 'aria-expanded': attachMenuOpen }, '+'),
                attachMenuOpen
                  ? e(
                      'div',
                      { className: 'attach-menu' },
                      e('button', { type: 'button', onClick: () => openAttachmentPicker('mobile-file-input') }, '📁 Files'),
                      e('button', { type: 'button', onClick: () => openAttachmentPicker('mobile-picture-input') }, '🖼️ Pictures'),
                      e('button', { type: 'button', onClick: () => openAttachmentPicker('mobile-doc-input') }, '📄 Docs')
                    )
                  : null
              ),
              e(
                'div',
                { className: 'composer-tools right' },
                e('button', { type: 'button', className: `composer-icon-button ${listening ? 'active' : ''}`, onClick: toggleVoiceInput, 'aria-label': 'Voice input' }, listening ? '■' : '🎙'),
                e('button', { type: 'submit', className: 'composer-icon-button send-button', disabled: loading, 'aria-label': 'Generate prompt' }, loading ? '…' : '↑')
              )
            )
          ),
          attachments.length
            ? e('div', { className: 'attachment-list' }, attachments.map((file) => e('button', { key: file.id, type: 'button', onClick: () => removeAttachment(file.id), title: 'Remove attachment' }, `${file.name} x`)))
            : null,
          e(
            'div',
            { className: 'grid' },
            e('div', { className: 'field' }, e('label', null, 'AI tool'), e('select', { value: form.tool, onChange: (event) => update('tool', event.target.value) }, aiTools.map(([value, label]) => e('option', { key: value, value }, label)))),
            e('div', { className: 'field' }, e('label', null, 'Mode'), e('select', { value: form.searchMode, onChange: (event) => update('searchMode', event.target.value) }, searchModes.map(([value, label]) => e('option', { key: value, value }, label))))
          ),
          null
        ),
        error && e('p', { className: 'notice error' }, error),
        e(
          'div',
          { className: 'example-grid', style: { marginTop: 12 } },
          examples.map((text) => e('article', { key: text, className: 'card' }, e('p', { className: 'subtle' }, text), e('button', { type: 'button', className: 'ghost', onClick: () => useExample(text) }, 'Use')))
        )
      ),
      e(
        'section',
        { className: 'panel', id: 'results' },
        result
          ? e(
              React.Fragment,
              null,
              e('div', { className: 'panel-header' }, e('div', null, e('h2', null, result.title || 'Generated prompt'), e('p', { className: 'subtle' }, result.suggestedAIMode || 'Ready to copy into your AI tool.')), e('div', { className: 'score' }, result.qualityScore)),
              e('div', { className: 'tabs' }, [['optimizedPrompt', 'Best'], ['shortPrompt', 'Short'], ['advancedPrompt', 'Advanced'], ['trustPrompt', 'Trust Pack']].map(([key, label]) => e('button', { key, type: 'button', className: `tab ${activePrompt === key ? 'active' : ''}`, onClick: () => setActivePrompt(key) }, label))),
              e('div', { className: 'prompt-box' }, promptText),
              e('div', { className: 'actions' }, e('button', { type: 'button', onClick: () => copyText(promptText) }, 'Copy'), copyStatus && e('span', { className: 'subtle' }, copyStatus)),
              result.missingInfoQuestions?.length
                ? e(React.Fragment, null, e('h3', null, 'If you want it even better'), e('ul', { className: 'list' }, result.missingInfoQuestions.map((item) => e('li', { key: item }, item))), e('div', { className: 'field' }, e('textarea', { value: followUpAnswers, onChange: (event) => setFollowUpAnswers(event.target.value), placeholder: 'Answer these here, then refine.' })), e('div', { className: 'actions' }, e('button', { type: 'button', className: 'ghost', onClick: refineWithAnswers }, 'Refine')))
                : null,
              result.verificationPlan?.length ? e(React.Fragment, null, e('h3', null, 'Verification plan'), e('ul', { className: 'list' }, result.verificationPlan.map((item) => e('li', { key: item }, item)))) : null,
              result.redFlags?.length ? e(React.Fragment, null, e('h3', null, 'Red flags'), e('ul', { className: 'list' }, result.redFlags.map((item) => e('li', { key: item }, item)))) : null,
              e('h3', null, 'Quality checklist'),
              e('div', { className: 'checklist' }, Object.entries(result.checklist || {}).map(([key, value]) => e('div', { key, className: `check ${value ? 'good' : ''}` }, `${value ? 'Yes' : 'Needs work'}: ${checklistLabels[key] || key}`)))
            )
          : e('div', { className: 'empty' }, e('h2', null, 'Your AI-ready prompt appears here'))
      ),
      e(
        'section',
        { className: 'panel', id: 'history' },
        e('h2', null, 'Chat history'),
        e(
          'div',
          { className: 'library' },
          chatHistory.length
            ? chatHistory.map((chat) => {
                const latestTurn = chat.turns[chat.turns.length - 1];
                return e(
                  'div',
                  { key: chat.id, className: `card ${chat.id === currentChatId ? 'active' : ''}` },
                  e('h3', null, chat.title),
                  e('p', { className: 'subtle' }, latestTurn?.request || 'PromptPilot chat'),
                  e('small', { className: 'subtle' }, `${chat.turns.length} ${chat.turns.length === 1 ? 'turn' : 'turns'}`),
                  e('div', { className: 'actions' }, e('button', { type: 'button', className: 'ghost', onClick: () => loadChat(chat) }, 'Open'), e('button', { type: 'button', className: 'danger', onClick: () => deleteChat(chat.id) }, 'Delete'))
                );
              })
            : e('div', { className: 'empty' }, 'No chats yet.')
        )
      )
    ),
    e('nav', { className: 'bottom-nav' }, e('a', { href: '#builder', className: activeSection === 'builder' ? 'active' : '', onClick: (event) => goToSection('builder', event) }, 'Ask'), e('a', { href: '#results', className: activeSection === 'results' ? 'active' : '', onClick: (event) => goToSection('results', event) }, 'Result'), e('a', { href: '#history', className: activeSection === 'history' ? 'active' : '', onClick: (event) => goToSection('history', event) }, 'History'))
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(e(App));
