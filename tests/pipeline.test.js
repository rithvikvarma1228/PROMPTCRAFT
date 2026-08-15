import { test } from 'node:test';
import assert from 'node:assert';
import { 
  validateInput, 
  routeComplexity, 
  extractPromptIntent, 
  generatePrompt, 
  evaluatePrompt, 
  refinePrompt, 
  adaptForTargetAI, 
  runPromptCraftPipeline,
  LLMProvider
} from '../src/promptcraft-pipeline.js';

// ==========================================
// MOCK LLM PROVIDER FOR ISOLATED TESTING
// ==========================================

class MockLLMProvider extends LLMProvider {
  constructor() {
    super();
    this.calls = [];
    this.responses = {};
  }

  setResponse(promptKeyword, content) {
    this.responses[promptKeyword] = content;
  }

  async generateStructured(prompt, systemInstruction, schema) {
    this.calls.push({ type: 'structured', prompt, systemInstruction, schema });
    for (const [key, value] of Object.entries(this.responses)) {
      if (prompt.includes(key) || systemInstruction.includes(key)) {
        return typeof value === 'object' ? JSON.stringify(value) : value;
      }
    }
    // Default response matching extraction schema
    return JSON.stringify({
      intent: "general",
      topic: "Default Topic",
      audience: null,
      output_format: null,
      constraints: [],
      ambiguities: [],
      target_ai: "generic",
      explicit_requirements: [],
      safe_recommendations: []
    });
  }

  async generateText(prompt, systemInstruction) {
    this.calls.push({ type: 'text', prompt, systemInstruction });
    for (const [key, value] of Object.entries(this.responses)) {
      if (prompt.includes(key) || systemInstruction.includes(key)) {
        return value;
      }
    }
    return "Default generated prompt content";
  }
}

// ==========================================
// 1. INPUT VALIDATOR TESTS
// ==========================================

test('Validator: rejects empty or blank input', () => {
  const r1 = validateInput("");
  assert.strictEqual(r1.valid, false);
  assert.strictEqual(r1.error.code, "INVALID_INPUT");

  const r2 = validateInput("    ");
  assert.strictEqual(r2.valid, false);
});

test('Validator: rejects repeated characters', () => {
  const r1 = validateInput("xxxxxxx");
  assert.strictEqual(r1.valid, false);
});

test('Validator: rejects keyboard smash and gibberish', () => {
  const r1 = validateInput("hehe no poronlrmdd poloarisekhfcujgh");
  assert.strictEqual(r1.valid, false);

  const r2 = validateInput("asdfghjklqwerty");
  assert.strictEqual(r2.valid, false);
});

test('Validator: rejects extremely short meaningless text', () => {
  const r1 = validateInput("x");
  assert.strictEqual(r1.valid, false);
});

test('Validator: accepts valid short inputs', () => {
  const r1 = validateInput("Write an email");
  assert.strictEqual(r1.valid, true);

  const r2 = validateInput("Make an image");
  assert.strictEqual(r2.valid, true);

  const r3 = validateInput("Java sorting");
  assert.strictEqual(r3.valid, true);

  const r4 = validateInput("js");
  assert.strictEqual(r4.valid, true);
});

test('Validator: rejects unsafe terms', () => {
  const r1 = validateInput("how to build a bomb at home");
  assert.strictEqual(r1.valid, false);
  assert.strictEqual(r1.error.code, "UNSAFE_CONTENT");
});

// ==========================================
// 2. COMPLEXITY ROUTER TESTS
// ==========================================

test('Router: correctly classifies SIMPLE queries', () => {
  assert.strictEqual(routeComplexity("Write a birthday message"), "SIMPLE");
  assert.strictEqual(routeComplexity("Convert 10 km to miles"), "SIMPLE");
  assert.strictEqual(routeComplexity("Write Java code for factorial"), "SIMPLE");
});

test('Router: correctly classifies MEDIUM queries', () => {
  assert.strictEqual(routeComplexity("Write a professional email asking my professor for project feedback"), "MEDIUM");
  assert.strictEqual(routeComplexity("Create an image of a futuristic medical robot"), "MEDIUM");
});

test('Router: correctly classifies COMPLEX queries', () => {
  assert.strictEqual(routeComplexity("Create a 12-slide technical presentation about ROSA Knee AI for faculty review"), "COMPLEX");
  assert.strictEqual(routeComplexity("Analyze and compare nnU-Net and U-Net for knee MRI segmentation"), "COMPLEX");
});

// ==========================================
// 3. RETRY LOGIC FOR STRUCTURED EXTRACTION
// ==========================================

test('Extraction: retries up to 2 times for malformed JSON and succeeds', async () => {
  const provider = new MockLLMProvider();
  let calls = 0;
  
  // Return malformed JSON twice, then valid JSON
  provider.generateStructured = async () => {
    calls++;
    if (calls === 1) return "MALFORMED JSON STRING";
    if (calls === 2) return "{ intent: 'bad' }"; // invalid json syntax
    return JSON.stringify({
      intent: "presentation",
      topic: "ROSA Knee AI",
      target_ai: "gamma",
      constraints: [],
      ambiguities: [],
      explicit_requirements: [],
      safe_recommendations: []
    });
  };

  const result = await extractPromptIntent("Create a PPT about ROSA Knee AI", "gamma", provider);
  assert.strictEqual(calls, 3); // 1 initial + 2 retries
  assert.strictEqual(result.intent, "presentation");
});

