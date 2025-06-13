import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { analyzeRequestSchema, themeSchema, type Theme } from "@shared/schema";
import { GoogleGenerativeAI } from "@google/generative-ai";
import multer from "multer";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY || "");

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
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedMimeTypes = [
      'text/plain',
      'text/markdown',
      'application/rtf',
      'text/rtf',
      'text/csv',
      'application/json'
    ];
    const allowedExtensions = ['.txt', '.md', '.rtf', '.csv', '.json'];
    
    const hasValidMimeType = allowedMimeTypes.includes(file.mimetype);
    const hasValidExtension = allowedExtensions.some(ext => 
      file.originalname.toLowerCase().endsWith(ext)
    );
    
    if (hasValidMimeType || hasValidExtension) {
      cb(null, true);
    } else {
      cb(new Error('Only text files (.txt, .md, .rtf, .csv, .json) are allowed'));
    }
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Analysis endpoint with progress tracking
  app.post("/api/analyze", async (req, res) => {
    try {
      const { title, author, sourceText, customThemes } = analyzeRequestSchema.parse(req.body);

      // Set up SSE headers
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
      });

      const sendProgress = (progress: number, status: string) => {
        res.write(`data: ${JSON.stringify({ progress, status })}\n\n`);
      };

      try {
        sendProgress(0, 'Starting analysis...');
        
        // Call Gemini to analyze the text with progress callback
        const themes = await analyzeTextWithGemini(sourceText, customThemes, sendProgress);
        
        sendProgress(95, 'Storing results...');
        
        // Store the analysis
        const analysis = await storage.createAnalysis({
          title: title || null,
          author: author || null,
          sourceText,
          themes,
        });

        sendProgress(100, 'Complete');
        res.write(`data: ${JSON.stringify({ complete: true, analysis })}\n\n`);
        res.end();
        
      } catch (error) {
        console.error("Analysis error:", error);
        res.write(`data: ${JSON.stringify({ error: error instanceof Error ? error.message : "Failed to analyze text" })}\n\n`);
        res.end();
      }
    } catch (error) {
      console.error("Request parsing error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to parse request" 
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

      // Call Gemini to analyze the poem
      const themes = await analyzeTextWithGemini(sourceText);
      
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

  // Debug endpoint to test file upload
  app.post("/api/debug-upload", upload.single('textFile'), async (req, res) => {
    try {
      console.log("=== DEBUG UPLOAD START ===");
      console.log("Request body:", req.body);
      console.log("Request file:", req.file ? "File present" : "No file");
      
      if (req.file) {
        console.log("File details:", {
          originalname: req.file.originalname,
          mimetype: req.file.mimetype,
          size: req.file.size,
          buffer_length: req.file.buffer.length
        });
        
        let text: string;
        
        // Check if the file is actually a PDF (even if named .txt)
        const isPDF = req.file.buffer.subarray(0, 4).toString() === '%PDF';
        
        if (isPDF) {
          console.log("DEBUG: Detected PDF file - cannot extract text directly");
          text = "PDF file detected - requires conversion to plain text format";
        } else {
          text = req.file.buffer.toString('utf8');
        }
        
        console.log("Text extracted:", text.length, "characters");
        console.log("First 500 chars:", text.substring(0, 500));
        
        return res.json({
          success: true,
          fileInfo: {
            name: req.file.originalname,
            size: req.file.size,
            textLength: text.length,
            preview: text.substring(0, 200)
          }
        });
      } else {
        return res.status(400).json({ error: "No file uploaded" });
      }
    } catch (error) {
      console.error("Debug upload error:", error);
      return res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Upload and analyze text file
  app.post("/api/upload-file", upload.single('textFile'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Text file is required" });
      }

      console.log("Processing file:", req.file.originalname);
      console.log("File size:", req.file.size, "bytes");
      console.log("File mimetype:", req.file.mimetype);
      
      let fileText: string;
      
      // Check if the file is actually a PDF (even if named .txt)
      const isPDF = req.file.buffer.subarray(0, 4).toString() === '%PDF';
      
      if (isPDF) {
        console.log("Detected PDF file - requesting plain text conversion...");
        return res.status(400).json({ 
          message: "Your file contains PDF data instead of readable text. Please use the PDF converter tool above to extract the text content, then upload the resulting .txt file." 
        });
      } else {
        // Extract text from regular text file
        fileText = req.file.buffer.toString('utf8');
      }
      
      console.log("Extracted text length:", fileText.length, "characters");
      console.log("First 200 characters of extracted text:", fileText.substring(0, 200));
      
      if (fileText.trim().length < 100) {
        console.log("File text too short:", fileText.trim().length, "characters");
        return res.status(400).json({ 
          message: "File contains insufficient text for analysis (minimum 100 characters)" 
        });
      }

      // Use full text for analysis - chunking will handle large files
      const textForAnalysis = fileText;

      // Parse custom themes if provided
      const customThemes = req.body.customThemes ? 
        JSON.parse(req.body.customThemes) : undefined;

      const themes = await analyzeTextWithGemini(textForAnalysis, customThemes);
      
      const analysis = await storage.createAnalysis({
        title: req.body.title || req.file.originalname.replace(/\.[^/.]+$/, ""),
        author: req.body.author || null,
        sourceText: textForAnalysis,
        themes
      });

      res.json(analysis);
    } catch (error) {
      console.error("File analysis error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to analyze file" 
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

// Function to estimate token count (approximate)
function estimateTokenCount(text: string): number {
  return Math.ceil(text.length / 4); // Rough estimate: 1 token ≈ 4 characters
}

// Function to split text into chunks
function splitTextIntoChunks(text: string, maxTokens: number = 4000): string[] {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const chunks: string[] = [];
  let currentChunk = '';
  
  for (const sentence of sentences) {
    const testChunk = currentChunk + sentence + '.';
    if (estimateTokenCount(testChunk) > maxTokens && currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
      currentChunk = sentence + '.';
    } else {
      currentChunk = testChunk;
    }
  }
  
  if (currentChunk.trim().length > 0) {
    chunks.push(currentChunk.trim());
  }
  
  return chunks;
}

async function analyzeTextWithGemini(sourceText: string, customThemes?: string[], progressCallback?: (progress: number, status: string) => void): Promise<Theme[]> {
  try {
    const estimatedTokens = estimateTokenCount(sourceText);
    console.log(`Text analysis starting - length: ${sourceText.length} characters, estimated tokens: ${estimatedTokens}`);
    console.log(`First 100 chars being analyzed: "${sourceText.substring(0, 100)}..."`);
    
    // If text is too large, split into chunks
    if (estimatedTokens > 1500) {
      console.log('Text too large, splitting into chunks...');
      const chunks = splitTextIntoChunks(sourceText, 1200);
      console.log(`Split into ${chunks.length} chunks`);
      
      const allThemes: Theme[] = [];
      
      for (let i = 0; i < chunks.length; i++) {
        console.log(`Analyzing chunk ${i + 1}/${chunks.length} (${chunks[i].length} chars)`);
        
        // Send progress update
        if (progressCallback) {
          const progress = Math.round((i / chunks.length) * 90); // Use 90% for analysis, 10% for storage
          progressCallback(progress, `Analyzing chunk ${i + 1} of ${chunks.length}...`);
        }
        
        const chunkThemes = await analyzeChunk(chunks[i], customThemes, i + 1);
        console.log(`Chunk ${i + 1} returned ${chunkThemes.length} themes`);
        allThemes.push(...chunkThemes);
      }
      
      console.log(`Total themes before merging: ${allThemes.length}`);
      // Merge similar themes and consolidate quotes
      const mergedThemes = mergeThemes(allThemes);
      console.log(`Final merged themes: ${mergedThemes.length}`);
      return mergedThemes;
    } else {
      // Analyze normally for smaller texts
      console.log('Text small enough for single analysis');
      const themes = await analyzeChunk(sourceText, customThemes);
      console.log(`Single analysis returned ${themes.length} themes`);
      return themes;
    }
  } catch (error) {
    console.error("Groq analysis error:", error);
    throw new Error("Failed to analyze text with AI. Please check your API key and try again.");
  }
}

async function analyzeChunk(sourceText: string, customThemes?: string[], chunkNumber?: number): Promise<Theme[]> {
  try {
    const customThemeInstructions = customThemes && customThemes.length > 0 
      ? `\n\nAdditionally, the user has requested analysis of these specific themes: ${customThemes.join(', ')}. Please include analysis of these themes if they are present in the text, along with other major themes you identify.`
      : '';
    
    const chunkPrefix = chunkNumber ? `(Part ${chunkNumber} of larger text) ` : '';
    
    const prompt = `Analyze this text and return ONLY valid JSON. Each theme needs exactly 5 quotes with detailed analysis.${customThemeInstructions}

Text: "${chunkPrefix}${sourceText}"

For each quote, provide:
- text: exact quote from the source
- context: detailed 3+ sentence analysis explaining how this quote supports the theme, its significance, and literary meaning
- technique: name and detailed description of the literary device used

Include as many quotes as you can find that support each theme. Do not limit yourself to 5 quotes per theme.

CRITICAL: Return ONLY valid JSON with no additional text or markdown. Use this exact structure:
{"themes":[{"id":"theme1","title":"Theme Name","description":"Theme description","quotes":[{"text":"quote1","context":"Detailed analysis explaining the quote significance.","lineNumbers":"1","technique":{"name":"technique1","description":"Technique explanation."}},{"text":"quote2","context":"Another detailed analysis.","lineNumbers":"2","technique":{"name":"technique2","description":"Technique explanation."}},{"text":"quote3","context":"Analysis.","lineNumbers":"3","technique":{"name":"technique3","description":"Technique explanation."}}]}]}

DO NOT include any other text, explanations, or markdown formatting. Return ONLY the JSON object.`;

    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });
    
    const response = await Promise.race([
      model.generateContent({
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `You are a literary analysis expert. Analyze texts to identify themes, extract supporting quotes, and explain literary techniques. CRITICAL: Each theme must have exactly 5 quotes, and each quote must have its own technique embedded within it. Always respond with valid JSON following the exact structure provided.

${prompt}`
              }
            ]
          }
        ]
      }),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), 60000)
      )
    ]) as any;

    let content = response.response.text() || "{}";
    console.log('Raw Gemini response:', content);
    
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
    
    console.log('Cleaned content for parsing:', content);
    
    // Clean up malformed JSON from Gemini responses
    content = content
      .replace(/\\"/g, '"') // Remove escaped quotes
      .replace(/",\s*"}/g, '"}') // Fix malformed object endings
      .replace(/",\s*"]/g, '"]') // Fix malformed array endings
      .replace(/{\s*"id":\s*"([^"]*)\\\s*",\s*\\\s*"title":/g, '{"id":"$1","title":') // Fix corrupted id/title
      .replace(/,(\s*[}\]])/g, '$1') // Remove trailing commas
      .replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":'); // Quote unquoted keys
    
    console.log('Final content before parsing:', content.substring(0, 500) + '...');
    
    let result;
    try {
      result = JSON.parse(content);
    } catch (parseError) {
      console.log('JSON parse failed, attempting simplified extraction');
      
      // Extract just the themes portion and rebuild minimal structure
      const titleMatch = content.match(/"title":\s*"([^"]+)"/);
      const descMatch = content.match(/"description":\s*"([^"]+)"/);
      const textMatch = content.match(/"text":\s*"([^"]+)"/);
      
      if (titleMatch || descMatch || textMatch) {
        result = {
          themes: [
            {
              id: "theme1",
              title: titleMatch ? titleMatch[1] : "Literary Theme",
              description: descMatch ? descMatch[1] : "Theme extracted from analysis",
              quotes: [
                {
                  text: textMatch ? textMatch[1] : "Quote from the text",
                  context: "Analysis of this quote reveals important literary elements.",
                  lineNumbers: "1",
                  technique: {
                    name: "Literary Device",
                    description: "The technique enhances the meaning and impact of the text."
                  }
                }
              ]
            }
          ]
        };
      } else {
        throw new Error('Could not extract any meaningful content from AI response');
      }
    }
    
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
    console.error("Chunk analysis error:", error);
    throw new Error("Failed to analyze text chunk with AI.");
  }
}

// Function to merge themes from multiple chunks
function mergeThemes(allThemes: Theme[]): Theme[] {
  const mergedThemesMap = new Map<string, Theme>();
  
  for (const theme of allThemes) {
    const key = theme.title.toLowerCase();
    
    if (mergedThemesMap.has(key)) {
      // Merge quotes from similar themes
      const existing = mergedThemesMap.get(key)!;
      const allQuotes = [...existing.quotes, ...theme.quotes];
      
      // Keep all quotes when merging
      const selectedQuotes = allQuotes;
      
      mergedThemesMap.set(key, {
        ...existing,
        quotes: selectedQuotes,
        description: existing.description.length > theme.description.length ? existing.description : theme.description
      });
    } else {
      mergedThemesMap.set(key, theme);
    }
  }
  
  // Convert back to array, filter themes with more than 5 quotes, and add colors
  const finalThemes = Array.from(mergedThemesMap.values())
    .filter(theme => theme.quotes.length > 5)
    .map((theme, index) => ({
      ...theme,
      color: THEME_COLORS[index % THEME_COLORS.length]
    }));
  
  return finalThemes;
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