import dotenv from 'dotenv';
import { runPromptCraftPipeline, GeminiProvider } from '../src/promptcraft-pipeline.js';

dotenv.config();

export default async function handler(req, res) {
  // Only accept POST requests
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: 'Method Not Allowed', message: 'Only POST requests are supported.' });
  }

  const { query, target_ai } = req.body || {};

  if (!query) {
    return res.status(400).json({
      valid: false,
      error: {
        code: 'INVALID_INPUT',
        message: 'Please enter a request or idea first.'
      }
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY environment variable is missing.");
    return res.status(500).json({
      error: 'SERVER_CONFIG_ERROR',
      message: 'Google Gemini API Key is not configured on the server. Please add GEMINI_API_KEY to your environment variables.'
    });
  }

  try {
    const provider = new GeminiProvider(apiKey);
    const result = await runPromptCraftPipeline(query, target_ai, provider);

    if (result.success === false) {
      // Validator failed
      return res.status(400).json({
        valid: false,
        error: result.error
      });
    }

    // Success
    return res.status(200).json(result);
  } catch (err) {
    console.error("Pipeline execution error:", err);

    // Friendly rate limit message
    if (err.message && (err.message.includes('429') || err.message.includes('Quota exceeded') || err.message.includes('ResourceExhausted'))) {
      return res.status(429).json({
        error: 'RATE_LIMIT_ERROR',
        message: 'Gemini API quota/rate limit exceeded. Please wait a moment and try again.'
      });
    }

    return res.status(500).json({
      error: 'PIPELINE_ERROR',
      message: err.message || 'An error occurred while executing the prompt crafting pipeline.'
    });
  }
}
