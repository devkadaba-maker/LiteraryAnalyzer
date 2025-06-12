import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { analyzeRequestSchema, themeSchema, type Theme } from "@shared/schema";
import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || "",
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
      const { title, author, sourceText, customThemes } = analyzeRequestSchema.parse(req.body);

      // Call Groq to analyze the text
      const themes = await analyzeTextWithGroq(sourceText, customThemes);
      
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

  // Search poems from PoetryDB
  app.get("/api/search-poems", async (req, res) => {
    try {
      const { query } = req.query;
      
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ message: "Search query is required" });
      }

      // Search PoetryDB for poems
      const poems = await searchPoetryDB(query);
      res.json(poems);
    } catch (error) {
      console.error("Poetry search error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to search poems" 
      });
    }
  });

  // Analyze poem from PoetryDB
  app.post("/api/analyze-poem", async (req, res) => {
    try {
      const { title, author, lines } = req.body;
      
      if (!lines || !Array.isArray(lines)) {
        return res.status(400).json({ message: "Poem lines are required" });
      }

      const sourceText = lines.join('\n');
      
      if (sourceText.trim().length < 50) {
        return res.status(400).json({ 
          message: "Poem is too short for meaningful analysis" 
        });
      }

      // Call Groq to analyze the poem
      const themes = await analyzeTextWithGroq(sourceText);
      
      // Store the analysis
      const analysis = await storage.createAnalysis({
        title: title || null,
        author: author || null,
        sourceText,
        themes,
      });

      res.json(analysis);
    } catch (error) {
      console.error("Poem analysis error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to analyze poem" 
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

async function analyzeTextWithGroq(sourceText: string, customThemes?: string[]): Promise<Theme[]> {
  try {
    const customThemeInstructions = customThemes && customThemes.length > 0 
      ? `\n\nAdditionally, the user has requested analysis of these specific themes: ${customThemes.join(', ')}. Please include analysis of these themes if they are present in the text, along with other major themes you identify.`
      : '';
    
    const prompt = `
Analyze the following literary text and identify 3-4 major themes. For each theme, extract relevant quotes directly from the provided text as supporting evidence, and identify literary techniques used.${customThemeInstructions}

Text to analyze:
"""
${sourceText}
"""

Please respond with a JSON object containing an array of themes. Each theme should have:
- id: a unique string identifier
- title: the theme name
- description: a detailed description of the theme
- quotes: an array of exactly 5 quotes from the text that support this theme, each with:
  - text: the exact quote from the source text
  - context: explanation of how this quote supports the theme
  - lineNumbers: if applicable, the line numbers (optional)
  - technique: a single literary technique used specifically in this quote:
    - name: name of the technique
    - description: explanation of how it's used in this specific quote

IMPORTANT: Each theme must have exactly 5 quotes. Each quote must have its own specific literary technique. If the text is short, you may quote the same line multiple times with different contexts and different techniques, or break longer lines into separate quotes. Ensure all quotes are taken directly from the provided text. Focus on the most significant themes and provide substantial analysis.

Response format:
{
  "themes": [
    {
      "id": "theme1",
      "title": "Theme Title",
      "description": "Detailed theme description",
      "quotes": [
        {
          "text": "First exact quote from text",
          "context": "How this supports the theme",
          "lineNumbers": "Lines 1-2",
          "technique": {
            "name": "Literary Technique 1",
            "description": "How it's used in this specific quote"
          }
        },
        {
          "text": "Second exact quote from text", 
          "context": "How this supports the theme",
          "lineNumbers": "Lines 3-4",
          "technique": {
            "name": "Literary Technique 2",
            "description": "How it's used in this specific quote"
          }
        },
        {
          "text": "Third exact quote from text",
          "context": "How this supports the theme", 
          "lineNumbers": "Lines 5-6",
          "technique": {
            "name": "Literary Technique 3",
            "description": "How it's used in this specific quote"
          }
        },
        {
          "text": "Fourth exact quote from text",
          "context": "How this supports the theme",
          "lineNumbers": "Lines 7-8",
          "technique": {
            "name": "Literary Technique 4",
            "description": "How it's used in this specific quote"
          }
        },
        {
          "text": "Fifth exact quote from text",
          "context": "How this supports the theme",
          "lineNumbers": "Lines 9-10",
          "technique": {
            "name": "Literary Technique 5",
            "description": "How it's used in this specific quote"
          }
        }
      ]
    }
  ]
}`;

    const response = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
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
      temperature: 0.7,
      max_tokens: 8000,
    });

    let content = response.choices[0].message.content || "{}";
    
    // Remove markdown code blocks if present
    content = content.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    
    // Extract JSON from any surrounding text
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      content = jsonMatch[0];
    }
    
    const result = JSON.parse(content);
    
    if (!result.themes || !Array.isArray(result.themes)) {
      throw new Error("Invalid response format from Groq");
    }

    // Add color gradients to themes
    const themesWithColors = result.themes.map((theme: any, index: number) => ({
      ...theme,
      color: THEME_COLORS[index % THEME_COLORS.length],
    }));

    // Validate each theme
    return themesWithColors.map((theme: any) => themeSchema.parse(theme));
    
  } catch (error) {
    console.error("Groq analysis error:", error);
    throw new Error("Failed to analyze text with AI. Please check your API key and try again.");
  }
}

// Search PoetryDB for poems
async function searchPoetryDB(query: string): Promise<any[]> {
  try {
    // Search by author first
    let url = `https://poetrydb.org/author/${encodeURIComponent(query)}`;
    let response = await fetch(url);
    
    if (!response.ok) {
      // If author search fails, try title search
      url = `https://poetrydb.org/title/${encodeURIComponent(query)}`;
      response = await fetch(url);
    }
    
    if (!response.ok) {
      // If title search fails, try lines search
      url = `https://poetrydb.org/lines/${encodeURIComponent(query)}`;
      response = await fetch(url);
    }
    
    if (!response.ok) {
      return [];
    }
    
    const poems = await response.json();
    
    // PoetryDB returns an object with status: "Not found" if no results
    if (poems.status && poems.status === "Not found") {
      return [];
    }
    
    // Limit to first 10 results and ensure we have the required fields
    return Array.isArray(poems) ? poems.slice(0, 10).map(poem => ({
      title: poem.title || "Untitled",
      author: poem.author || "Unknown",
      lines: poem.lines || [],
      linecount: poem.linecount || poem.lines?.length || 0
    })) : [];
    
  } catch (error) {
    console.error("PoetryDB search error:", error);
    return [];
  }
}