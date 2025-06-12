import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { analyzeRequestSchema, themeSchema, type Theme } from "@shared/schema";
import Groq from "groq-sdk";
import multer from "multer";
const pdfParse = require("pdf-parse");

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

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  },
});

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

  // Upload and analyze PDF endpoint
  app.post("/api/upload-pdf", upload.single('pdf'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "PDF file is required" });
      }

      console.log("Processing PDF file:", req.file.originalname);
      
      // Extract text from PDF
      const pdfData = await pdfParse(req.file.buffer);
      const extractedText = pdfData.text.trim();
      
      if (extractedText.length < 100) {
        return res.status(400).json({ 
          message: "PDF contains insufficient text for analysis" 
        });
      }

      // Limit text size for analysis (first 10,000 characters)
      const textForAnalysis = extractedText.substring(0, 10000);
      
      console.log("Extracted text length:", extractedText.length, "characters");
      console.log("Text for analysis length:", textForAnalysis.length, "characters");

      // Parse custom themes if provided
      const customThemes = req.body.customThemes ? 
        JSON.parse(req.body.customThemes) : undefined;

      const themes = await analyzeTextWithGroq(textForAnalysis, customThemes);
      
      const analysis = await storage.createAnalysis({
        title: req.file.originalname.replace('.pdf', ''),
        author: null,
        sourceText: textForAnalysis,
        themes
      });

      res.json(analysis);
    } catch (error) {
      console.error("PDF analysis error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to analyze PDF" 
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
    
    const prompt = `Analyze this text and return ONLY valid JSON. Each theme needs exactly 5 quotes with techniques.${customThemeInstructions}

Text: "${sourceText}"

Return this exact structure:
{"themes":[{"id":"theme1","title":"Theme Name","description":"Theme description","quotes":[{"text":"quote1","context":"explanation","lineNumbers":"1","technique":{"name":"technique1","description":"how used"}},{"text":"quote2","context":"explanation","lineNumbers":"2","technique":{"name":"technique2","description":"how used"}},{"text":"quote3","context":"explanation","lineNumbers":"3","technique":{"name":"technique3","description":"how used"}},{"text":"quote4","context":"explanation","lineNumbers":"4","technique":{"name":"technique4","description":"how used"}},{"text":"quote5","context":"explanation","lineNumbers":"5","technique":{"name":"technique5","description":"how used"}}]}]}`;

    const response = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "system",
          content: "You are a literary analysis expert. Analyze texts to identify themes, extract supporting quotes, and explain literary techniques. CRITICAL: Each theme must have exactly 5 quotes, and each quote must have its own technique embedded within it. Always respond with valid JSON following the exact structure provided."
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
    
    // Extract JSON from any surrounding text - find the largest complete JSON object
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      content = jsonMatch[0];
      // Find the last complete closing brace to handle truncated responses
      let braceCount = 0;
      let lastValidIndex = -1;
      for (let i = 0; i < content.length; i++) {
        if (content[i] === '{') braceCount++;
        if (content[i] === '}') {
          braceCount--;
          if (braceCount === 0) {
            lastValidIndex = i;
          }
        }
      }
      if (lastValidIndex > -1) {
        content = content.substring(0, lastValidIndex + 1);
      }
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
    let allResults: any[] = [];
    
    // Try exact title search
    try {
      const response = await fetch(`https://poetrydb.org/title/${encodeURIComponent(query)}`);
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data)) {
          allResults = [...allResults, ...data];
        }
      }
    } catch (e) {}
    
    // Try exact author search
    try {
      const response = await fetch(`https://poetrydb.org/author/${encodeURIComponent(query)}`);
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data)) {
          allResults = [...allResults, ...data];
        }
      }
    } catch (e) {}
    
    // Remove duplicates based on title and author
    const uniqueResults = allResults.filter((poem, index, arr) => 
      arr.findIndex(p => p.title === poem.title && p.author === poem.author) === index
    );
    
    // Return results limited to 10
    return uniqueResults.slice(0, 10).map(poem => ({
      title: poem.title || "Untitled",
      author: poem.author || "Unknown", 
      lines: poem.lines || [],
      linecount: poem.linecount || poem.lines?.length || 0
    }));
    
  } catch (error) {
    console.error("PoetryDB search error:", error);
    return [];
  }
}