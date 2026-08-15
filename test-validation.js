import { validateInputQuality, detectIntent, generatePromptCraft } from './src/promptcraft-engine.js';

async function runTests() {
  console.log('=== RUNNING PROMPTCRAFT VALIDATION & GIBBERISH TESTS ===\n');

  const testCases = [
    {
      name: 'Test 1: Gibberish Test 1 (Random string mash)',
      input: 'poronlrmdd poloarisekhfcujgh ghcjyrdkygc',
      expectedStatus: 'GIBBERISH'
    },
    {
      name: 'Test 2: Gibberish Test 2 (Partial filler + Gibberish)',
      input: 'hehe no poronlrmdd poloarisekhfcujgh',
      expectedStatus: 'GIBBERISH'
    },
    {
      name: 'Test 3: Ambiguous Query',
      input: 'Make something about AI',
      expectedStatus: 'AMBIGUOUS'
    },
    {
      name: 'Test 4: Valid Request (Presentation)',
      input: 'Create a PPT about ROSA Knee AI',
      expectedStatus: 'VALID',
      expectedIntent: 'presentation'
    },
    {
      name: 'Test 5: Valid Request (Research)',
      input: 'Analyze research papers on medical segmentation',
      expectedStatus: 'VALID',
      expectedIntent: 'research'
    },
    {
      name: 'Test 6: Valid Request (Image Generation)',
      input: 'Generate a realistic robotic surgery image',
      expectedStatus: 'VALID',
      expectedIntent: 'image'
    }
  ];

  let passed = 0;

  for (const tc of testCases) {
    const val = validateInputQuality(tc.input);
    console.log(`[${tc.name}]`);
    console.log(`  Input: "${tc.input}"`);
    console.log(`  Validation Status: ${val.status} (Expected: ${tc.expectedStatus})`);

    let statusMatch = val.status === tc.expectedStatus;
    let intentMatch = true;

    if (val.status === 'VALID' && tc.expectedIntent) {
      const intent = detectIntent(tc.input);
      console.log(`  Detected Intent: ${intent} (Expected: ${tc.expectedIntent})`);
      intentMatch = intent === tc.expectedIntent;
    }

    const genResult = await generatePromptCraft({ query: tc.input });
    if (tc.expectedStatus === 'GIBBERISH') {
      console.log(`  isGibberish flag: ${genResult.isGibberish}, Message: "${genResult.message}"`);
      if (!genResult.isGibberish) statusMatch = false;
    } else if (tc.expectedStatus === 'AMBIGUOUS') {
      console.log(`  isClarification flag: ${genResult.isClarification}, Question: "${genResult.clarificationQuestion}"`);
      if (!genResult.isClarification) statusMatch = false;
    } else if (tc.expectedStatus === 'VALID') {
      console.log(`  Generated Prompt snippet: "${genResult.prompt.slice(0, 70)}..."`);
      if (genResult.isGibberish || genResult.isClarification) statusMatch = false;
    }

    if (statusMatch && intentMatch) {
      console.log('  -> RESULT: PASSED ✅\n');
      passed++;
    } else {
      console.log('  -> RESULT: FAILED ❌\n');
    }
  }

  console.log(`=== SUMMARY: ${passed}/${testCases.length} TESTS PASSED ===`);
  if (passed !== testCases.length) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
