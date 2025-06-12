import { pgTable, text, serial, json, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const analyses = pgTable("analyses", {
  id: serial("id").primaryKey(),
  title: text("title"),
  author: text("author"),
  sourceText: text("source_text").notNull(),
  themes: json("themes").$type<Theme[]>().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Theme structure
export const themeSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  color: z.string(),
  quotes: z.array(z.object({
    text: z.string(),
    context: z.string(),
    lineNumbers: z.string().optional(),
  })),
  techniques: z.array(z.object({
    name: z.string(),
    description: z.string(),
  })),
});

export type Theme = z.infer<typeof themeSchema>;

export const insertAnalysisSchema = createInsertSchema(analyses).pick({
  title: true,
  author: true,
  sourceText: true,
  themes: true,
});

export const analyzeRequestSchema = z.object({
  title: z.string().optional(),
  author: z.string().optional(),
  sourceText: z.string().min(50, "Text must be at least 50 characters long"),
  customThemes: z.array(z.string()).optional(),
});

export type InsertAnalysis = z.infer<typeof insertAnalysisSchema>;
export type Analysis = typeof analyses.$inferSelect;
export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;
