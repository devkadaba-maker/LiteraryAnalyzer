# Literary Analysis Application v2

## Overview

This is a full-stack web application that provides AI-powered literary analysis for text documents. The application allows users to upload or paste literary texts and receive detailed analysis including theme identification, quote extraction, and literary technique detection using Google's Generative AI. Version 2 ensures minimum 2 themes per analysis with quality-focused quote extraction.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **UI Framework**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design system
- **State Management**: TanStack React Query for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ESM modules
- **API Design**: RESTful endpoints with JSON responses
- **File Handling**: Multer for text file uploads (txt, md, rtf, csv, json)
- **AI Integration**: Google Generative AI for literary analysis
- **Development**: Hot reload with Vite integration

### Data Storage Solutions
- **Database**: PostgreSQL with Drizzle ORM
- **Provider**: Neon Database (serverless PostgreSQL)
- **Schema**: Type-safe database schema with Zod validation
- **Development Storage**: In-memory storage for development/testing
- **Migrations**: Drizzle Kit for database migrations

## Key Components

### Literary Analysis Engine
- **AI Provider**: Google Generative AI (Gemini 2.0 Flash)
- **Analysis Features**:
  - Theme identification with custom theme support
  - Supporting quote extraction with context (4-5 quotes per theme)
  - Literary technique detection (metaphors, symbolism, etc.)
  - Custom themes bypass quote filtering requirements
  - Real-time progress tracking via Server-Sent Events
  - Structured JSON response format with schema validation
- **Input Validation**: Minimum 50 characters, file size limits (5MB)
- **Text Processing**: Automatic chunking for large texts with token estimation

### User Interface Components
- **Analysis Interface**: Multi-tab interface for text input, file upload, and poetry search
- **Theme Display**: Color-coded theme cards with gradient backgrounds
- **Progress Tracking**: Real-time analysis progress with status updates
- **Responsive Design**: Mobile-first approach with adaptive layouts

### File Processing
- **Supported Formats**: Plain text, Markdown, RTF, CSV, JSON
- **Upload Limits**: 5MB maximum file size
- **Text Extraction**: Buffer-to-string conversion for uploaded files
- **Validation**: MIME type and extension checking

## Data Flow

1. **Input Processing**: User provides text via direct input, file upload, or poetry search
2. **Validation**: Text length and format validation on both client and server
3. **AI Analysis**: Text sent to Google Generative AI with structured prompts
4. **Response Processing**: AI response parsed and validated against schema
5. **Storage**: Analysis results saved to database with metadata
6. **Display**: Results rendered as interactive theme cards with quotes and techniques

## External Dependencies

### AI Services
- **Google Generative AI**: Primary analysis engine
- **API Key**: Required environment variable `GOOGLE_AI_API_KEY`

### Database
- **Neon Database**: Serverless PostgreSQL provider
- **Connection**: `DATABASE_URL` environment variable required

### UI Libraries
- **Radix UI**: Headless component primitives
- **Lucide React**: Icon library
- **React Icons**: Additional icon sets
- **Tailwind CSS**: Utility-first styling

## Deployment Strategy

### Development Environment
- **Runtime**: Node.js 20
- **Database**: PostgreSQL 16
- **Hot Reload**: Vite middleware integration
- **Error Handling**: Runtime error overlay for development

### Production Build
- **Frontend**: Vite build to `dist/public`
- **Backend**: ESBuild bundle to `dist/index.js`
- **Deployment**: Replit autoscale deployment
- **Port Configuration**: Internal port 5000, external port 80

### Environment Configuration
- **Development**: `NODE_ENV=development` with tsx for TypeScript execution
- **Production**: `NODE_ENV=production` with compiled JavaScript
- **Database**: Automatic migration with `drizzle-kit push`

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

- **June 15, 2025 - Sophisticated Literary Techniques**: Integrated comprehensive database of 100+ advanced literary techniques from academic source, including Chiasmus, Synecdoche, Metonymy, Litotes, Zeugma, Anaphora, Epistrophe, and other sophisticated devices for professional-level analysis
- **June 13, 2025 - Version 2 Release**: Updated application to v2 with guaranteed minimum 2 themes per analysis, improved quote quality selection (4-6 quotes per theme), enhanced duplicate prevention, and fallback theme generation for comprehensive literary analysis
- **June 13, 2025 - Quote Quality Enhancement**: Modified AI prompts to focus on high-impact, meaningful quotes rather than extracting every line, with improved analysis depth and literary technique identification
- **June 13, 2025 - Duplicate Prevention**: Implemented global quote tracking system to prevent duplicate quotes across themes and ensure unique analysis content
- **June 13, 2025 - Custom Themes Implementation**: Added custom theme analysis functionality where users can specify themes like "Love and Beauty" and "Time and Mortality" that bypass the standard 5+ quotes filtering requirement
- **June 13, 2025 - SSE Parsing Fix**: Resolved Server-Sent Events parsing issues for large analysis results by implementing separate endpoint fetching pattern to avoid JSON truncation
- **June 13, 2025 - Schema Validation**: Enhanced theme validation with proper color field assignment and improved fallback parsing for malformed AI responses
- **June 13, 2025 - Progress Tracking**: Implemented real-time analysis progress updates showing chunk processing status to users via SSE
- **June 13, 2025 - Initial setup**: Core literary analysis application with Google Gemini AI integration

## Changelog

Changelog:
- June 13, 2025. Initial setup