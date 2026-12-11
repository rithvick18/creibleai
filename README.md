# CreíbleAI

A high-stakes clinical, legal, and general reasoning workspace designed for safety, verifiability, and citation-backed intelligence.

> **Disclaimer & Privacy:** CreíbleAI is a research and demonstration workspace—it is not HIPAA-compliant and is not a substitute for licensed clinical judgment or legal counsel. Document contexts and prompts are sent directly from your browser to your selected third-party AI provider (Gemini, Mistral, or Grok) using API keys stored in `localStorage`, so avoid uploading real PHI or confidential client records.

## Overview

CreíbleAI pairs structured Chain-of-Thought reasoning with strict document grounding (**Context Lock**) and multi-provider LLM execution so professionals can analyze clinical notes, legal documents, and general queries with transparent verification status and source citations.

## Key Features

- **Three Reasoning Modes**
  - **Normal Mode**: General-purpose verified reasoning with real-time search grounding (when using Gemini).
  - **Clinical Mode**: Evidence-first medical reasoning using ICD-10/CPT terminology, SOAP-style synthesis, and conservative safety guardrails.
  - **Legal Mode**: Jurisprudential analysis with Bluebook-style citations, UPL boundaries, and statutory/precedent verification.
- **Context Lock & Document Grounding**
  - Dedicated Context Panel for clinical and legal modes with quick-load templates and custom document editing.
  - Client-side file import supporting `.pdf` (via `pdfjs-dist`), `.txt`, `.md`, `.csv`, and `.json`.
- **Multi-Provider AI Support**
  - **Google Gemini** (`@google/genai`) with Google Search grounding and source link extraction.
  - **Mistral AI** (`mistral-large-latest`, `mistral-small-latest`, `open-mixtral-8x22b`).
  - **xAI Grok** (`grok-3`, `grok-3-mini`).
- **Session & Preference Persistence**
  - Local conversation history with per-session mode and document context persistence via `localStorage`.
  - In-app provider and API key configuration modal and full settings screen.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS
- **AI & Grounding**: `@google/genai`, Mistral Chat Completions API, xAI Grok Chat Completions API
- **Document & Markdown Rendering**: `pdfjs-dist`, `react-markdown`, `lucide-react`

## Run Locally

### Prerequisites

- Node.js (v18+ recommended)
- An API key for at least one supported provider (Gemini, Mistral, or Grok)

### Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment (optional)**

   Copy `.env.example` to `.env.local` and set your Gemini API key if you want a default key preloaded:

   ```bash
   cp .env.example .env.local
   ```

   ```env
   VITE_GEMINI_API_KEY=your_api_key_here
   ```

   You can also configure Gemini, Mistral, or Grok API keys directly inside the app's Settings modal (keys are stored locally in your browser's `localStorage`).

3. **Start the development server**

   ```bash
   npm run dev
   ```

4. **Build for production**

   ```bash
   npm run build
   npm run preview
   ```

## Project Structure

```text
├── App.tsx                  # Root layout, session state, and unified query dispatch
├── services/
│   └── aiService.ts         # Multi-provider AI routing (Gemini, Mistral, Grok) & response parsing
├── utils/
│   └── fileParser.ts        # Client-side PDF and text document extraction
├── components/
│   ├── Dashboard.tsx        # Landing stage, prompt suggestions, and mode switcher
│   ├── ResponseViewer.tsx   # Chat stream, Chain-of-Thought view, citations, and attachments
│   ├── ContextPanel.tsx     # Context Lock editor and document importer
│   ├── HistorySidebar.tsx   # Session history and navigation drawer
│   ├── Header.tsx           # Top bar with mode indicator and quick settings access
│   ├── SettingsModal.tsx    # Quick API provider & key modal
│   └── SettingsScreen.tsx   # Full provider & safeguard preferences view
├── constants.ts             # Default, medical, and legal context templates
└── types.ts                 # Shared TypeScript interfaces and default model settings
```
