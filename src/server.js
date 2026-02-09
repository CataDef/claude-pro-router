#!/usr/bin/env node
import express from "express";
import { callClaude, streamClaude, findClaude } from "./claude-cli.js";
import { routeModel, getRoutingInfo } from "./router.js";

const app = express();
app.use(express.json({ limit: "10mb" }));

const PORT = process.env.PORT || process.env.CLAUDE_PRO_PORT || 3456;
const SECRET = process.env.CLAUDE_PRO_SECRET || process.env.API_KEY || "claude-pro-router";
const AUTO_ROUTE = process.env.AUTO_ROUTE !== "false";

function extractText(content) {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map(function(block) {
      if (typeof block === "string") return block;
      if (block.type === "text" && block.text) return block.text;
      if (block.text) return block.text;
      if (block.content) return extractText(block.content);
      return "";
    }).filter(Boolean).join("\n");
  }
  return String(content || "");
}

function sendChunk(res, data) {
  res.write("data: " + JSON.stringify(data) + "\n\n");
}

app.get("/health", function(req, res) {
  res.json({ status: "ok", service: "claude-pro-router", version: "1.0.0", autoRoute: AUTO_ROUTE });
});

app.get("/v1/models", function(req, res) {
  res.json({ object: "list", data: [
    { id: "auto", object: "model", owned_by: "claude-pro-router", created: Date.now() },
    { id: "claude-opus", object: "model", owned_by: "anthropic", created: Date.now() },
    { id: "claude-sonnet", object: "model", owned_by: "anthropic", created: Date.now() },
    { id: "claude-haiku", object: "model", owned_by: "anthropic", created: Date.now() },
  ]});
});

app.post("/v1/chat/completions", async function(req, res) {
  var authHeader = req.headers.authorization;
  if (authHeader && authHeader !== "Bearer " + SECRET) {
    return res.status(401).json({ error: { message: "Invalid API key", type: "auth_error" } });
  }
  var requestedModel = req.body.model;
  var messages = req.body.messages;
  var stream = req.body.stream;
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: { message: "messages array is required" } });
  }

  var systemPrompt = "";
  var userPrompt = "";
  var lastUserMsg = "";
  for (var k = 0; k < messages.length; k++) {
    var msg = messages[k];
    var text = extractText(msg.content);
    if (msg.role === "system") systemPrompt += text + "\n";
    else if (msg.role === "user") { userPrompt += text + "\n"; lastUserMsg = text; }
    else if (msg.role === "assistant") userPrompt += "[Previous]: " + text + "\n";
  }

  var claudeModel, routeInfo;
  if (AUTO_ROUTE && (!requestedModel || requestedModel === "auto")) {
    var route = routeModel(lastUserMsg);
    claudeModel = route.model;
    routeInfo = getRoutingInfo(route.model, route.reason);
  } else {
    if (requestedModel && requestedModel.indexOf("opus") >= 0) claudeModel = "opus";
    else if (requestedModel && requestedModel.indexOf("haiku") >= 0) claudeModel = "haiku";
    else claudeModel = "sonnet";
    routeInfo = "-> " + claudeModel + " (requested)";
  }

  var requestId = "chatcmpl-" + Date.now();
  var created = Math.floor(Date.now() / 1000);
  var modelName = "claude-" + claudeModel;

  console.log("[" + new Date().toISOString() + "] " + routeInfo + " | msgs=" + messages.length + " stream=" + !!stream + " | " + lastUserMsg.substring(0, 80));

  try {
    if (stream) {
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders();
      sendChunk(res, { id: requestId, object: "chat.completion.chunk", created: created, model: modelName, choices: [{ index: 0, delta: { role: "assistant", content: "" }, finish_reason: null }] });

      var fullText = await streamClaude(systemPrompt, userPrompt, claudeModel, function(text) {
        sendChunk(res, { id: requestId, object: "chat.completion.chunk", created: created, model: modelName, choices: [{ index: 0, delta: { content: text }, finish_reason: null }] });
      });

      sendChunk(res, { id: requestId, object: "chat.completion.chunk", created: created, model: modelName, choices: [{ index: 0, delta: {}, finish_reason: "stop" }], usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 } });
      res.write("data: [DONE]\n\n");
      res.end();
      console.log("[" + new Date().toISOString() + "] done " + claudeModel + " | " + fullText.length + " chars");
    } else {
      var response = await callClaude(systemPrompt, userPrompt, claudeModel);
      res.json({ id: requestId, object: "chat.completion", created: created, model: modelName, choices: [{ index: 0, message: { role: "assistant", content: response }, finish_reason: "stop" }], usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 } });
      console.log("[" + new Date().toISOString() + "] done " + claudeModel + " | " + response.length + " chars");
    }
  } catch (err) {
    console.error("[" + new Date().toISOString() + "] Error: " + err.message);
    if (stream) {
      try { res.setHeader("Content-Type", "text/event-stream; charset=utf-8"); res.flushHeaders(); } catch(e) {}
      sendChunk(res, { id: requestId, object: "chat.completion.chunk", created: created, model: modelName, choices: [{ index: 0, delta: { content: "[Error: " + err.message + "]" }, finish_reason: "stop" }] });
      res.write("data: [DONE]\n\n");
      res.end();
    } else {
      res.status(500).json({ error: { message: err.message, type: "server_error" } });
    }
  }
});

async function start() {
  try { await findClaude(); } catch (err) { console.error("\n" + err.message); process.exit(1); }
  app.listen(PORT, "127.0.0.1", function() {
    console.log("\n  Claude Pro Router v1.0.0");
    console.log("  http://127.0.0.1:" + PORT + "/v1");
    console.log("  Auto-Route: " + (AUTO_ROUTE ? "ON" : "OFF") + "\n");
  });
}

start();
