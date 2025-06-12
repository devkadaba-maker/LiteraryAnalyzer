import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { analyzeRequestSchema, themeSchema, type Theme } from "@shared/schema";
import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_KEY || "",
});

const THEME_COLORS = [
  "from-blue-500 to-blue-600",
  "from-purple-500 to-purple-600",
  "from-orange-500 to-red-500",
  "from-green-500 to-teal-500",
  "from-indigo-500 to-purple-500",
  "from-pink-500 to-rose-500",
];

export async function registerRoutes(app: Express): Promise<Server> {
  // Analyze text endpoint
  app.post("/api/analyze", async (req, res) => {
    try {
      const { title, author, sourceText } = analyzeRequestSchema.parse(req.body);

      // Call OpenAI to analyze the text
      const themes = await analyzeTextWithOpenAI(sourceText);
      
      // Store the analysis
      const analysis = await storage.createAnalysis({
        title: title || null,
        author: author || null,
        sourceText,
        themes,
      });

      res.json(analysis);
    } catch (error) {
      console.error("Analysis error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to analyze text" 
      });
    }
  });

  // Get analysis by ID
  app.get("/api/analyses/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const analysis = await storage.getAnalysis(id);
      
      if (!analysis) {
        return res.status(404).json({ message: "Analysis not found" });
      }
      
      res.json(analysis);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch analysis" });
    }
  });

  // Get all analyses
  app.get("/api/analyses", async (_req, res) => {
    try {
      const analyses = await storage.getAllAnalyses();
      res.json(analyses);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch analyses" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

async function analyzeTextWithOpenAI(sourceText: string): Promise<Theme[]> {
  try {
    const prompt = `
Analyze the following literary text and identify 3-4 major themes. For each theme, extract relevant quotes directly from the provided text as supporting evidence, and identify literary techniques used.

Text to analyze:
"""
${sourceText}
"""

Please respond with a JSON object containing an array of themes. Each theme should have:
- id: a unique string identifier
- title: the theme name
- description: a detailed description of the theme
- quotes: an array of quotes from the text that support this theme, each with:
  - text: the exact quote from the source text
  - context: explanation of how this quote supports the theme
  - lineNumbers: if applicable, the line numbers (optional)
- techniques: an array of literary techniques used in relation to this theme:
  - name: name of the technique
  - description: explanation of how it's used

Ensure all quotes are taken directly from the provided text. Focus on the most significant themes and provide substantial analysis.

Response format:
{
  "themes": [
    {
      "id": "theme1",
      "title": "Theme Title",
      "description": "Detailed theme description",
      "quotes": [
        {
          "text": "Exact quote from text",
          "context": "How this supports the theme",
          "lineNumbers": "Lines 1-2"
        }
      ],
      "techniques": [
        {
          "name": "Literary Technique",
          "description": "How it's used"
        }
      ]
    }
  ]
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: "system",
          content: "You are a literary analysis expert. Analyze texts to identify themes, extract supporting quotes, and explain literary techniques. Always respond with valid JSON."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    
    if (!result.themes || !Array.isArray(result.themes)) {
      throw new Error("Invalid response format from OpenAI");
    }

    // Add color gradients to themes
    const themesWithColors = result.themes.map((theme: any, index: number) => ({
      ...theme,
      color: THEME_COLORS[index % THEME_COLORS.length],
    }));

    // Validate each theme
    return themesWithColors.map((theme: any) => themeSchema.parse(theme));
    
  } catch (error) {
    console.error("OpenAI analysis error:", error);
    throw new Error("Failed to analyze text with AI. Please check your API key and try again.");
  }
}
