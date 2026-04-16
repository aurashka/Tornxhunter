import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

// Simple rate limiter
let requestCount = 0;
let lastReset = Date.now();
const LIMIT = 10; // 10 requests per minute for example
const WINDOW = 60000;

export const geminiService = {
  async analyzeMarket(data: any) {
    const now = Date.now();
    if (now - lastReset > WINDOW) {
      requestCount = 0;
      lastReset = now;
    }

    if (requestCount >= LIMIT) {
      throw new Error("AI request limit reached. Please wait a minute.");
    }

    requestCount++;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze this Torn City market data and suggest if there are any good flips or risks: ${JSON.stringify(data)}`,
      config: {
        systemInstruction: "You are a Torn City market expert. Provide concise, actionable advice for a trader.",
      }
    });

    return response.text;
  }
};
