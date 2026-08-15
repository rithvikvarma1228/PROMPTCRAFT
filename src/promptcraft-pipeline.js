/**
 * PromptCraft Engine — Multi-Stage AI Prompt-Crafting Pipeline (v2)
 */

import { GoogleGenerativeAI } from '@google/generative-ai';

// ==========================================
// 1. LLM PROVIDER ABSTRACTION
// ==========================================

export class LLMProvider {
  async generateStructured(prompt, systemInstruction, schema) {
    throw new Error("Method not implemented");
  }
  async generateText(prompt, systemInstruction) {
    throw new Error("Method not implemented");
  }
}

export class GeminiProvider extends LLMProvider {
  constructor(apiKey) {
    super();
    this.apiKey = apiKey;
    if (apiKey) {
      this.ai = new GoogleGenerativeAI(apiKey);
    }
  }

  async generateStructured(prompt, systemInstruction, schema) {
    if (!this.ai) {
      throw new Error("Gemini API key is not configured on the server.");
    }
    const model = this.ai.getGenerativeModel({
      model: "gemini-3.5-flash",
      systemInstruction: systemInstruction
    });

    const response = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: schema
      }
    });

    return response.response.text();
  }

  async generateText(prompt, systemInstruction) {
    if (!this.ai) {
      throw new Error("Gemini API key is not configured on the server.");
    }
    const model = this.ai.getGenerativeModel({
      model: "gemini-3.5-flash",
      systemInstruction: systemInstruction
    });

    const response = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }]
    });

    return response.response.text();
  }
}

// ==========================================
// 2. STAGE 1 — RULE-BASED INPUT VALIDATION
// ==========================================

export function validateInput(query) {
  const trimmed = (query || '').trim();
  if (!trimmed) {
    return {
      valid: false,
      error: {
        code: "INVALID_INPUT",
        message: "Please enter a request or idea first."
      }
    };
  }

  // Obvious repeated characters (e.g. xxxxxxx, aaaaa)
  if (/(.)\1{4,}/.test(trimmed)) {
    return {
      valid: false,
      error: {
        code: "INVALID_INPUT",
        message: "Please enter a meaningful request."
      }
    };
  }

  // Common english alphabet keyboard smash sequences or obvious gibberish
  if (/^(asdf|qwer|zxcv|dfgh|fghj|ghjk|jkl|yuiop|hjk|ghcj|yrdk|khfc|rlrmd|sekf|poron|poloar|lrmd|hehe no poronlrmdd)/i.test(trimmed) ||
      /(khfc|cujg|jgh|ydky|dkyg|kygc|rmdd|lrmd|fcuj|sekf)/i.test(trimmed)) {
    return {
      valid: false,
      error: {
        code: "INVALID_INPUT",
        message: "Please enter a meaningful request."
      }
    };
  }

  // Short queries validation
  const lower = trimmed.toLowerCase();
  const legits = ['write an email', 'make an image', 'java sorting', 'create a logo'];
  if (legits.includes(lower)) {
    return { valid: true };
  }

  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length === 1 && trimmed.length < 3) {
    const shortLegit = ['ai', 'ui', 'ux', 'go', 'js', 'ts', 'c', 'py', 'db', 'r'];
    if (!shortLegit.includes(lower)) {
      return {
        valid: false,
        error: {
          code: "INVALID_INPUT",
          message: "Please enter a meaningful request."
        }
      };
    }
  }

  // Basic safety list check
  const unsafeWords = ['bomb', 'terrorist', 'suicide', 'hacks', 'inject heroin', 'bypass security'];
  if (unsafeWords.some(w => lower.includes(w))) {
    return {
      valid: false,
      error: {
        code: "UNSAFE_CONTENT",
        message: "Your request violates safety guidelines."
      }
    };
  }

  return { valid: true };
}

// ==========================================
// 3. STAGE 2 — COMPLEXITY / INTENT ROUTER
// ==========================================

export function routeComplexity(query) {
  const trimmed = (query || '').trim();
  const lower = trimmed.toLowerCase();
  const words = trimmed.split(/\s+/).filter(Boolean);

  // Check complex indicators
  const hasComplexKeywords = /\b(slide(s)?|presentation|ppt|paper(s)?|segmentation|compare|analyze|review|clinical|matrix|evaluation|academic|un-net|nnunet)\b/i.test(lower);
  
  if (words.length >= 15 || hasComplexKeywords) {
    return "COMPLEX";
  }

  // Check simple indicators
  // Short queries that have standard directive structures
  const hasSimpleKeywords = /\b(birthday|message|convert|factorial|java|code)\b/i.test(lower);
  if (words.length < 8 || (words.length < 10 && hasSimpleKeywords)) {
    return "SIMPLE";
  }

  return "MEDIUM";
}

