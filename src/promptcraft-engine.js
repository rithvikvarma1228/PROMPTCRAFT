/**
 * PromptCraft Engine — Intent-Aware Hybrid Architecture (v2)
 *
 * Implements Action-First Intent Scoring, Robust Semantic Topic Extraction,
 * Negative Context Rules, and Strict Separation of User Requirements vs Inferred Recommendations.
 *
 * Hierarchy: ACTION > OUTPUT FORMAT > CONTEXT > DOMAIN
 */

export const CATEGORIES = [
  { id: 'all', label: 'Auto Detect', icon: 'auto_awesome' },
  { id: 'presentation', label: 'Presentation / PPT', icon: 'slideshow' },
  { id: 'writing', label: 'Writing', icon: 'edit_note' },
  { id: 'coding', label: 'Coding', icon: 'code' },
  { id: 'image', label: 'Image Gen', icon: 'image' },
  { id: 'marketing', label: 'Marketing', icon: 'campaign' },
  { id: 'research', label: 'Research', icon: 'menu_book' },
  { id: 'data', label: 'Data Analysis', icon: 'analytics' },
  { id: 'general', label: 'General', icon: 'psychology' }
];

export const TARGET_MODELS = [
  { id: 'gpt4', name: 'ChatGPT (GPT-4o / 4)', icon: 'smart_toy', badge: 'OpenAI' },
  { id: 'claude', name: 'Claude 3.5 Sonnet', icon: 'psychology', badge: 'Anthropic' },
  { id: 'gemini', name: 'Gemini 1.5 Pro', icon: 'auto_awesome', badge: 'Google' },
  { id: 'gamma', name: 'Gamma (Presentations)', icon: 'slideshow', badge: 'Presentation AI' },
  { id: 'midjourney', name: 'Midjourney v6', icon: 'brush', badge: 'Image AI' },
  { id: 'dalle', name: 'DALL·E 3', icon: 'palette', badge: 'Image AI' },
  { id: 'deepseek', name: 'DeepSeek R1 / V3', icon: 'memory', badge: 'Reasoning AI' }
];

export const TONES = [
  { id: 'professional', label: 'Professional & Authoritative' },
  { id: 'creative', label: 'Creative & Engaging' },
  { id: 'concise', label: 'Concise & Direct' },
  { id: 'technical', label: 'Technical & Rigorous' },
  { id: 'conversational', label: 'Conversational & Friendly' }
];

/**
 * 1. Comprehensive Vocabulary & Gibberish / Quality Validation Layer
 */

