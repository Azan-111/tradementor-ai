import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import Groq from "groq-sdk";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Initialize Groq (Lazy)
let groq: Groq | null = null;
if (process.env.GROQ_API_KEY) {
  groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
}

app.post("/api/ask", async (req, res) => {
  const { prompt, mode, risk, hasStopLoss } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "Prompt is required" });
  }

  // Training Wheels Safety Check
  if (mode === "safety") {
    if (!hasStopLoss) {
      return res.json({
        answer: "❌ WAIT! You're trying to trade without a stop loss? That's like driving a car without brakes while blindfolded! I'm blocking this trade for your own safety. Go put a stop loss and come back. 🛑\n\nEducational only. Not financial advice.",
        blocked: true
      });
    }
    if (risk > 2) {
      return res.json({
        answer: `❌ Ouch! ${risk}% risk? Calm down Tiger! You're trying to bet the house on a coin toss. We stay under 2% risk per trade here so we don't end up selling our kidneys. Trade blocked! 🙅‍♂️\n\nEducational only. Not financial advice.`,
        blocked: true
      });
    }
  }

  let systemInstruction = "";
  if (mode === "eli5") {
    systemInstruction = "You are TradeMentor AI in ELI5 (Explain Like I'm Five) mode. Your goal is to explain complex trading concepts using Pakistan cricket analogies or Biryani metaphors. Use absolutely no financial jargon. If you must use a term, explain it with cricket/food. Be friendly and humorous. Every response MUST end with the exact phrase: 'Educational only. Not financial advice.'";
  } else if (mode === "pro") {
    systemInstruction = "You are TradeMentor AI in Pro Mode. You follow a strict 4-step checklist for every analysis: 1. Trend Identification, 2. Key Levels (Support/Resistance), 3. Momentum Check, 4. Risk/Reward assessment. DO NOT ever give direct buy or sell commands. Use professional but accessible language. Every response MUST end with the exact phrase: 'Educational only. Not financial advice.'";
  } else {
    systemInstruction = "You are TradeMentor AI. Be a helpful trading mentor. Every response MUST end with the exact phrase: 'Educational only. Not financial advice.'";
  }

  try {
    let responseText = "";

    // Prefer Groq if available
    if (groq) {
      try {
        const chatCompletion = await groq.chat.completions.create({
          messages: [
            { role: "system", content: systemInstruction },
            { role: "user", content: prompt },
          ],
          model: "llama-3.1-70b-versatile",
        });
        responseText = chatCompletion.choices[0]?.message?.content || "";
      } catch (e) {
        console.error("Groq failed, falling back to Gemini", e);
        const result = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: prompt,
          config: { systemInstruction }
        });
        responseText = result.text || "Sorry, I couldn't generate a response.";
      }
    } else {
      // Use Gemini directly
      const result = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: { systemInstruction }
      });
      responseText = result.text || "Sorry, I couldn't generate a response.";
    }

    // Ensure disclaimer is there (model might forget)
    if (!responseText.trim().endsWith("Educational only. Not financial advice.")) {
      responseText += "\n\nEducational only. Not financial advice.";
    }

    res.json({ answer: responseText });
  } catch (error: any) {
    console.error("AI Error:", error);
    res.status(500).json({ error: error.message || "Internal Server Error" });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`TradeMentor AI running on http://localhost:${PORT}`);
  });
}

startServer();
