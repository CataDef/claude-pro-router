const OPUS_PATTERNS = [
  /\b(debug|fix\s+(this|the|my)|error|bug|crash|exception|traceback|stack\s*trace)\b/i,
  /\b(architect|design\s+system|system\s+design|infrastructure|scalab)/i,
  /\b(analyz|deep\s+dive|in[\s-]depth|comprehensive|thorough\s+review|audit)\b/i,
  /\b(refactor|code\s+review|review\s+(this|my)\s+code|optimize\s+(this|my)\s+code)\b/i,
  /\b(write\s+(a\s+)?(detailed|comprehensive|technical)\s+(report|document|spec|proposal))\b/i,
  /\b(step[\s-]by[\s-]step|explain\s+in\s+detail|compare\s+and\s+contrast|pros?\s+and\s+cons?)\b/i,
  /\b(security\s+audit|penetration|vulnerability|exploit|CVE)\b/i,
  /\b(machine\s+learning|neural\s+network|training\s+model|fine[\s-]tun)/i,
];

const HAIKU_PATTERNS = [
  /^(hi|hello|hey|salut|buna|ce\s+faci|howdy|sup|yo)\b/i,
  /^(what\s+is|what's|who\s+is|when\s+was|where\s+is|define|ce\s+e|cine\s+e|cand)\b/i,
  /\b(quick|simple|short|brief|fast|rapid|scurt)\b/i,
  /\b(translat|traduc)\b/i,
  /^(list|enum|enumer)\b/i,
  /\b(is\s+it|can\s+i|should\s+i|do\s+i)\b.*\?$/i,
  /\b(what\s+time|what\s+day|what\s+date|ce\s+ora|ce\s+zi)\b/i,
  /\b(weather|meteo|temperatura|vreme)\b/i,
];

export function routeModel(message, requestedModel) {
  if (requestedModel) {
    if (requestedModel.includes("opus")) return { model: "opus", reason: "client-requested" };
    if (requestedModel.includes("haiku")) return { model: "haiku", reason: "client-requested" };
    if (requestedModel.includes("sonnet")) return { model: "sonnet", reason: "client-requested" };
  }
  const text = message.trim();
  for (const p of OPUS_PATTERNS) { if (p.test(text)) return { model: "opus", reason: "complexity-match" }; }
  if (text.length > 500) {
    if (text.includes("```") || text.includes("function ") || text.includes("class ")) return { model: "opus", reason: "long-code" };
    return { model: "sonnet", reason: "long-message" };
  }
  for (const p of HAIKU_PATTERNS) { if (p.test(text)) return { model: "haiku", reason: "simplicity-match" }; }
  if (text.length < 50 && !text.includes("```")) return { model: "haiku", reason: "short-message" };
  return { model: "sonnet", reason: "default" };
}

export function getRoutingInfo(model, reason) {
  const emoji = model === "opus" ? "🔴" : model === "sonnet" ? "🟡" : "🟢";
  return emoji + " " + model + " (" + reason + ")";
}