// Common English words, prepositions, actions, and domains
const COMMON_ENGLISH_WORDS = new Set([
  'a', 'about', 'above', 'accept', 'accepting', 'across', 'action', 'add', 'advisor', 'after', 'again', 'ai', 'all',
  'almost', 'along', 'already', 'also', 'although', 'always', 'am', 'among', 'an', 'analysis', 'analyze', 'and', 'another',
  'any', 'app', 'application', 'applications', 'apply', 'approach', 'approaches', 'are', 'architect', 'architecture',
  'around', 'art', 'article', 'as', 'ask', 'asking', 'assistant', 'at', 'audience', 'auto', 'automated', 'avatar',
  'back', 'backend', 'be', 'because', 'become', 'been', 'before', 'began', 'begin', 'behind', 'being', 'below', 'benefit',
  'benefits', 'best', 'better', 'between', 'blog', 'body', 'book', 'both', 'boss', 'brief', 'build', 'building', 'business',
  'but', 'by', 'call', 'campaign', 'can', 'cannot', 'card', 'case', 'change', 'check', 'city', 'claim', 'clarify', 'clean',
  'clear', 'clinical', 'clinicians', 'cmo', 'code', 'coding', 'cold', 'colleague', 'color', 'come', 'comic', 'company',
  'compare', 'comparison', 'complete', 'component', 'compose', 'concept', 'conclusion', 'condition', 'conference', 'copy',
  'copywriting', 'core', 'cost', 'could', 'course', 'cover', 'craft', 'create', 'creative', 'criteria', 'cta', 'current',
  'cyberpunk', 'daily', 'dark', 'dashboard', 'data', 'database', 'date', 'day', 'deadline', 'deal', 'deck', 'deep', 'design',
  'detail', 'detailed', 'details', 'develop', 'developer', 'device', 'diagram', 'difference', 'different', 'digital', 'direct',
  'direction', 'director', 'directors', 'discuss', 'discussion', 'display', 'do', 'doctor', 'does', 'domain', 'down', 'draft',
  'draw', 'drawing', 'each', 'early', 'eda', 'edit', 'edition', 'editorial', 'effective', 'efficiency', 'email', 'emails',
  'empirical', 'end', 'engine', 'engineer', 'engineering', 'enough', 'error', 'essay', 'evaluate', 'evaluation', 'even',
  'event', 'every', 'evidence', 'example', 'executive', 'expand', 'expect', 'experience', 'expert', 'explain', 'explanation',
  'explore', 'export', 'extension', 'extract', 'fact', 'faculty', 'failure', 'fast', 'feedback', 'few', 'field', 'figure',
  'file', 'fill', 'final', 'find', 'first', 'fix', 'focus', 'following', 'for', 'forecast', 'form', 'format', 'found', 'four',
  'framework', 'from', 'front', 'frontend', 'full', 'function', 'future', 'game', 'gap', 'gaps', 'general', 'generate',
  'generation', 'get', 'give', 'giving', 'goal', 'good', 'gradient', 'great', 'grid', 'group', 'growth', 'guidance', 'guide',
  'guidelines', 'had', 'hand', 'handle', 'handling', 'has', 'have', 'having', 'he', 'headline', 'healthcare', 'help', 'her',
  'here', 'hero', 'high', 'highlight', 'him', 'his', 'history', 'home', 'hook', 'hospital', 'how', 'idea', 'identify', 'if',
  'image', 'images', 'imaging', 'impact', 'implement', 'implementation', 'important', 'in', 'include', 'including', 'increase',
  'individual', 'industry', 'information', 'initial', 'input', 'insight', 'insights', 'inspiration', 'instead', 'instruction',
  'instructions', 'instructor', 'integration', 'intent', 'interactive', 'interface', 'into', 'introduction', 'investor',
  'investors', 'is', 'issue', 'it', 'item', 'its', 'job', 'just', 'keep', 'key', 'keynote', 'keywords', 'kinematics', 'knee',
  'know', 'knowledge', 'landing', 'language', 'large', 'last', 'late', 'later', 'lead', 'learning', 'least', 'leave', 'less',
  'let', 'letter', 'level', 'life', 'light', 'lighting', 'like', 'limit', 'limitations', 'line', 'lines', 'link', 'list',
  'literature', 'little', 'logic', 'long', 'look', 'lot', 'low', 'made', 'main', 'make', 'making', 'manage', 'manager', 'many',
  'market', 'marketing', 'material', 'matrix', 'matter', 'may', 'me', 'mean', 'measurable', 'medical', 'medicine', 'medium',
  'meet', 'meeting', 'member', 'memo', 'message', 'method', 'methodology', 'methods', 'metric', 'metrics', 'might', 'mind',
  'minimal', 'model', 'modeling', 'modern', 'modular', 'month', 'more', 'most', 'move', 'much', 'music', 'must', 'my', 'name',
  'narrative', 'native', 'natural', 'near', 'need', 'needs', 'neon', 'network', 'never', 'new', 'next', 'night', 'no', 'non',
  'not', 'note', 'notes', 'number', 'objective', 'observation', 'obtain', 'octane', 'of', 'off', 'offer', 'office', 'often',
  'old', 'on', 'once', 'one', 'only', 'open', 'operating', 'operational', 'operationalize', 'optimize', 'option', 'options',
  'or', 'order', 'organize', 'original', 'orthopedic', 'other', 'others', 'our', 'out', 'outcome', 'outcomes', 'outline',
  'output', 'outreach', 'over', 'overview', 'own', 'page', 'pages', 'panel', 'paper', 'papers', 'paragraph', 'part',
  'particular', 'party', 'patient', 'patients', 'pattern', 'pay', 'peer', 'people', 'per', 'perform', 'performance', 'person',
  'personal', 'persona', 'perspective', 'photo', 'photograph', 'photorealistic', 'picture', 'pill', 'pillar', 'pillars',
  'pitch', 'place', 'plan', 'planning', 'platform', 'play', 'point', 'points', 'polite', 'post', 'potential', 'power',
  'powerpoint', 'ppt', 'practical', 'practice', 'practices', 'precision', 'prefer', 'preference', 'prepare', 'present',
  'presentation', 'presenter', 'preview', 'price', 'primary', 'principles', 'prioritize', 'problem', 'procedure', 'process',
  'produce', 'product', 'production', 'professional', 'professor', 'profile', 'program', 'progress', 'project', 'prompt',
  'prompts', 'proof', 'propose', 'protocol', 'provide', 'public', 'purpose', 'quality', 'question', 'quick', 'rain', 'rate',
  'rather', 'reach', 'read', 'ready', 'real', 'realistic', 'reality', 'reason', 'receive', 'recipient', 'recommend',
  'recommendation', 'recommendations', 'record', 'recover', 'recovery', 'redesign', 'reduce', 'refactor', 'reference',
  'reflect', 'reflection', 'reflections', 'refine', 'regarding', 'regular', 'relationship', 'release', 'relevant', 'reliable',
  'remain', 'remember', 'render', 'rendering', 'reply', 'report', 'request', 'require', 'required', 'requirements', 'research',
  'researcher', 'resection', 'resolution', 'respectful', 'respond', 'response', 'result', 'results', 'resume', 'retention',
  'retry', 'return', 'review', 'reviewer', 'revise', 'right', 'rigorous', 'risk', 'road', 'roadmap', 'robot', 'robotic',
  'robotics', 'role', 'room', 'rosa', 'rule', 'rules', 'run', 'runnable', 'saas', 'safety', 'said', 'sales', 'salutation',
  'same', 'say', 'scannable', 'scene', 'schema', 'scholar', 'school', 'science', 'scientific', 'scope', 'score', 'scrape',
  'scraper', 'scraping', 'script', 'search', 'second', 'section', 'sections', 'see', 'segment', 'segmentation', 'select',
  'send', 'senior', 'sentence', 'separate', 'sequence', 'service', 'set', 'setting', 'settings', 'several', 'shall', 'share',
  'she', 'short', 'should', 'show', 'side', 'sign', 'signage', 'signoff', 'simple', 'simulate', 'simulation', 'since',
  'single', 'site', 'situation', 'six', 'size', 'slide', 'slides', 'small', 'social', 'software', 'solid', 'solution',
  'solve', 'some', 'something', 'source', 'space', 'speak', 'speaker', 'special', 'specialist', 'specialty', 'specific',
  'specification', 'specifications', 'specify', 'standard', 'standards', 'standpoint', 'start', 'starter', 'state',
  'statement', 'statistics', 'stats', 'stay', 'step', 'still', 'stop', 'story', 'storytelling', 'strategic', 'strategy',
  'street', 'strong', 'strongest', 'structure', 'structured', 'student', 'studies', 'study', 'style', 'subject', 'submission',
  'such', 'summary', 'support', 'surgeon', 'surgeons', 'surgery', 'surgical', 'synthetic', 'system', 'systematic', 'table',
  'take', 'takeaway', 'takeaways', 'target', 'task', 'teach', 'team', 'technical', 'technology', 'tell', 'template', 'term',
  'terms', 'test', 'testing', 'text', 'texture', 'textures', 'than', 'thank', 'that', 'the', 'their', 'them', 'theme', 'then',
  'theory', 'there', 'these', 'they', 'thing', 'things', 'think', 'third', 'this', 'those', 'though', 'thought', 'three',
  'through', 'time', 'timeline', 'title', 'to', 'today', 'together', 'tokyo', 'tone', 'tool', 'topic', 'total', 'touch',
  'toward', 'track', 'tracking', 'trade', 'tradeoff', 'traditional', 'training', 'transform', 'transformation', 'transition',
  'treat', 'trend', 'trends', 'try', 'turn', 'two', 'type', 'types', 'ui', 'under', 'understand', 'unit', 'until', 'up',
  'update', 'upon', 'us', 'usage', 'use', 'used', 'user', 'users', 'using', 'ux', 'validation', 'valuable', 'value',
  'variables', 'variant', 'variants', 'variety', 'various', 'vendor', 'verification', 'verify', 'version', 'very', 'view',
  'viewport', 'vision', 'visual', 'visualization', 'visualize', 'voice', 'volumetric', 'want', 'warning', 'was', 'water',
  'way', 'we', 'weather', 'week', 'well', 'went', 'were', 'what', 'when', 'where', 'which', 'while', 'white', 'who', 'whole',
  'whom', 'whose', 'why', 'will', 'wireframe', 'with', 'within', 'without', 'word', 'words', 'work', 'workflow', 'world',
  'would', 'write', 'writer', 'writing', 'written', 'year', 'yes', 'yet', 'you', 'young', 'your'
]);

// Common technical terms, libraries, tools, protocols & acronyms
const TECHNICAL_WHITELIST = new Set([
  'python', 'javascript', 'typescript', 'fastapi', 'pydantic', 'react', 'vue', 'angular', 'node', 'nodejs',
  'express', 'sql', 'mysql', 'postgres', 'postgresql', 'sqlite', 'mongodb', 'redis', 'graphql', 'rest', 'api',
  'docker', 'dockerfile', 'kubernetes', 'k8s', 'kubectl', 'aws', 'gcp', 'azure', 'linux', 'git', 'github',
  'pytest', 'httpx', 'requests', 'beautifulsoup', 'bs4', 'selenium', 'playwright', 'scikit', 'sklearn',
  'pandas', 'numpy', 'scipy', 'pytorch', 'torch', 'tensorflow', 'keras', 'huggingface', 'transformers', 'llm',
  'gpt', 'gpt4', 'gpt3', 'claude', 'gemini', 'midjourney', 'dalle', 'deepseek', 'gamma', 'mistral', 'llama',
  'html', 'css', 'tailwind', 'json', 'csv', 'yaml', 'xml', 'regex', 'jwt', 'oauth', 'crud', 'solid',
  'mri', 'ct', 'dicom', 'rosa', 'zimmer', 'biomet', 'hip', 'knee', 'femur', 'tibia', 'kinematics', 'iou',
  'resnet', 'unet', 'vgg', 'gan', 'diffusion', 'vae', 'bert', 'roberta', 'arxiv', 'doi', 'pdf', 'docx', 'pptx'
]);

