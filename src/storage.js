/**
 * PromptCraft Local Storage & State Management
 */

const STORAGE_KEYS = {
  HISTORY: 'promptcraft_history_v1',
  SETTINGS: 'promptcraft_settings_v1',
  FAVORITES: 'promptcraft_favorites_v1'
};

const DEFAULT_SETTINGS = {
  profileName: 'Jane Doe',
  profileEmail: 'jane.doe@example.com',
  preferredStyle: 'detailed', // 'detailed' | 'concise'
  defaultTargetAi: 'gpt4',
  defaultTone: 'professional',
  autoCopy: false,
  autoExplain: true,
  theme: 'light',
  apiKey: '',
  apiProvider: 'openai',
  rippleSrc: '/hero.jpg',
  rippleBrushSize: 150,
  rippleStrength: 0.1,
  rippleSwirl: 1,
  rippleRings: 4,
  rippleGrayscale: true
};

export const SAMPLE_HISTORY = [
  {
    id: 'hist-1',
    query: 'Wireframe for AI analytics tool DataFlow',
    category: 'writing',
    targetAi: 'gpt4',
    targetAiName: 'ChatGPT (GPT-4)',
    tone: 'professional',
    style: 'detailed',
    generationTime: '1.2s',
    estimatedTokens: 185,
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
    prompt: `Act as an expert UX/UI designer with a specialization in highly converting SaaS landing pages.

I need you to design a comprehensive wireframe structure for a new AI-powered analytics tool named "DataFlow".

Your output must include:
1.  **Hero Section:** A compelling headline emphasizing ease of use and speed, a subheadline, and two distinct Call to Action (CTA) buttons (Primary and Secondary).
2.  **Social Proof:** A section detailing how to incorporate user testimonials or logos of trusted partners.
3.  **Features Grid:** A bento-box style layout highlighting 4 core features, focusing on the benefit rather than just the technical capability.
4.  **Interactive Demo Placeholder:** Describe where and how an interactive preview of the dashboard should sit to maximize engagement.

Tone should be professional, authoritative, yet accessible. Avoid jargon where possible. Present the structure sequentially.`,
    whyItWorks: [
      {
        title: 'Clear Persona Assignment',
        description: 'Starts by assigning an "expert UX/UI designer" role, setting the baseline quality and perspective for the AI.'
      },
      {
        title: 'Structured Output Format',
        description: 'Uses a numbered list to enforce a specific structure, preventing the AI from rambling.'
      },
      {
        title: 'Tone Directives',
        description: 'Explicitly states "professional, authoritative, yet accessible," guiding stylistic nuance.'
      }
    ]
  },
  {
    id: 'hist-2',
    query: 'Python script to scrape weather forecast data with retry logic',
    category: 'coding',
    targetAi: 'claude',
    targetAiName: 'Claude 3.5 Sonnet',
    tone: 'technical',
    style: 'detailed',
    generationTime: '0.9s',
    estimatedTokens: 210,
    timestamp: new Date(Date.now() - 3600000 * 14).toISOString(),
    prompt: `Act as a senior backend Python engineer with deep knowledge of web scraping, asynchronous programming, and resilient API consumption.

TASK:
Write a clean, production-grade Python 3.11+ script to scrape and parse weather forecast data from Open-Meteo or National Weather Service API.

REQUIREMENTS:
1. **HTTP Client & Resilience:** Use \`httpx\` or \`requests\` with an exponential backoff retry mechanism (handling HTTP 429, 500, 502, 503, 504 and network timeouts).
2. **Type Hints & Data Models:** Define Pydantic v2 models or dataclasses for the structured weather forecast (timestamp, temperature, precipitation probability, wind speed, condition).
3. **Error Handling:** Gracefully handle JSON parsing errors, malformed responses, and connection drops with custom exceptions and structured logging.
4. **CLI & Export:** Provide a CLI interface with \`argparse\` to specify city/coordinates and export results to both stdout and a structured JSON/CSV file.
5. **Testing:** Include 2 unit test mocks using \`pytest\` and \`respx\` or \`unittest.mock\`.

OUTPUT FORMAT:
Provide the complete script with docstrings and a runnable snippet demonstrating standard execution.`,
    whyItWorks: [
      {
        title: 'Defensive Architecture',
        description: 'Explicitly requests exponential backoff, status code targeting, and custom exception handling.'
      },
      {
        title: 'Type Safety & Pydantic Contracts',
        description: 'Mandates typed data models to prevent raw messy dictionary manipulations.'
      },
      {
        title: 'Mock Test Inclusions',
        description: 'Ensures the AI writes verification tests alongside production code.'
      }
    ]
  },
  {
    id: 'hist-3',
    query: 'Cyberpunk Tokyo street food vendor at night in rain',
    category: 'image',
    targetAi: 'midjourney',
    targetAiName: 'Midjourney v6',
    tone: 'creative',
    style: 'concise',
    generationTime: '0.6s',
    estimatedTokens: 64,
    timestamp: new Date(Date.now() - 3600000 * 28).toISOString(),
    prompt: `/imagine prompt: neon-lit Tokyo cyberpunk street food vendor in heavy rain, holographic ramen signage glowing purple and indigo, steam rising from boiling broth pots, wet reflective asphalt with chromatic puddle reflections, cinematic 35mm photograph, anamorphic lens flare, shallow depth of field, high contrast volumetric illumination, photorealistic 8k octane render, hyper-detailed textures --ar 16:9 --v 6.0 --style raw`,
    whyItWorks: [
      {
        title: 'Atmospheric Volumetric Lighting',
        description: 'Specifies reflections, steam, and neon color grading for dramatic cinematic depth.'
      },
      {
        title: 'Midjourney v6 Technical Flags',
        description: 'Uses exact --ar 16:9 and --style raw parameters optimized for the latest diffusion engine.'
      }
    ]
  },
  {
    id: 'hist-4',
    query: 'Cold outreach email to SaaS marketing directors',
    category: 'marketing',
    targetAi: 'gpt4',
    targetAiName: 'ChatGPT (GPT-4)',
    tone: 'professional',
    style: 'detailed',
    generationTime: '1.1s',
    estimatedTokens: 140,
    timestamp: new Date(Date.now() - 3600000 * 48).toISOString(),
    prompt: `Act as a B2B SaaS cold outreach specialist and conversion copywriter who achieves a 35%+ open rate and 12%+ reply rate.

TARGET AUDIENCE:
Vice Presidents and Directors of Marketing at mid-market B2B software companies ($10M-$50M ARR).

OBJECTIVE:
Write a 3-part cold email sequence introducing an AI-driven attribution platform that solves multi-touch tracking blind spots.

RULES & CONSTRAINTS:
- Email 1: Max 80 words. Observation + non-salesy question + 1 concrete proof metric.
- Email 2: Follow-up sharing a 1-sentence micro case study.
- Email 3: Polite breakup email with an open-ended resource offer.
- Subject lines: Under 4 words, lowercase, curiosity-inducing (e.g., "quick question re attribution").
- No generic jargon ("hope this finds you well", "synergies", "revolutionary").

FORMAT:
Present each email with its subject line, word count, and psychological rationale.`,
    whyItWorks: [
      {
        title: 'Sequence Framework & Word Caps',
        description: 'Restricts email length to under 80 words to ensure busy executives actually read it.'
      },
      {
        title: 'Subject Line Constraints',
        description: 'Forces lower-case, ultra-short subject lines proven to trigger curiosity.'
      }
    ]
  }
];

