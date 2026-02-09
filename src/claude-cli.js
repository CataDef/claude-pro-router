import { spawn } from "child_process";

const CLAUDE_PATHS = [
  process.env.CLAUDE_PATH,
  "claude",
  process.env.HOME + "/.nvm/versions/node/" + process.version + "/bin/claude",
  "/usr/local/bin/claude",
  "/opt/homebrew/bin/claude",
].filter(Boolean);

let claudePath = null;

export async function findClaude() {
  if (claudePath) return claudePath;
  for (const p of CLAUDE_PATHS) {
    try {
      const proc = spawn(p, ["--version"], { timeout: 5000 });
      const result = await new Promise((resolve) => {
        let out = "";
        proc.stdout.on("data", (c) => (out += c));
        proc.on("close", (code) => resolve(code === 0 ? out.trim() : null));
        proc.on("error", () => resolve(null));
      });
      if (result) { claudePath = p; console.log("[Claude CLI] Found: " + p + " (" + result + ")"); return claudePath; }
    } catch (e) { continue; }
  }
  throw new Error("Claude CLI not found. Install: npm install -g @anthropic-ai/claude-code && claude login");
}

function stripAnsi(str) {
  return str.replace(/\x1B\[[0-9;]*[a-zA-Z]/g, "").replace(/\x1B\].*?\x07/g, "").replace(/[\x00-\x09\x0B\x0C\x0E-\x1F]/g, "");
}

export function callClaude(systemPrompt, userPrompt, model, timeoutMs) {
  timeoutMs = timeoutMs || 120000;
  return new Promise(async (resolve, reject) => {
    const cli = await findClaude();
    const args = ["-p", "--model", model, "--output-format", "text"];
    if (systemPrompt && systemPrompt.trim()) args.push("--system-prompt", systemPrompt.trim());
    const proc = spawn(cli, args, { env: Object.assign({}, process.env, { NO_COLOR: "1", TERM: "dumb", FORCE_COLOR: "0" }), timeout: timeoutMs });
    let stdout = "";
    proc.stdin.write(userPrompt.trim());
    proc.stdin.end();
    proc.stdout.on("data", function(c) { stdout += c.toString(); });
    proc.stderr.on("data", function() {});
    proc.on("close", function() { resolve(stripAnsi(stdout).trim()); });
    proc.on("error", reject);
  });
}

export function streamClaude(systemPrompt, userPrompt, model, onChunk, timeoutMs) {
  timeoutMs = timeoutMs || 120000;
  return new Promise(async (resolve, reject) => {
    const cli = await findClaude();
    const args = ["-p", "--model", model, "--output-format", "text"];
    if (systemPrompt && systemPrompt.trim()) args.push("--system-prompt", systemPrompt.trim());
    const proc = spawn(cli, args, { env: Object.assign({}, process.env, { NO_COLOR: "1", TERM: "dumb", FORCE_COLOR: "0" }), timeout: timeoutMs });
    proc.stdin.write(userPrompt.trim());
    proc.stdin.end();
    let fullText = "";
    proc.stdout.on("data", function(chunk) {
      const text = stripAnsi(chunk.toString("utf-8"));
      if (text) { onChunk(text); fullText += text; }
    });
    proc.stderr.on("data", function() {});
    proc.on("close", function() { resolve(fullText); });
    proc.on("error", reject);
  });
}