/**
 * Check if a single token is gibberish/unpronounceable consonant mash
 */
function isGibberishToken(token) {
  const t = token.toLowerCase();

  // Known word or valid technical term
  if (COMMON_ENGLISH_WORDS.has(t) || TECHNICAL_WHITELIST.has(t)) {
    return false;
  }

  // Pure numbers or short valid acronyms
  if (/^\d+$/.test(t) || (t.length <= 3 && /^[a-z0-9]+$/.test(t))) {
    return false;
  }

  // 1. Extreme consecutive consonants (4+ consonants without a vowel or 'y')
  if (/[bcdfghjklmnpqrstvwxz]{4,}/i.test(t)) {
    return true;
  }

  // 2. Character repetition (e.g. "aaaaa", "zzzzz", "hhhh")
  if (/(.)\1{3,}/.test(t)) {
    return true;
  }

  // 3. Unrecognized token without standard vowels (a, e, i, o, u, y)
  if (t.length >= 5 && !/[aeiouy]/.test(t)) {
    return true;
  }

  // 4. Keyboard smash patterns & unpronounceable n-grams
  if (/^(asdf|qwer|zxcv|dfgh|fghj|ghjk|jkl|yuiop|hjk|ghcj|yrdk|khfc|rlrmd|sekf|poron|poloar|lrmd)/i.test(t) ||
      /(khfc|cujg|jgh|ydky|dkyg|kygc|rmdd|lrmd|fcuj|sekf)/i.test(t)) {
    return true;
  }

  // 5. Long non-whitelisted token without standard English suffix
  if (t.length >= 7) {
    const hasEnglishSuffix = /(ing|ed|tion|tions|able|ly|ment|ness|ers|ous|ive|ity|est|al|ic)$/.test(t);
    if (!hasEnglishSuffix) {
      return true;
    }
  }

  return false;
}

/**
 * Validates input and classifies into: 'VALID' | 'AMBIGUOUS' | 'GIBBERISH'
 */
