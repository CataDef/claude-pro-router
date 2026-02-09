---
name: claude-pro-router
description: "Routes AI requests through Claude CLI (Pro/Max subscription) with automatic model selection. Haiku for quick tasks, Sonnet for general work, Opus for complex debugging and architecture. No API tokens needed."
---

# Claude Pro Router — OpenClaw Skill

## What This Does
Routes your OpenClaw requests through Claude CLI instead of the Anthropic API.
Uses your Claude Pro/Max subscription (flat monthly fee) instead of paying per-token.

## Setup
1. Install Claude CLI: npm install -g @anthropic-ai/claude-code && claude login
2. Clone and start: git clone https://github.com/CataDef/claude-pro-router.git && cd claude-pro-router && npm install && npm start
3. Add provider to openclaw.json and set as default model: claude-router/auto

## Auto-Routing
- Opus: debugging, architecture, complex analysis
- Haiku: greetings, simple questions, translations
- Sonnet: everything else (default)