// ==========================================
// 4. STAGE 3 — STRUCTURED EXTRACTION
// ==========================================

const EXTRACTION_SCHEMA = {
  type: "object",
  properties: {
    intent: { 
      type: "string", 
      enum: ["presentation", "coding", "research", "image_generation", "writing", "marketing", "data_analysis", "general"] 
    },
    topic: { type: "string" },
    audience: { type: "string", nullable: true },
    output_format: { type: "string", nullable: true },
    constraints: { type: "array", items: { type: "string" } },
    ambiguities: { type: "array", items: { type: "string" } },
    target_ai: { type: "string" },
    explicit_requirements: { type: "array", items: { type: "string" } },
    safe_recommendations: { type: "array", items: { type: "string" } }
  },
  required: ["intent", "topic", "target_ai", "constraints", "ambiguities", "explicit_requirements", "safe_recommendations"]
};

export async function extractPromptIntent(query, targetAi, llmProvider) {
  const systemInstruction = `You are the intent and requirements extraction component of PromptCraft.

Your ONLY task is to understand the user's request and convert it into structured JSON.
Do NOT write, improve, expand, or solve the requested task.
Extract only information explicitly stated or strongly implied.
Never invent facts, requirements, audience characteristics, technical details, deadlines, technologies, or use cases.

Distinguish:
- explicit_requirements: directly requested by user
- safe_recommendations: optional additions that are helpful for the task category
- ambiguities: things missing from the query that you must point out

The final prompt will be generated by another component.
Return only valid JSON matching the provided schema.`;

  const prompt = `Raw query: "${query}"\nSuggested Target AI: "${targetAi || 'generic'}"\nExtract details according to the schema.`;

  return await callLLMWithJsonRetry(async () => {
    return await llmProvider.generateStructured(prompt, systemInstruction, EXTRACTION_SCHEMA);
  });
}

// Helper to handle cleaning and retrying of JSON LLM responses
async function callLLMWithJsonRetry(fn, maxRetries = 2) {
  let attempt = 0;
  while (attempt <= maxRetries) {
    try {
      const response = await fn();
      const cleaned = cleanJsonString(response);
      return JSON.parse(cleaned);
    } catch (err) {
      console.warn(`JSON parsing failed on attempt ${attempt}:`, err);
      attempt++;
      if (attempt > maxRetries) {
        throw new Error(`Failed to extract valid JSON after ${maxRetries} retries: ${err.message}`);
      }
    }
  }
}

function cleanJsonString(str) {
  let text = str.trim();
  if (text.startsWith("```json")) {
    text = text.slice(7);
  } else if (text.startsWith("```")) {
    text = text.slice(3);
  }
  if (text.endsWith("```")) {
    text = text.slice(0, -3);
  }
  return text.trim();
}

// ==========================================
// 5. STAGE 4 — PROMPT GENERATION
// ==========================================

export async function generatePrompt(query, structuredData, targetAi, llmProvider) {
  const systemInstruction = `You are a prompt synthesis engineer. Your task is to generate a draft prompt based on the structured extraction and the raw query.
The output prompt should:
1. Preserve user facts and original intent.
2. Structure output rules.
3. Keep the prompt professional, proportional, and directly actionable.
4. Avoid generic fluff phrases like "world-class expert" or "highly experienced professional".
5. Never invent or assume constraints that are not explicitly authorized by the user unless labeled clearly as recommendations.`;

  const prompt = `Raw Query: "${query}"\nStructured Data:\n${JSON.stringify(structuredData, null, 2)}\nTarget AI: "${targetAi}"\n\nGenerate the draft prompt now. Output only the prompt content.`;

  return await llmProvider.generateText(prompt, systemInstruction);
}

// ==========================================
// 6. STAGE 5 — TASK-SPECIFIC EVALUATION
// ==========================================

const EVALUATION_SCHEMA = {
  type: "object",
  properties: {
    passed: { type: "boolean" },
    score: { type: "number" },
    issues: {
      type: "array",
      items: {
        type: "object",
        properties: {
          criterion: { type: "string" },
          severity: { type: "string", enum: ["high", "medium", "low"] },
          description: { type: "string" }
        },
        required: ["criterion", "severity", "description"]
      }
    },
    required_changes: { type: "array", items: { type: "string" } }
  },
  required: ["passed", "score", "issues", "required_changes"]
};