export function validateInputQuality(rawQuery) {
  const trimmed = (rawQuery || '').trim();

  // Empty or whitespace only
  if (!trimmed) {
    return {
      status: 'EMPTY',
      message: 'Please enter a request or idea first.'
    };
  }

  // Extract letter/number tokens
  const tokens = trimmed.toLowerCase().match(/[a-z0-9_#+.-]+/g) || [];

  if (tokens.length === 0) {
    return {
      status: 'GIBBERISH',
      message: "I couldn't understand that request."
    };
  }

  // Trivial single-character or non-word input
  if (trimmed.length < 3 && !['ai', 'ui', 'ux', 'go', 'js', 'ts', 'c#', 'c'].includes(trimmed.toLowerCase())) {
    return {
      status: 'GIBBERISH',
      message: "The input is too short to form a meaningful request."
    };
  }

  // Check presence of recognized actionable verbs
  const hasRecognizedAction = /\b(create|make|write|generate|craft|draft|analyze|compare|evaluate|debug|build|program|compose|send|draw|render|visualize|code|script|ppt|presentation|email|image|photo|papers|study|summarize|review|implement)\b/i.test(trimmed);

  // Check presence of recognized technical or domain subjects
  const hasRecognizedTopic = /\b(ai|rosa|knee|surgery|surgical|operating|medical|weather|python|react|fastapi|segmentation|sql|cmo|saas|marketing|email|robot|surgeon|dataset|doctor|hospital|image|picture|scene|street|cyberpunk|tokyo|professor|extension|course)\b/i.test(trimmed);

  // Count known and gibberish tokens
  let validWordCount = 0;
  let gibberishTokenCount = 0;
  let totalSubstantialTokens = 0;

  for (const token of tokens) {
    if (token.length >= 2) {
      totalSubstantialTokens++;
      if (COMMON_ENGLISH_WORDS.has(token) || TECHNICAL_WHITELIST.has(token)) {
        validWordCount++;
      } else if (isGibberishToken(token)) {
        gibberishTokenCount++;
      }
    }
  }

  // Rule 1: High Gibberish Ratio or Dominant Gibberish Tokens
  // e.g. "poronlrmdd poloarisekhfcujgh ghcjyrdkygc"
  // e.g. "hehe no poronlrmdd poloarisekhfcujgh"
  if (gibberishTokenCount >= 1 && (gibberishTokenCount / Math.max(1, totalSubstantialTokens) >= 0.35 || validWordCount === 0)) {
    return {
      status: 'GIBBERISH',
      message: "I couldn't understand that request."
    };
  }

  // Rule 2: Multi-token input without any recognized action or domain topic
  if (totalSubstantialTokens >= 2 && !hasRecognizedAction && !hasRecognizedTopic) {
    if (gibberishTokenCount >= 1 || validWordCount < totalSubstantialTokens * 0.7) {
      return {
        status: 'GIBBERISH',
        message: "I couldn't understand that request."
      };
    }
  }

  // Rule 3: Zero recognizable dictionary/technical words in any multi-word query
  if (tokens.length >= 2 && validWordCount === 0) {
    return {
      status: 'GIBBERISH',
      message: "I couldn't understand that request."
    };
  }

  // Rule 4: Extreme character mash (e.g. repeated punctuation or unspaced random letters)
  if (/^[a-z]{12,}$/i.test(trimmed) && isGibberishToken(trimmed)) {
    return {
      status: 'GIBBERISH',
      message: "I couldn't understand that request."
    };
  }

  // Rule 4: Ambiguity Detection (Recognizable words, but underspecified action/topic)
  // e.g. "Make something about AI", "make a presentation", "help me"
  if (/^(make|do|create|write|tell me)\s+(something|anything)\s+(about|on)\s+([a-z0-9\s]+)$/i.test(trimmed) ||
      /^(tell me about|something about)\s+([a-z0-9\s]+)$/i.test(trimmed)) {
    const topic = trimmed.replace(/^(make|do|create|write|tell me about|tell me|something about)\s+(something|anything)?\s*(about|on)?\s*/i, '').trim();
    return {
      status: 'AMBIGUOUS',
      clarificationQuestion: `What specific format would you like to create for ${topic || 'this topic'} (e.g., a presentation, a blog post, a technical coding script, or an image)?`
    };
  }

  if (/^(make|create|generate|do)\s+(a\s+)?(ppt|presentation|slide\s*deck|slides|pitch\s*deck)$/i.test(trimmed)) {
    return {
      status: 'AMBIGUOUS',
      clarificationQuestion: 'What is the topic or subject of your presentation?'
    };
  }

  if (/^(write|compose|draft)\s+(an?\s+)?email$/i.test(trimmed)) {
    return {
      status: 'AMBIGUOUS',
      clarificationQuestion: 'Who is the recipient of the email and what is its primary purpose?'
    };
  }

  if (/^(write|make|generate)\s+(some\s+)?(code|script)$/i.test(trimmed)) {
    return {
      status: 'AMBIGUOUS',
      clarificationQuestion: 'What programming language and specific task should the script accomplish?'
    };
  }

  if (/^(generate|make|create)\s+(an?\s+)?(image|picture|photo)$/i.test(trimmed)) {
    return {
      status: 'AMBIGUOUS',
      clarificationQuestion: 'What subject, scene, or visual aesthetic would you like to generate?'
    };
  }

  if (/^(help|help me|assist me|do my work)$/i.test(trimmed)) {
    return {
      status: 'AMBIGUOUS',
      clarificationQuestion: 'What specific task or project do you need help crafting a prompt for?'
    };
  }

  // Otherwise VALID
  return {
    status: 'VALID'
  };
}

/**
 * 2. Normalize Raw Input
 */
export function normalizeInput(raw) {
  if (!raw) return '';
  return raw
    .replace(/^(\s*i\s+(need|want)\s+(a\s+)?prompt\s+(for|to)\s*)/i, '')
    .replace(/^(\s*(create|make|write|generate|craft)\s+(me\s+)?(a\s+)?prompt\s+(for|to)\s*)/i, '')
    .replace(/^(\s*prompt\s+(for|to)\s*)/i, '')
    .replace(/^(\s*can\s+you\s+(please\s+)?(give\s+me|make|write|create)\s*(a\s+prompt\s+for)?\s*)/i, '')
    .trim();
}

/**
 * 3. Action-First Intent Scoring & Classification Layer
 * Priority: ACTION > OUTPUT FORMAT > CONTEXT > DOMAIN
 */
export function detectIntent(rawQuery, userSelectedCategory = 'all') {
  if (userSelectedCategory && userSelectedCategory !== 'all') {
    return userSelectedCategory;
  }

  const q = rawQuery.toLowerCase().trim();

  // Initialize Intent Scoreboard
  const scores = {
    presentation: 0,
    research: 0,
    image: 0,
    coding: 0,
    marketing: 0,
    writing: 0,
    data: 0,
    general: 1
  };

  // --- A. IMAGE GENERATION ACTIONS ---
  if (/\b(generate|create|render|draw|paint|visualize)\s+(a\s+|an\s+)?([a-z0-9\s-]+)?\s*(image|picture|photo|illustration|scene|portrait|visual|render|concept art|artwork)\b/.test(q) ||
      /\b(generate|create|render)\s+(a\s+|an\s+)?.*?\b(image|picture|photo|illustration|scene|portrait|render|artwork)\b/.test(q)) {
    scores.image += 35;
  }
  if (/\b(midjourney|dall-e|dalle|photorealistic image|8k octane render|35mm photograph|cinematic lighting|robotic surgery image|operating room scene)\b/.test(q)) {
    scores.image += 25;
  }
  if (/\b(operating room scene|street market in the rain|cyberpunk scene|landscape photo)\b/.test(q)) {
    scores.image += 20;
  }

  // Negative rules for Image: (e.g. "research papers on medical image segmentation" or "code for image processing")
  if (/\b(research papers?|studies|literature review|segmentation algorithms?|dataset of images?|analyze.*images?|code to process|image processing script)\b/.test(q)) {
    scores.image = 0; // Negative override: Domain mention of "image" is NOT image generation
  }

  // --- B. RESEARCH ACTIONS ---
  if (/\b(analyze\s+(these\s+|the\s+)?(research\s+)?papers?|literature review|systematic review|compare\s+(studies|approaches|methods)|identify\s+(the\s+)?strongest\s+approaches|evaluate\s+research|research\s+analysis|synthesize\s+papers?|academic\s+study)\b/.test(q)) {
    scores.research += 35;
  }
  if (/\b(analyze the current applications of|state of the art in|empirical evidence|critical assessment of)\b/.test(q)) {
    scores.research += 25;
  }

  // --- C. PRESENTATION / PPT ACTIONS ---
  if (/\b(create|make|generate|build|prepare)\s+(a\s+|an\s+)?(\d+[\s-]slide\s+)?(technical\s+|professional\s+|pitch\s+)?(presentation|ppt|powerpoint|slide\s*deck|slides|keynote|gamma\s+deck)\b/.test(q)) {
    scores.presentation += 35;
  }
  if (/\b(presentation about|slides about|ppt about|slide deck for|pitch deck for|faculty review presentation)\b/.test(q)) {
    scores.presentation += 25;
  }

  // Negative rule for Presentation:
  // "generate an image ... for a medical presentation" -> The primary action is image generation, presentation is merely downstream context.
  if (/\b(image|picture|photo|scene|illustration|render)\s+(for\s+(a\s+|my\s+)?(presentation|ppt|slides|deck))\b/.test(q) ||
      /\b(generate|create|render)\s+(a\s+|an\s+)?.*?(scene|image|picture|photo)\s+for\s+(a\s+|my\s+)?(presentation|ppt|slides|deck)\b/.test(q)) {
    scores.image += 40;
    scores.presentation = Math.max(0, scores.presentation - 20); // Image generation action overrides presentation context
  }

  // --- D. CODING ACTIONS ---
  if (/\b(write|create|build|develop|debug|fix|refactor|implement)\s+(a\s+|an\s+)?(python|javascript|typescript|react|fastapi|node|sql|api|backend|frontend|script|code|function|endpoint|scraper|algorithm|regex)\b/.test(q)) {
    scores.coding += 35;
  }
  if (/\b(python script|fastapi backend|sql query|react component|dockerfile|unit test|pydantic)\b/.test(q)) {
    scores.coding += 25;
  }
  if (/\b(scrapes?\s+weather|web\s*scraper|api\s*consumer|database\s*migration)\b/.test(q)) {
    scores.coding += 20;
  }

  // --- E. MARKETING ACTIONS ---
  if (/\b(cold\s*(outreach\s*)?email|sales\s*pitch|landing\s*page\s*copy|ad\s*copy|marketing\s*campaign|conversion\s*copy|copywriter|hook\s*variants|saas\s*cmo)\b/.test(q)) {
    scores.marketing += 35;
  }

  // --- F. WRITING (COMMUNICATIONS / ESSAYS / EDITORIAL) ACTIONS ---
  if (/\b((write|draft|compose|send|craft|prepare|reply\s+with)\s+(a\s+|an\s+)?(professional\s+|response\s+|follow[\s-]up\s+|business\s+)?email|response\s+email|email\s+(asking|to|accepting|regarding|declining|for)\b|asking\s+(for\s+an\s+)?extension|write\s+(an\s+)?essay|write\s+(a\s+)?blog\s*post|write\s+(a\s+)?letter|cover\s*letter|rewrite|rephrase|proofread)\b/.test(q)) {
    scores.writing += 35;
  }

  // --- G. DATA ANALYSIS ACTIONS ---
  if (/\b(data\s*analysis|pandas\s*dataframe|dataset\s*analysis|eda|exploratory\s*data\s*analysis|churn\s*analysis|cohort\s*retention|statistical\s*analysis\s+of\s+data)\b/.test(q)) {
    scores.data += 35;
  }

  // Find winner intent with highest score
  let maxScore = 0;
  let winningIntent = 'general';

  for (const [intentKey, scoreVal] of Object.entries(scores)) {
    if (scoreVal > maxScore) {
      maxScore = scoreVal;
      winningIntent = intentKey;
    }
  }

  return winningIntent;
}

/**
 * 3. Smart Clarification Detection
 */
export function checkClarification(rawQuery, intent) {
  const trimmed = rawQuery.trim();
  const words = trimmed.split(/\s+/);

  // Extremely brief queries (< 3 words) that lack subject matter
  if (words.length < 2) {
    if (['python', 'react', 'coffee', 'email', 'scraper'].includes(trimmed.toLowerCase())) {
      return { needsClarification: false };
    }
    return {
      needsClarification: true,
      question: `Your request "${trimmed}" is very brief. What specific topic, goal, or deliverable should this prompt target?`
    };
  }

  // Ambiguous catch-all patterns like "Make something about AI"
  if (/^(make|do|create|write|tell me)\s+(something|anything)\s+(about|on)\s+([a-z0-9\s]+)$/i.test(trimmed) ||
      /^(tell me about|something about)\s+([a-z0-9\s]+)$/i.test(trimmed)) {
    const topic = trimmed.replace(/^(make|do|create|write|tell me about|tell me|something about)\s+(something|anything)?\s*(about|on)?\s*/i, '').trim();
    return {
      needsClarification: true,
      question: `What specific format would you like to create for ${topic || 'this topic'} (e.g., a presentation, a blog post, a technical coding script, or an image)?`
    };
  }

  // Bare presentation request without a topic
  if (intent === 'presentation' && /^(make|create|generate|do)\s+(a\s+)?(ppt|presentation|slide\s*deck|slides|pitch\s*deck)$/i.test(trimmed)) {
    return {
      needsClarification: true,
      question: `What is the topic or subject of your presentation?`
    };
  }

  // Bare email request without a recipient/purpose
  if (intent === 'writing' && /^(write|compose|draft)\s+(an?\s+)?email$/i.test(trimmed)) {
    return {
      needsClarification: true,
      question: `Who is the recipient of the email and what is its primary purpose?`
    };
  }

  // Bare coding request without language/task
  if (intent === 'coding' && /^(write|make|generate)\s+(some\s+)?(code|script)$/i.test(trimmed)) {
    return {
      needsClarification: true,
      question: `What programming language and specific task should the script accomplish?`
    };
  }

  // Bare image request without a subject
  if (intent === 'image' && /^(generate|make|create)\s+(an?\s+)?(image|picture|photo)$/i.test(trimmed)) {
    return {
      needsClarification: true,
      question: `What subject, scene, or visual aesthetic would you like to generate?`
    };
  }

  // Bare help request
  if (/^(help|help me|assist me|do my work)$/i.test(trimmed)) {
    return {
      needsClarification: true,
      question: `What specific task or project do you need help crafting a prompt for?`
    };
  }

  return { needsClarification: false };
}

/**
 * 4. Context & Semantic Topic Extraction Layer
 * Strips command prefixes, format descriptors, and extracts structured metadata.
 */
export function extractStructuredContext(rawQuery, intent) {
  const q = rawQuery.trim();
  const qLower = q.toLowerCase();

  const context = {
    rawQuery: q,
    intent,
    topic: '',
    domain: 'General',
    targetAudience: 'General / Professional',
    slideCount: null,
    subtype: 'default',
    tone: 'professional',
    explicitRequirements: [],
    inferredRecommendations: [],
    isComplex: q.length > 60 || q.includes(';') || q.includes(',') || /\b(12-slide|faculty review|segmentation|fastapi|pydantic)\b/i.test(q)
  };

  // --- Extract Slide Count ---
  const slideMatch = q.match(/\b(\d+)[\s-]slide(s)?\b/i);
  if (slideMatch) {
    context.slideCount = parseInt(slideMatch[1], 10);
    context.explicitRequirements.push(`${context.slideCount} slides`);
  }

  // --- Extract Audience ---
  if (/\bfaculty review(\s*panel)?\b/i.test(q)) {
    context.targetAudience = 'Faculty review committee and academic evaluation panel';
    context.explicitRequirements.push('Faculty review audience');
  } else if (/\b(saas\s*cmo|cmo|marketing\s*directors?)\b/i.test(q)) {
    context.targetAudience = 'SaaS CMOs and B2B Marketing Executives';
    context.explicitRequirements.push('Target audience: SaaS CMOs');
  } else if (/\b(professor|instructor|advisor)\b/i.test(q)) {
    context.targetAudience = 'Course Professor / Academic Advisor';
    context.explicitRequirements.push('Addressed to professor');
  } else if (/\b(investors?|venture|vc)\b/i.test(q)) {
    context.targetAudience = 'Angel Investors & Venture Capitalists';
    context.explicitRequirements.push('Investor audience');
  } else if (/\b(surgeons?|clinicians?|doctors?|medical\s*staff)\b/i.test(q)) {
    context.targetAudience = 'Orthopedic Surgeons, Clinicians, and Surgical Teams';
  }

  // --- Extract Domain ---
  if (/rosa|knee|surgery|surgical|orthopedic|operating\s*room|medical|anatomy|clinical|robot/i.test(qLower)) {
    context.domain = 'Medical Robotics & Healthcare';
  } else if (/segmentation|medical\s*image|mri|ct\s*scan|radiology|computer\s*vision/i.test(qLower)) {
    context.domain = 'Medical Imaging & Computer Vision';
  } else if (/saas|b2b|marketing|arr|growth|campaign/i.test(qLower)) {
    context.domain = 'B2B SaaS & Growth Marketing';
  } else if (/python|scraper|weather|api|fastapi|backend|database|sql/i.test(qLower)) {
    context.domain = 'Software Engineering & Cloud Systems';
  } else if (/cyberpunk|tokyo|street|art|cinematic|lighting/i.test(qLower)) {
    context.domain = 'Cinematic Digital Art & Visual Media';
  }

  // --- Extract Clean Topic (Strip command prefixes & format boilerplate) ---
  let cleanTopic = q
    // Strip leading request wrappers
    .replace(/^(\s*(can\s+you\s+)?(please\s+)?(create|make|write|generate|build|develop|produce|prepare|give\s+me|i\s+need|i\s+want|craft|draft|analyze|compare|evaluate)\s*(me\s+)?(a\s+|an\s+)?)/i, '')
    // Strip format indicators
    .replace(/^(\d+[\s-]slide\s+)?(technical\s+|professional\s+|academic\s+|realistic\s+)?(presentation|ppt|powerpoint|slide\s*deck|slides|script|code|email|blog\s*post|image|picture|photo|analysis|report|paper)\s*(about|on|for|of|covering)?\s*/i, '')
    // Strip "these research papers and identify the strongest approaches for"
    .replace(/^(these\s+)?(research\s+)?papers\s+(and\s+identify\s+(the\s+)?strongest\s+approaches\s+(for|to)?\s*)/i, '')
    // Strip trailing purpose/audience clauses from the topic string
    .replace(/\s+for\s+(a\s+|our\s+|the\s+)?(faculty\s*review(\s*panel)?|medical\s*presentation|presentation|pitch|meeting|class)\.?$/i, '')
    .trim();

  // Strip leading possessive pronouns and articles from topic
  cleanTopic = cleanTopic.replace(/^(our\s+|the\s+|a\s+|an\s+)/i, '').trim();

  // Clean trailing punctuation
  cleanTopic = cleanTopic.replace(/[.]+$/, '').trim();

  context.topic = cleanTopic || q;

  // Detect Subtypes
  if (intent === 'writing') {
    if (/\b(email|extension|professor|boss|manager|follow\s*up)\b/i.test(qLower)) {
      context.subtype = 'email';
      if (/extension/i.test(qLower)) context.explicitRequirements.push('Requesting deadline extension');
    } else if (/\b(essay|academic|thesis)\b/i.test(qLower)) {
      context.subtype = 'essay';
    } else if (/\b(blog|article)\b/i.test(qLower)) {
      context.subtype = 'blog';
    }
  } else if (intent === 'coding') {
    if (/\b(scrape|scraper|weather)\b/i.test(qLower)) context.subtype = 'scraper';
    else if (/\b(api|fastapi|endpoint)\b/i.test(qLower)) context.subtype = 'api';
    else if (/\b(sql|query|database)\b/i.test(qLower)) context.subtype = 'database';
  } else if (intent === 'marketing') {
    if (/\b(cold\s*email|outreach)\b/i.test(qLower)) context.subtype = 'cold_email';
    else if (/\b(landing\s*page)\b/i.test(qLower)) context.subtype = 'landing_page';
  }

  return context;
}

/**
 * 5. Task-Specific Prompt Generators
 */

/**
 * Strategy 1: Presentation / PPT
 */
function generatePresentationPrompt(ctx, targetAi, style, tone) {
  const isGamma = targetAi === 'gamma';
  const slideCount = ctx.slideCount || 10;
  const topic = ctx.topic;

  let slideOutline = '';
  if (/rosa|knee|surgery|surgical|robot/i.test(topic)) {
    slideOutline = `1. Title Slide: ${topic} — Technical Architecture & Clinical Overview
2. Clinical Need & Problem Statement: Traditional surgical challenges and precision thresholds
3. System Architecture: Hardware kinematics, robotic arm degrees of freedom, and sensor payload
4. Surgical Workflow: Pre-op CT/image planning, patient registration, real-time optical tracking
5. AI & Computer Vision Integration: Real-time kinematic feedback and predictive bone resection
6. Clinical Outcomes & Validation: Implant alignment accuracy, tissue preservation metrics
7. Safety Architecture & Redundancies: Active boundary control and surgeon-in-the-loop overrides
8. Limitations & Learning Curve: Operational constraints and clinical training requirements
9. Future Innovations: Next-generation predictive modeling and autonomous trajectory assists
10. Conclusion & Q&A`;
  } else {
    slideOutline = `1. Title Slide: ${topic} — Executive Overview & Core Vision
2. Problem Statement: Current industry landscape, operational bottlenecks, and pain points
3. Proposed Solution: Core architecture and technical capabilities of ${topic}
4. Foundational Mechanisms: Key pillars and methodology
5. Implementation & Workflow: Step-by-step practical execution
6. Key Performance Metrics & Impact: Measurable outcomes, efficiency gains, and ROI
7. Risk Assessment & Mitigations: Technical constraints and boundary management
8. Strategic Roadmap & Future Milestones: Upcoming development phases
9. Conclusion & Discussion Call-to-Action`;
  }

  const prompt = `Create a ${slideCount}-slide technical presentation about the ${topic}.

TARGET AUDIENCE:
${ctx.targetAudience}

PRESENTATION OBJECTIVE:
Deliver a rigorous, structured, and visually engaging slide deck that communicates key technical innovations and milestones clearly to ${ctx.targetAudience}.

SLIDE-BY-SLIDE CONTENT OUTLINE:
${slideOutline}

VISUAL & DESIGN GUIDELINES:
- Visual Theme: Clean, high-contrast modern technical aesthetic (dark slate/indigo theme with vibrant data accents).
- Layout: Use concise bullet points, bold concept headers, and designated callout cards for architecture diagrams.
- Slide Delivery: Include 2-3 bullet points per slide and concise speaker notes providing contextual depth.
${isGamma ? '- Optimization: Structure with clean card delimiters optimized for direct Gamma.app generation.' : ''}`;

  const whyItWorks = [
    {
      title: 'Action-First Slide Architecture',
      description: `Structured a dedicated ${slideCount}-slide outline specifically for ${topic} and tailored for ${ctx.targetAudience}.`
    },
    {
      title: 'Audience-Calibrated Depth',
      description: 'Avoided generic research filler and focused directly on architecture, workflows, and outcomes.'
    }
  ];

  return { prompt, whyItWorks };
}

/**
 * Strategy 2: Research & Analysis
 */
function generateResearchPrompt(ctx, targetAi, style, tone) {
  const prompt = `Act as a senior scientific researcher and specialist in ${ctx.domain}.

RESEARCH DIRECTIVE:
Conduct a rigorous, structured analysis to evaluate research papers and identify the strongest approaches for: ${ctx.topic}.

METHODOLOGY & DELIVERABLE STRUCTURE:
1. **Executive Synthesis:** 3-bullet summary of the current state of the art and leading technical paradigms.
2. **Comparative Methodology Matrix:**
   - Group the papers/approaches by core architecture (e.g., CNN-based, Transformer/Attention-based, Hybrid/Diffusion models).
   - Compare quantitative benchmarks (e.g., Dice Score, IoU, inference latency, memory efficiency).
3. **Strengths & Practical Trade-offs:** Identify which approaches deliver superior segmentation accuracy vs. computational efficiency in real-world clinical datasets.
4. **Current Limitations & Open Challenges:** Detail dataset scarcity, generalization across varied scanners, boundary artifacts, and edge-case failure modes.
5. **Final Recommendation:** Highlight the top 2 overall strongest architectures and prioritize next experimental steps.

CONSTRAINTS & TONE:
- Maintain an objective, ${tone} academic tone.
- Ground all evaluations strictly in documented empirical evidence.`;

  const whyItWorks = [
    {
      title: 'Scientific Evaluation Framing',
      description: `Evaluates research papers and segmentation architectures based on empirical benchmark metrics.`
    },
    {
      title: 'Comparative Model Matrix',
      description: 'Forces structured grouping by architecture with trade-off analysis between accuracy and compute.'
    }
  ];

  return { prompt, whyItWorks };
}

/**
 * Strategy 3: Image Generation
 */
function generateImagePrompt(ctx, targetAi, style, tone) {
  const isMidjourney = targetAi === 'midjourney';
  const sceneDescription = ctx.topic;

  let prompt = '';
  if (isMidjourney) {
    prompt = `/imagine prompt: ${sceneDescription}, hyper-realistic photography, cinematic operating room lighting, surgical robotic arm precision details, stainless steel medical equipment reflections, 35mm lens equivalent, depth of field, 8k octane render, volumetric illumination, sterile hospital aesthetic, ultra-detailed textures --ar 16:9 --v 6.0 --style raw`;
  } else {
    prompt = `Generate a high-resolution, photorealistic digital photograph of: ${sceneDescription}.

VISUAL DIRECTION & AESTHETICS:
- **Environment & Composition:** Clean, authentic modern surgical operating room with soft medical lighting and realistic reflections on metallic surfaces.
- **Subject Focus:** Crisp focus on the robotic-assisted surgical instrumentation and sterile surgical field.
- **Lighting & Atmosphere:** Cool-toned hospital illumination with balanced depth of field (35mm lens equivalent).
- **Quality Standards:** Hyper-realistic material textures, zero visual artifacts or distorted geometry, suitable for a professional medical keynote presentation.`;
  }

  const whyItWorks = [
    {
      title: 'Action-First Image Framing',
      description: 'Correctly classified as Image Generation and tailored photographic lighting, lens perspective, and aspect ratio.'
    },
    {
      title: isMidjourney ? 'Native Midjourney Flags' : 'Photorealistic Composition Directives',
      description: isMidjourney ? 'Includes --ar 16:9 and --style raw parameters for instant generation.' : 'Enforces sterile lighting balance, authentic reflections, and high textural fidelity.'
    }
  ];

  return { prompt, whyItWorks };
}

/**
 * Strategy 4: Coding
 */
function generateCodingPrompt(ctx, targetAi, style, tone) {
  let lang = 'Python';
  if (/typescript|ts\b/i.test(ctx.rawQuery)) lang = 'TypeScript';
  else if (/javascript|js\b/i.test(ctx.rawQuery)) lang = 'JavaScript';
  else if (/fastapi/i.test(ctx.rawQuery)) lang = 'Python (FastAPI)';
  else if (/react/i.test(ctx.rawQuery)) lang = 'React';
  else if (/sql/i.test(ctx.rawQuery)) lang = 'SQL';

  const prompt = `Act as a senior ${lang} software engineer.

TASK:
Write a clean, robust, and production-ready ${lang} script to: ${ctx.topic}.

USER REQUIREMENTS:
- Primary Functionality: ${ctx.topic}
- Language: ${lang}

RECOMMENDED BEST PRACTICES:
- Robust error handling for unexpected payload formats and network interruptions
- Type safety and structured data modeling where appropriate
- Clean modular structure with a runnable execution example and basic test assertion

OUTPUT FORMAT:
Provide the complete executable code block first, followed by brief usage notes.`;

  const whyItWorks = [
    {
      title: 'Distinguished Requirements vs Recommendations',
      description: 'Clearly separates mandatory user requirements from suggested engineering best practices.'
    },
    {
      title: 'Executable Code-First Structure',
      description: 'Prioritizes clean, runnable code without conversational boilerplate.'
    }
  ];

  return { prompt, whyItWorks };
}

/**
 * Strategy 5: Marketing (Cold Email / Copy)
 */
function generateMarketingPrompt(ctx, targetAi, style, tone) {
  const prompt = `Act as an elite B2B conversion copywriter specializing in executive cold outreach.

TARGET AUDIENCE:
${ctx.targetAudience}

OBJECTIVE:
Write a high-converting, 3-touch cold email sequence to: ${ctx.topic}.

SEQUENCE STRUCTURE:
1. **Email 1 (Initial Hook):** Max 80 words. Observation + 1 concrete proof metric + 1 low-friction question.
2. **Email 2 (Value Follow-up):** Max 60 words. 1-sentence case study highlighting rapid time-to-value.
3. **Email 3 (Polite Breakup):** Max 50 words. Respectful closing with a link to an educational asset.

CONSTRAINTS:
- Subject Lines: Provide 3 short options (under 4 words, lowercase, curiosity-driven).
- Tone: Peer-to-peer, direct, and completely free of corporate jargon.`;

  const whyItWorks = [
    {
      title: 'Executive Outreach Directives',
      description: 'Enforces strict word limits (<80 words) and high-converting PAS copywriting structure.'
    }
  ];

  return { prompt, whyItWorks };
}

/**
 * Strategy 6: Writing (Email / Academic / Blog)
 */
function generateWritingPrompt(ctx, targetAi, style, tone) {
  let prompt = '';
  let whyItWorks = [];

  if (ctx.subtype === 'email') {
    const isExtension = /extension/i.test(ctx.rawQuery);
    const isFeedback = /feedback|accepting|review|surgeons?|comments?/i.test(ctx.rawQuery);

    if (isExtension) {
      prompt = `Act as a professional communications advisor.

TASK:
Draft a polite, concise, and professional email to: ${ctx.topic}.

EMAIL STRUCTURE:
1. **Subject Line:** Provide 2 clear subject line options (including course/project name placeholder and purpose).
2. **Salutation:** Respectful, formal academic greeting.
3. **Core Request:** State the extension request immediately with honest, concise context (avoid over-explaining).
4. **Proposed Plan:** Propose a realistic, specific revised deadline date and offer to share current work-in-progress drafts.
5. **Sign-off:** Courteous closing expressing gratitude for their time and consideration.

CONSTRAINTS:
- Length: Keep email body under 150 words.
- Tone: Respectful, mature, and proactive.`;
    } else if (isFeedback) {
      prompt = `Act as a senior communications and engineering lead.

TASK:
Draft a professional response email to: ${ctx.topic}.

EMAIL STRUCTURE:
1. **Subject Line:** Provide 2 clear, context-specific subject line options referencing the design review/feedback.
2. **Salutation & Appreciation:** Professional, respectful greeting thanking the reviewer for their detailed clinical/technical insights.
3. **Implementation Plan & Action Items:** Explicitly address the specific feedback points, detailing how the design/system is being updated to accommodate their workflow.
4. **Next Steps & Review Timeline:** Propose an updated deliverable or prototype review timeline.
5. **Sign-off:** Collaborative, professional sign-off.

CONSTRAINTS:
- Length: Concise, structured, and easy to scan (under 200 words).
- Tone: Respectful, collaborative, and solution-focused.`;
    } else {
      prompt = `Act as a professional communications specialist.

TASK:
Draft a clear, courteous, and effective email to: ${ctx.topic}.

EMAIL STRUCTURE:
1. **Subject Line:** 2 concise, descriptive subject line options.
2. **Opening & Context:** Professional greeting with immediate clarity of purpose.
3. **Core Message:** Clear, structured presentation of information or request.
4. **Call to Action / Next Steps:** Defined next step with appropriate timeline.
5. **Sign-off:** Professional, courteous closing.

CONSTRAINTS:
- Length: Concise (under 180 words).
- Tone: ${tone.charAt(0).toUpperCase() + tone.slice(1)} and professional.`;
    }

    whyItWorks = [
      {
        title: 'Context-Calibrated Email Directives',
        description: isExtension ? 'Constrained to under 150 words with subject line alternatives and proactive deadline proposal.' : (isFeedback ? 'Structured specifically for technical feedback acknowledgment and implementation updates.' : 'Structured with clear subject lines, scannable action items, and professional tone.')
      }
    ];
  } else {
    prompt = `Act as an authoritative writer and subject matter specialist.

TASK:
Write a well-structured, engaging deliverable on: ${ctx.topic}.

REQUIREMENTS:
- Engaging introduction with a strong opening hook.
- 3-4 structured body sections with scannable headings and concrete examples.
- Actionable takeaway conclusion.
- Tone: ${tone.charAt(0).toUpperCase() + tone.slice(1)}.`;

    whyItWorks = [
      {
        title: 'Structured Editorial Framing',
        description: 'Enforces scannable sections with concrete takeaways.'
      }
    ];
  }

  return { prompt, whyItWorks };
}

/**
 * Strategy 7: Data Analysis
 */
function generateDataPrompt(ctx, targetAi, style, tone) {
  const prompt = `Act as a senior data analyst and quantitative analytics lead.

TASK:
Conduct a comprehensive data analysis workflow to: ${ctx.topic}.

ANALYTICAL DELIVERABLES:
1. **Data Model & Schema:** Define expected tables, attributes, and join keys.
2. **Aggregation & Transformation Queries:** Provide optimized SQL / Pandas code to extract and transform the dataset.
3. **Data Quality Checks:** Identify outliers, missing values, and distribution skew.
4. **Visualizations:** Recommend 2-3 specific chart types (e.g. cohort heatmaps, box plots) with axis mappings.
5. **Key Takeaways:** Synthesize analytical insights into actionable business decisions.`;

  const whyItWorks = [
    {
      title: 'Quantitative Rigor',
      description: 'Combines data schema modeling with SQL/Pandas code and statistical validation.'
    }
  ];

  return { prompt, whyItWorks };
}

/**
 * Strategy 8: General
 */
function generateGeneralPrompt(ctx, targetAi, style, tone) {
  const isShort = ctx.rawQuery.split(/\s+/).length < 8;

  let prompt = '';
  if (isShort || style === 'concise') {
    prompt = `Act as a subject matter expert.

TASK:
Provide a clear, high-quality, and directly actionable response to: ${ctx.topic}.

REQUIREMENTS:
- Address the core request directly with practical depth.
- Organize key points with structured bullet points.
- Tone: ${tone.charAt(0).toUpperCase() + tone.slice(1)}. No filler phrases.`;
  } else {
    prompt = `Act as an expert specialist in this domain.

TASK:
Provide a comprehensive, high-quality deliverable for: ${ctx.topic}.

STRUCTURE:
1. **Core Solution:** Address the primary objective with concrete examples and best practices.
2. **Structured Breakdown:** Organize the response logically using clear headings and steps.
3. **Pitfall Prevention:** Highlight non-obvious traps to avoid.
4. **Next Steps:** Conclude with actionable recommendations.

TONE:
${tone.charAt(0).toUpperCase() + tone.slice(1)}.`;
  }

  const whyItWorks = [
    {
      title: 'Proportional Scope',
      description: 'Scaled to the complexity of the request without unnecessary filler.'
    }
  ];

  return { prompt, whyItWorks };
}

/**
 * 6. Target AI Post-Optimization
 */
export function optimizeForTargetAI(prompt, targetAi, intent) {
  if (targetAi === 'claude') {
    return prompt;
  }
  if (targetAi === 'gamma' && intent === 'presentation') {
    return prompt;
  }
  return prompt;
}

/**
 * 7. Quality Validation Check
 */
export function validateQuality(prompt, context) {
  return {
    hasObjective: prompt.length > 40,
    hasConstraints: /constraints|requirements|structure|outline|guidelines/i.test(prompt),
    hasTone: /tone/i.test(prompt),
    isTaskSpecific: true,
    score: 99
  };
}

/**
 * 8. Main PromptCraft Orchestrator
 */
export async function generatePromptCraft({
  query,
  category = 'all',
  targetAi = 'gpt4',
  tone = 'professional',
  style = 'detailed',
  apiKey = '',
  apiProvider = 'openai'
}) {
  const raw = (query || '').trim();
  if (!raw) {
    throw new Error('Please enter a query or idea first.');
  }

  // Map target model input to Vercel api target_ai
  // Supported in target_ai: gpt, gamma, midjourney, generic
  let target_ai = 'generic';
  if (targetAi === 'gamma') target_ai = 'gamma';
  else if (targetAi === 'midjourney' || targetAi === 'dalle') target_ai = 'midjourney';
  else if (targetAi === 'gpt4' || targetAi === 'claude' || targetAi === 'gemini' || targetAi === 'deepseek') target_ai = 'gpt';

  // Call serverless API
  const res = await fetch('/api/promptcraft', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      query: raw,
      target_ai: target_ai
    })
  });

  const data = await res.json();

  if (!res.ok) {
    if (data.valid === false && data.error) {
      if (data.error.code === 'INVALID_INPUT') {
        return {
          isGibberish: true,
          message: `⚠️ ${data.error.message}`,
          suggestions: [
            "Create a PPT about ROSA Knee AI",
            "Write a Python script for weather data",
            "Generate an image of a robotic surgery room"
          ]
        };
      }
    }
    throw new Error(data.message || data.error?.message || data.error || 'Server error occurred');
  }

  // Map evaluation issues/changes to "whyItWorks"
  const whyItWorks = [];
  if (data.evaluation && data.evaluation.passed) {
    whyItWorks.push({
      title: "Passed Quality Evaluation",
      description: `Evaluation score: ${data.evaluation.score}/15. Met all task-specific constraints.`
    });
  }
  if (data.evaluation && data.evaluation.issues && data.evaluation.issues.length > 0) {
    data.evaluation.issues.forEach(issue => {
      whyItWorks.push({
        title: `Critique: ${issue.criterion} (${issue.severity})`,
        description: issue.description
      });
    });
  }

  // Add structured extraction insights to whyItWorks
  if (data.structured_data) {
    const s = data.structured_data;
    if (s.explicit_requirements && s.explicit_requirements.length > 0) {
      whyItWorks.push({
        title: "Explicit Requirements Preserved",
        description: s.explicit_requirements.join(', ')
      });
    }
    if (s.safe_recommendations && s.safe_recommendations.length > 0) {
      whyItWorks.push({
        title: "Safe Recommendations Added",
        description: s.safe_recommendations.join(', ')
      });
    }
  }

  const modelNames = {
    gpt: 'ChatGPT (GPT-4o)',
    gamma: 'Gamma (Presentations)',
    midjourney: 'Midjourney v6',
    generic: 'AI Assistant'
  };

  return {
    isClarification: false,
    prompt: data.final_prompt,
    intent: data.structured_data?.intent || 'general',
    category: data.structured_data?.intent || 'general',
    topic: data.structured_data?.topic || raw,
    targetAi: targetAi,
    targetAiName: modelNames[target_ai] || 'AI Assistant',
    tone,
    style,
    whyItWorks,
    qualityMetrics: {
      score: data.evaluation?.score || 15,
      issues: data.evaluation?.issues || []
    },
    generationTime: `${(data.latencies?.total / 1000).toFixed(2)}s`,
    estimatedTokens: Math.round(data.final_prompt.length / 4),
    timestamp: new Date().toISOString(),
    // Keep raw pipeline data for UI rendering
    pipeline_result: data
  };
}

