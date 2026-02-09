# Claude Pro Router

**Use your Claude Pro/Max subscription instead of API tokens.** An OpenAI-compatible API server that routes requests through the Claude CLI with automatic model selection.

## Why?

- **No API tokens needed** — Uses your Claude Pro or Max subscription via the CLI
- **Auto model routing** — Automatically picks the best model for each task
- **Works everywhere** — Compatible with Cursor, OpenClaw, Continue, any OpenAI SDK
- **Zero config** — Install, run, connect

## How It Works
```
Your Tool (Cursor/OpenClaw/SDK)
        | OpenAI API format
  Claude Pro Router
        | Complexity analysis
  Claude CLI (Pro/Max subscription)
        |
  Response (streamed or buffered)
```

The router analyzes each message and picks the optimal model:

| Model | When | Examples |
|-------|------|----------|
| Haiku | Simple tasks | "What is X?", translations, greetings |
| Sonnet | General tasks | Coding, writing, research (default) |
| Opus | Complex tasks | Debugging, architecture, deep analysis |

## Quick Start

### Prerequisites

1. **Claude CLI** installed and authenticated:
```bash
npm install -g @anthropic-ai/claude-code
claude login
```

2. **Active Claude Pro or Max subscription**

### Install and Run
```bash
git clone https://github.com/CataDef/claude-pro-router.git
cd claude-pro-router
npm install
npm start
```

Server starts at http://127.0.0.1:3456/v1

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| PORT | 3456 | Server port |
| CLAUDE_PRO_SECRET | claude-pro-router | API key |
| AUTO_ROUTE | true | Auto model selection |
| CLAUDE_PATH | auto-detect | Path to claude CLI |

## Connect Your Tools

### Cursor
1. Settings > Models > Add OpenAI Compatible
2. URL: http://127.0.0.1:3456/v1
3. API Key: claude-pro-router
4. Model: auto

### OpenClaw
Add to ~/.openclaw/openclaw.json under models.providers:
```json
{
  "claude-router": {
    "baseUrl": "http://127.0.0.1:3456/v1",
    "apiKey": "claude-pro-router",
    "api": "openai-completions",
    "models": [
      {"id": "auto", "name": "Claude Auto Router", "contextWindow": 200000, "maxTokens": 16384},
      {"id": "claude-opus", "name": "Claude Opus", "contextWindow": 200000, "maxTokens": 16384},
      {"id": "claude-sonnet", "name": "Claude Sonnet", "contextWindow": 200000, "maxTokens": 16384},
      {"id": "claude-haiku", "name": "Claude Haiku", "contextWindow": 200000, "maxTokens": 16384}
    ]
  }
}
```

### Python SDK
```python
from openai import OpenAI
client = OpenAI(base_url="http://127.0.0.1:3456/v1", api_key="claude-pro-router")
response = client.chat.completions.create(model="auto", messages=[{"role": "user", "content": "Hello!"}])
print(response.choices[0].message.content)
```

### curl
```bash
curl http://127.0.0.1:3456/v1/chat/completions \
  -H "Authorization: Bearer claude-pro-router" \
  -H "Content-Type: application/json" \
  -d '{"model":"auto","messages":[{"role":"user","content":"What is Node.js?"}]}'
```

## Model Routing Rules

### Opus (complex)
- Code debugging, fixing errors, tracebacks
- System architecture and design
- Comprehensive analysis and audits
- Code review and refactoring
- Security audits

### Haiku (simple)
- Greetings and small talk
- Quick factual questions
- Translations
- Short messages (under 50 chars)

### Sonnet (default)
- General coding and writing
- Research and summarization
- Everything not matching Opus or Haiku

## Run as a Service (macOS)
```bash
# Create LaunchAgent
cat > ~/Library/LaunchAgents/com.claude-pro-router.plist << 'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key><string>com.claude-pro-router</string>
    <key>ProgramArguments</key><array>
        <string>node</string>
        <string>/path/to/claude-pro-router/src/server.js</string>
    </array>
    <key>RunAtLoad</key><true/>
    <key>KeepAlive</key><true/>
</dict>
</plist>
PLIST

launchctl load ~/Library/LaunchAgents/com.claude-pro-router.plist
```

## License

MIT - Use freely, modify freely, share freely.

Created by Catalin Def.