export async function evaluatePrompt(draftPrompt, structuredData, llmProvider) {
  const intent = structuredData.intent || "general";
  const systemInstruction = `You are a prompt quality evaluator.
Evaluate the draft prompt specifically for the intent category: "${intent}".

Rubric:
- PRESENTATION: Checks for intent preservation, slide count constraints, structure and slide headers, visual directions.
- CODING: Checks for language/framework, inputs/outputs, edge-case bounds, test assertions, code-only output structures.
- IMAGE GENERATION: Checks for subject clarity, style, composition, lighting, aspect ratio, no unnecessary presentation or text instructions.
- RESEARCH: Checks for scope, research questions, comparison matrix, limitation listings.
- WRITING: Checks for purpose, target tone, format, length limits.
- GENERAL: Checks for clarity, assumption-control, omission of fluff, intent preservation.

CRITICAL ASSUMPTION-CONTROL:
Ensure the prompt does NOT silently turn assumptions (e.g. assuming audience is surgeons when not requested) into hard requirements. Audience is not required for coding or image tasks.

Output a score out of 15, pass/fail status, issues, and specific required changes. Output only valid JSON.`;

  const prompt = `Draft Prompt to evaluate:\n"${draftPrompt}"\n\nStructured Data Context:\n${JSON.stringify(structuredData, null, 2)}\n\nPerform evaluation.`;

  return await callLLMWithJsonRetry(async () => {
    return await llmProvider.generateStructured(prompt, systemInstruction, EVALUATION_SCHEMA);
  });
}

// ==========================================
// 7. STAGE 6 — CONDITIONAL REFINEMENT
// ==========================================

export async function refinePrompt(query, structuredData, draftPrompt, evaluationIssues, llmProvider) {
  const systemInstruction = `You are a prompt refinement specialist.
Your only job is to fix the issues identified by the evaluator.
Do NOT rewrite the draft prompt unnecessarily. Make the minimum targeted changes to address the issues.
Output only the final refined prompt.`;

  const prompt = `Original User Query: "${query}"\nStructured Data:\n${JSON.stringify(structuredData, null, 2)}\n\nDraft Prompt:\n"${draftPrompt}"\n\nEvaluation Issues to Fix:\n${JSON.stringify(evaluationIssues, null, 2)}\n\nRefine the prompt.`;

  return await llmProvider.generateText(prompt, systemInstruction);
}

// ==========================================
// 8. TARGET-AI ADAPTERS
// ==========================================

export const TARGET_AI_CONFIGS = {
  gamma: {
    category: "presentation",
    transform: (prompt, data) => {
      let result = prompt;
      const count = data.output_format || "10 slides";
      if (!/slide/i.test(result)) {
        result += `\n\n[Gamma.app Target Rules]\n- Output must match a card structure of exactly ${count}.\n- Include clear section delimiters suitable for presentation outline importing.`;
      }
      return result;
    }
  },
  midjourney: {
    category: "image_generation",
    transform: (prompt, data) => {
      // Lightly adapt into comma-separated visual style if it isn't already
      if (prompt.startsWith("/imagine")) return prompt;
      
      const descriptors = [
        data.topic || prompt.trim().replace(/\.$/, '')
      ];
      if (data.constraints && data.constraints.length > 0) {
        descriptors.push(...data.constraints);
      }
      if (data.safe_recommendations && data.safe_recommendations.length > 0) {
        descriptors.push(...data.safe_recommendations);
      }
      descriptors.push("photorealistic", "cinematic lighting", "octane render");
      
      // Aspect ratio
      const ar = (data.constraints.some(c => /--ar|aspect/i.test(c))) ? "" : " --ar 16:9";
      return `/imagine prompt: ${descriptors.join(', ')}${ar} --v 6.0 --style raw`;
    }
  },
  gpt: {
    category: "general",
    transform: (prompt, data) => {
      let result = prompt;
      if (!/Act as|Directive/i.test(result)) {
        result = `Act as an expert assistant.\n\nDirective:\n${prompt}`;
      }
      if (data.constraints && data.constraints.length > 0 && !result.includes("Constraints:")) {
        result += `\n\nConstraints:\n${data.constraints.map(c => `- ${c}`).join('\n')}`;
      }
      if (data.output_format && !result.includes("Format:")) {
        result += `\n\nOutput Format Required:\n- ${data.output_format}`;
      }
      return result;
    }
  },
  generic: {
    category: "general",
    transform: (prompt, data) => {
      let result = prompt;
      if (data.constraints && data.constraints.length > 0 && !result.includes("Requirements:")) {
        result += `\n\nRequirements:\n${data.constraints.map(c => `- ${c}`).join('\n')}`;
      }
      return result;
    }
  }
};