export const TEMPLATES_LIBRARY = [
  {
    id: 'tmpl-0',
    title: 'ROSA Medical Assistant Robot Presentation',
    category: 'presentation',
    targetAi: 'gamma',
    description: 'Technical slide deck for surgeons & clinicians detailing the ROSA Knee surgical robot architecture.',
    query: 'Create a PPT about the ROSA medical assistant robot'
  },
  {
    id: 'tmpl-1',
    title: 'Python Real-Time Weather Scraper',
    category: 'coding',
    targetAi: 'claude',
    description: 'Resilient Python script with exponential backoff, Pydantic v2 schemas, and mock pytest unit tests.',
    query: 'Create a Python script that scrapes weather data'
  },
  {
    id: 'tmpl-2',
    title: 'High-Converting Cold Outreach Email',
    category: 'marketing',
    targetAi: 'gpt4',
    description: 'Under 80-word B2B sequence using the PAS framework with low-friction curiosity CTAs.',
    query: 'Write a cold outreach email to SaaS CMOs'
  },
  {
    id: 'tmpl-3',
    title: 'Cyberpunk Photorealistic Midjourney v6',
    category: 'image',
    targetAi: 'midjourney',
    description: '35mm cinematic photograph with volumetric rain, neon reflections, and --v 6.0 raw flags.',
    query: 'Cyberpunk street market in the rain'
  },
  {
    id: 'tmpl-4',
    title: 'AI in Orthopedic Surgery Deep Research',
    category: 'research',
    targetAi: 'gemini',
    description: 'Rigorous analytical assessment of clinical AI adoption, kinematic accuracy, and evidence gaps.',
    query: 'Analyze the current applications of AI in orthopedic surgery'
  },
  {
    id: 'tmpl-5',
    title: 'Professional Extension Request Email',
    category: 'writing',
    targetAi: 'gpt4',
    description: 'Respectful, concise academic email requesting a deadline extension with a proposed submission date.',
    query: 'Write a professional email asking my professor for an extension'
  },
  {
    id: 'tmpl-6',
    title: 'Customer Retention & Churn EDA Pipeline',
    category: 'data',
    targetAi: 'gpt4',
    description: 'SQL aggregations and Pandas statistical analysis identifying high-risk churn indicators.',
    query: 'Perform customer churn and cohort retention data analysis for a subscription platform'
  }
];

export function getSettings() {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!data) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
  } catch (e) {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save settings to localStorage', e);
  }
}

export function getHistory() {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (!data) {
      // Initialize with sample history
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(SAMPLE_HISTORY));
      return SAMPLE_HISTORY;
    }
    return JSON.parse(data);
  } catch (e) {
    return SAMPLE_HISTORY;
  }
}

export function addHistoryItem(item) {
  try {
    const current = getHistory();
    const newItem = {
      ...item,
      id: 'hist-' + Date.now(),
      isFavorite: false
    };
    const updated = [newItem, ...current.filter(i => i.query !== item.query || i.timestamp !== item.timestamp)].slice(0, 50);
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(updated));
    return updated;
  } catch (e) {
    console.error('Failed to add history item', e);
    return [];
  }
}

export function toggleFavorite(id) {
  try {
    const current = getHistory();
    const updated = current.map(item => {
      if (item.id === id) {
        return { ...item, isFavorite: !item.isFavorite };
      }
      return item;
    });
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(updated));
    return updated;
  } catch (e) {
    return getHistory();
  }
}

export function deleteHistoryItem(id) {
  try {
    const current = getHistory();
    const updated = current.filter(item => item.id !== id);
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(updated));
    return updated;
  } catch (e) {
    return getHistory();
  }
}

export function clearAllHistory() {
  try {
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify([]));
  } catch (e) {
    console.error(e);
  }
}
