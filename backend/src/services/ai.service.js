const Groq = require('groq-sdk');
const fs = require('fs');

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

/**
 * Transcribe an audio file using Groq's Whisper model.
 * @param {string} audioPath - Absolute path to the MP3 audio file.
 * @returns {Promise<string>} - The transcription text.
 */
const transcribeAudio = async (audioPath) => {
  const transcription = await groq.audio.transcriptions.create({
    file: fs.createReadStream(audioPath),
    model: 'whisper-large-v3-turbo',
    language: 'id', // Indonesian, change as needed
    response_format: 'verbose_json',
  });

  if (!transcription || !transcription.text) {
    throw new Error('Whisper transcription returned empty result');
  }

  return transcription.text;
};

/**
 * Extract text from a base64-encoded image using Groq's Vision model.
 * @param {string} base64Image - Base64-encoded JPEG image string.
 * @returns {Promise<string>} - The extracted text from the image.
 */
const extractTextFromImage = async (base64Image) => {
  const chatCompletion = await groq.chat.completions.create({
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: 'Extract all visible text, code, and explain diagrams accurately from this image. Return only the extracted content, no additional commentary.',
          },
          {
            type: 'image_url',
            image_url: {
              url: `data:image/jpeg;base64,${base64Image}`,
            },
          },
        ],
      },
    ],
    model: 'llama-3.2-11b-vision-preview',
    temperature: 0.2,
    max_tokens: 2048,
  });

  const content = chatCompletion.choices[0]?.message?.content;
  if (!content) {
    throw new Error('Vision model returned empty result');
  }

  return content;
};

/**
 * Generate a quiz from extracted text using Groq's LLM with JSON mode.
 * @param {string} text - The source text to generate quiz questions from.
 * @returns {Promise<Object>} - Parsed JSON object with a 'questions' array.
 */
const generateQuizFromText = async (text) => {
  if (!text || text.trim().length === 0) {
    throw new Error('No text provided for quiz generation');
  }

  const systemPrompt = `You are an AI Quiz Generator. Output strictly a JSON object containing a 'questions' array. Each item needs 'question_text', 'options' (array of 4 choices A/B/C/D), and 'correct_answer'. Do not include any text outside of the JSON object.`;

  // Truncate text to avoid exceeding token limits
  const truncatedText = text.substring(0, 6000);

  const chatCompletion = await groq.chat.completions.create({
    messages: [
      {
        role: 'system',
        content: systemPrompt,
      },
      {
        role: 'user',
        content: `Generate a 5-question multiple choice quiz based on the following material:\n\n${truncatedText}`,
      },
    ],
    model: 'llama-3.3-70b-versatile',
    temperature: 0.5,
    max_tokens: 2048,
    response_format: { type: 'json_object' },
  });

  const responseContent = chatCompletion.choices[0]?.message?.content;
  if (!responseContent) {
    throw new Error('Quiz generation returned empty response from Groq');
  }

  const parsed = JSON.parse(responseContent);
  if (!parsed.questions || !Array.isArray(parsed.questions)) {
    throw new Error('AI returned JSON without a valid "questions" array');
  }

  return parsed;
};

module.exports = {
  transcribeAudio,
  extractTextFromImage,
  generateQuizFromText,
};