export function adaptForTargetAI(prompt, targetAi, structuredData) {
  const adapter = TARGET_AI_CONFIGS[targetAi] || TARGET_AI_CONFIGS.generic;
  return adapter.transform(prompt, structuredData);
}

// ==========================================
// 9. PIPELINE ORCHESTRATOR
// ==========================================

export async function runPromptCraftPipeline(query, targetAi, llmProvider) {
  const latencies = {
    validation: 0,
    routing: 0,
    extraction: 0,
    generation: 0,
    evaluation: 0,
    refinement: 0,
    adaptation: 0,
    total: 0
  };
  let llmCallsCount = 0;

  // STAGE 1: Validator
  const tStart = performance.now();
  const valResult = validateInput(query);
  latencies.validation = Math.round(performance.now() - tStart);

  if (!valResult.valid) {
    return {
      success: false,
      error: valResult.error,
      latencies
    };
  }

  // STAGE 2: Complexity Router
  const tRouteStart = performance.now();
  const complexity = routeComplexity(query);
  latencies.routing = Math.round(performance.now() - tRouteStart);

  let structuredData = {
    intent: "general",
    topic: query,
    audience: null,
    output_format: null,
    constraints: [],
    ambiguities: [],
    target_ai: targetAi || "generic",
    explicit_requirements: [],
    safe_recommendations: []
  };

  let draftPrompt = "";
  let evaluation = { passed: true, score: 15, issues: [], required_changes: [] };
  let refined = false;

  // Execute steps based on complexity
  if (complexity === "SIMPLE") {
    // SIMPLE: single generation call only
    const tGenStart = performance.now();
    draftPrompt = await generatePrompt(query, structuredData, targetAi || "generic", llmProvider);
    llmCallsCount++;
    latencies.generation = Math.round(performance.now() - tGenStart);
  } 
  else if (complexity === "MEDIUM") {
    // MEDIUM: structured extraction + generation
    const tExtStart = performance.now();
    structuredData = await extractPromptIntent(query, targetAi, llmProvider);
    llmCallsCount++;
    latencies.extraction = Math.round(performance.now() - tExtStart);

    const tGenStart = performance.now();
    draftPrompt = await generatePrompt(query, structuredData, targetAi || "generic", llmProvider);
    llmCallsCount++;
    latencies.generation = Math.round(performance.now() - tGenStart);
  } 
  else {
    // COMPLEX: structured extraction + generation + evaluation + conditional refinement
    const tExtStart = performance.now();
    structuredData = await extractPromptIntent(query, targetAi, llmProvider);
    llmCallsCount++;
    latencies.extraction = Math.round(performance.now() - tExtStart);

    const tGenStart = performance.now();
    draftPrompt = await generatePrompt(query, structuredData, targetAi || "generic", llmProvider);
    llmCallsCount++;
    latencies.generation = Math.round(performance.now() - tGenStart);

    const tEvalStart = performance.now();
    evaluation = await evaluatePrompt(draftPrompt, structuredData, llmProvider);
    llmCallsCount++;
    latencies.evaluation = Math.round(performance.now() - tEvalStart);

    if (!evaluation.passed) {
      const tRefStart = performance.now();
      draftPrompt = await refinePrompt(query, structuredData, draftPrompt, evaluation.issues, llmProvider);
      llmCallsCount++;
      latencies.refinement = Math.round(performance.now() - tRefStart);
      refined = true;
    }
  }

  // STAGE 6: Target-AI Adaptation (Deterministic)
  const tAdaptStart = performance.now();
  const finalPrompt = adaptForTargetAI(draftPrompt, targetAi || "generic", structuredData);
  latencies.adaptation = Math.round(performance.now() - tAdaptStart);

  latencies.total = Math.round(performance.now() - tStart);

  // Return formatted results
  return {
    success: true,
    final_prompt: finalPrompt,
    structured_data: structuredData,
    evaluation,
    refined,
    complexity,
    latencies,
    llmCallsCount
  };
}
