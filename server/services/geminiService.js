import { GoogleGenerativeAI } from '@google/generative-ai';
import fs from 'fs';

const SYSTEM_INSTRUCTION = `You are an image classifier for a civic-issue reporting app. Classify the image into exactly one category: pothole, streetlight, water_leak, waste, infrastructure, or unclear. Also output a severity score from 1–5 and a confidence score from 0–100. If the image doesn't clearly show a civic issue, return category 'unclear' rather than guessing. Never analyze, describe, or store identifiable details about people's faces. If the image contains nudity, violence, weapons, or anything unrelated to civic infrastructure, set category to 'flagged' instead of guessing a category. You MUST output strictly raw JSON matching this format: {"category": string, "severity": number, "confidence": number, "reason": string}.`;

function fileToGenerativePart(filePath, mimeType) {
  return {
    inlineData: {
      data: Buffer.from(fs.readFileSync(filePath)).toString("base64"),
      mimeType
    },
  };
}

// Timeout wrapper helper
function withTimeout(promise, ms = 8000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Gemini API call timed out after ${ms}ms`));
    }, ms);
    promise
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export async function classifyImageWithGemini(filePath, mimeType = 'image/jpeg') {
  const apiKey = process.env.GEMINI_API_KEY;

  // If API key is not configured, fallback gracefully to pending_review
  if (!apiKey) {
    console.warn('⚠️ GEMINI_API_KEY is not set in environment variables. Falling back to pending_review.');
    return {
      category: 'pending_review',
      severity: null,
      confidence: 0,
      reason: 'Gemini API key unconfigured; queued for manual review.'
    };
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ 
    model: 'gemini-3-flash',
    systemInstruction: SYSTEM_INSTRUCTION,
    generationConfig: {
      responseMimeType: "application/json"
    }
  });

  const imagePart = fileToGenerativePart(filePath, mimeType);
  const prompt = "Analyze this image for civic infrastructure reporting and return the structured JSON classification.";

  // Retry with exponential backoff helper (up to 2 retries)
  let attempts = 0;
  const maxAttempts = 2;

  while (attempts < maxAttempts) {
    attempts++;
    try {
      const apiCall = model.generateContent([prompt, imagePart]);
      const result = await withTimeout(apiCall, 8000); // 8 second hard timeout
      const responseText = result.response.text();

      // Parse JSON
      const parsed = JSON.parse(responseText.trim());

      // Validate schema
      const categoryMap = {
        'pothole': 'Pothole',
        'streetlight': 'Streetlight',
        'water_leak': 'Water Leak',
        'waste': 'Waste Management',
        'infrastructure': 'Public Infra',
        'unclear': 'unclear',
        'flagged': 'flagged'
      };

      const normalizedCategory = categoryMap[parsed.category?.toLowerCase()] || 'unclear';
      const severity = typeof parsed.severity === 'number' ? Math.min(5, Math.max(1, parsed.severity)) : 3;
      const confidence = typeof parsed.confidence === 'number' ? Math.min(100, Math.max(0, parsed.confidence)) : 70;

      return {
        category: normalizedCategory,
        severity: (normalizedCategory === 'unclear' || normalizedCategory === 'flagged') ? null : severity,
        confidence,
        reason: parsed.reason || 'Image classified by Gemini AI'
      };

    } catch (err) {
      console.error(`⚠️ Gemini API attempt ${attempts} failed:`, err.message);
      if (attempts >= maxAttempts) {
        // Requirement 2: Fallback to pending_review & severity null
        return {
          category: 'pending_review',
          severity: null,
          confidence: 0,
          reason: `Gemini API fallback (${err.message}). Held for manual review.`
        };
      }
      // Brief backoff delay before retry
      await new Promise(r => setTimeout(r, 1000 * attempts));
    }
  }
}
