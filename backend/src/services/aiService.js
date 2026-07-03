const axios = require('axios');
const logger = require('../utils/logger');

const PROVIDER = process.env.AI_PROVIDER || 'gemini';
const REQUEST_TIMEOUT_MS = 15000;

/**
 * Calls the configured LLM provider with a plain-text prompt and returns raw
 * text output. Throws on failure - callers are responsible for graceful
 * fallback (see generatePreVisitSummary / generatePostVisitSummary below),
 * per the assignment's "LLM failures must be handled gracefully" requirement.
 */
const callLLM = async (prompt) => {
  if (PROVIDER === 'openai') {
    const { data } = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        timeout: REQUEST_TIMEOUT_MS,
      }
    );
    return data.choices?.[0]?.message?.content?.trim() || '';
  }

  // Default: Gemini
  const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;
  const { data } = await axios.post(
    url,
    {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.3 },
    },
    { timeout: REQUEST_TIMEOUT_MS, headers: { 'Content-Type': 'application/json' } }
  );
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
};

// Extract the first JSON object found in a string - LLMs sometimes wrap JSON
// in markdown fences or add a short preamble despite instructions not to.
const extractJson = (text) => {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('No JSON object found in LLM response');
  return JSON.parse(match[0]);
};

/**
 * Pre-visit summary. Prompt per assignment spec (Healthcare_Appointment_Manager.pdf):
 * "Analyse these symptoms and return: urgency level (Low / Medium / High),
 *  chief complaint, and three suggested questions for the doctor."
 *
 * On any failure (network, timeout, bad JSON, missing API key) this returns
 * a safe fallback object with failed: true instead of throwing, so booking
 * flow never breaks because of the AI provider.
 */
const generatePreVisitSummary = async (symptoms) => {
  const prompt = `Analyse these symptoms and return STRICT JSON only, no markdown, no preamble, in this exact shape:
{"urgencyLevel": "Low" | "Medium" | "High", "chiefComplaint": string, "suggestedQuestions": [string, string, string]}
Symptoms: ${symptoms}`;

  try {
    const raw = await callLLM(prompt);
    const parsed = extractJson(raw);
    const urgency = ['Low', 'Medium', 'High'].includes(parsed.urgencyLevel) ? parsed.urgencyLevel : 'Medium';
    return {
      urgency,
      chiefComplaint: parsed.chiefComplaint || symptoms.slice(0, 200),
      suggestedQuestions: Array.isArray(parsed.suggestedQuestions) ? parsed.suggestedQuestions.slice(0, 3) : [],
      raw,
      generatedAt: new Date(),
      failed: false,
    };
  } catch (err) {
    logger.error('Pre-visit AI summary failed, using fallback:', err.message);
    return {
      urgency: 'Medium', // safe default - never silently downgrade urgency on AI failure
      chiefComplaint: symptoms ? symptoms.slice(0, 200) : 'Not specified',
      suggestedQuestions: [
        'Can you describe when the symptoms started?',
        'Have you taken any medication for this already?',
        'Are there any other symptoms you have noticed?',
      ],
      raw: '',
      generatedAt: new Date(),
      failed: true,
    };
  }
};

/**
 * Post-visit summary. Prompt per assignment spec:
 * "Convert these clinical notes into a patient-friendly summary with
 *  medication schedule and follow-up steps."
 */
const generatePostVisitSummary = async (notes, prescription = []) => {
  const prescriptionText = prescription
    .map((p) => `${p.medicineName} ${p.dosage || ''} - ${p.frequencyPerDay}x/day for ${p.durationDays} days ${p.instructions || ''}`)
    .join('; ');

  const prompt = `Convert these clinical notes into a patient-friendly summary with medication schedule and follow-up steps. Return STRICT JSON only, no markdown, in this exact shape:
{"summary": string, "medicationSchedule": string, "followUpSteps": string}
Clinical notes: ${notes}
Prescription: ${prescriptionText || 'None'}`;

  try {
    const raw = await callLLM(prompt);
    const parsed = extractJson(raw);
    return {
      text: parsed.summary || notes,
      medicationSchedule: parsed.medicationSchedule || prescriptionText || 'No medication prescribed.',
      followUpSteps: parsed.followUpSteps || 'Please follow up if symptoms persist or worsen.',
      raw,
      generatedAt: new Date(),
      failed: false,
    };
  } catch (err) {
    logger.error('Post-visit AI summary failed, using fallback:', err.message);
    return {
      text: notes || 'Summary unavailable. Please refer to the clinical notes from your doctor.',
      medicationSchedule: prescriptionText || 'No medication prescribed.',
      followUpSteps: 'Please contact the clinic if you have questions about your treatment.',
      raw: '',
      generatedAt: new Date(),
      failed: true,
    };
  }
};

module.exports = { generatePreVisitSummary, generatePostVisitSummary };