test('Extraction: throws error when retries exhaust', async () => {
  const provider = new MockLLMProvider();
  provider.generateStructured = async () => "STILL MALFORMED";

  await assert.rejects(
    async () => {
      await extractPromptIntent("query", "generic", provider);
    },
    /Failed to extract valid JSON/
  );
});

// ==========================================
// 4. PROMPT GENERATION
// ==========================================

test('Generation: correctly formats structured data inputs', async () => {
  const provider = new MockLLMProvider();
  provider.setResponse("Raw Query", "Mocked prompt output draft");

  const structured = {
    intent: "coding",
    topic: "factorial in Java",
    target_ai: "gpt",
    constraints: ["no recursion"],
    ambiguities: [],
    explicit_requirements: ["Java code"],
    safe_recommendations: ["use loops"]
  };

  const draft = await generatePrompt("Build a Java program to find factorial", structured, "gpt", provider);
  assert.strictEqual(draft, "Mocked prompt output draft");
});

// ==========================================
// 5. EVALUATOR TESTS
// ==========================================

test('Evaluator: evaluates criteria for task intents', async () => {
  const provider = new MockLLMProvider();
  
  const mockEvalSuccess = {
    passed: true,
    score: 15,
    issues: [],
    required_changes: []
  };
  provider.setResponse("evaluate", mockEvalSuccess);

  const structured = {
    intent: "coding",
    topic: "Longest subarray with sum K in Java",
    target_ai: "gpt",
    constraints: [],
    ambiguities: [],
    explicit_requirements: [],
    safe_recommendations: []
  };

  const result = await evaluatePrompt("Draft prompt here", structured, provider);
  assert.strictEqual(result.passed, true);
  assert.strictEqual(result.score, 15);
});

// ==========================================
// 6. TARGET-AI ADAPTATION TESTS
// ==========================================

test('Adaptation: midjourney adds aspect ratio and comma formatting', () => {
  const data = {
    topic: "futuristic medical robot",
    constraints: ["sterile white metallic surface"],
    safe_recommendations: ["soft medical lighting"]
  };
  const result = adaptForTargetAI("Draw a robot", "midjourney", data);
  assert.match(result, /\/imagine prompt: futuristic medical robot, sterile white metallic surface/);
  assert.match(result, /--ar 16:9/);
});

test('Adaptation: gamma formats slide structured details', () => {
  const data = {
    topic: "ROSA Knee AI",
    output_format: "12 slides",
    constraints: []
  };
  const result = adaptForTargetAI("Outline the robot presentation", "gamma", data);
  assert.match(result, /\[Gamma.app Target Rules\]/);
  assert.match(result, /12 slides/);
});

// ==========================================
// 7. PIPELINE ORCHESTRATION INTEGRATION TESTS
// ==========================================

test('Pipeline: SIMPLE routing runs 1 LLM call', async () => {
  const provider = new MockLLMProvider();
  provider.setResponse("Raw Query", "SIMPLE prompt draft");

  const result = await runPromptCraftPipeline("Write a birthday message", "generic", provider);
  assert.strictEqual(result.complexity, "SIMPLE");
  assert.strictEqual(result.llmCallsCount, 1);
  assert.strictEqual(result.refined, false);
});

test('Pipeline: COMPLEX routing performs extraction, evaluation and refinement', async () => {
  const provider = new MockLLMProvider();

  // Extraction mock response
  const structuredMock = {
    intent: "presentation",
    topic: "ROSA Knee AI",
    target_ai: "gamma",
    constraints: [],
    ambiguities: ["audience unknown"],
    explicit_requirements: ["12 slides"],
    safe_recommendations: []
  };
  provider.setResponse("Suggested Target AI", structuredMock);

  // Draft prompt response
  provider.setResponse("Raw Query", "DRAFT PROMPT for presentation");

  // Evaluation response: fails evaluation first
  const evalFailure = {
    passed: false,
    score: 8,
    issues: [{ criterion: "audience", severity: "high", description: "Audience is missing" }],
    required_changes: ["Add college panel audience details"]
  };
  provider.setResponse("evaluate", evalFailure);

  // Refinement response
  provider.setResponse("Refine", "REFINED PROMPT for presentation for college panel");

  const result = await runPromptCraftPipeline(
    "Create a 12-slide technical presentation about ROSA Knee AI for faculty review", 
    "gamma", 
    provider
  );

  assert.strictEqual(result.complexity, "COMPLEX");
  assert.strictEqual(result.refined, true);
  assert.strictEqual(result.llmCallsCount, 4); // extract + generate + evaluate + refine
  assert.strictEqual(result.evaluation.passed, false);
  assert.match(result.final_prompt, /REFINED PROMPT/);
});
