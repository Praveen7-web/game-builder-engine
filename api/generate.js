"use strict";

const fs = require("fs");
const path = require("path");

const PROMPT_FILES = {
  v0: "v0_gate.md",
  v1: "v1_solo.md",
  v2: "v2_design.md",
  v3: "v3_dynamics.md",
  v4: "v4_multiplayer.md"
};

const MAX_IDEA_LEN = 300;
const MAX_PREV_HTML_LEN = 180000;

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function parseJsonBody(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  const raw = typeof req.body === "string"
    ? req.body
    : Buffer.isBuffer(req.body)
      ? req.body.toString("utf8")
      : await readRawBody(req);
  if (!raw || !raw.trim()) {
    throw new Error("Empty body");
  }
  return JSON.parse(raw);
}

function sanitizeSlug(raw) {
  const cleaned = String(raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32)
    .replace(/-+$/g, "");
  return cleaned || "game";
}

function stripCodeFences(text) {
  let out = String(text || "").trim();
  if (out.startsWith("```")) {
    out = out.replace(/^```[a-zA-Z0-9_-]*\s*\r?\n?/, "");
    out = out.replace(/\r?\n?```\s*$/, "");
  }
  return out.trim();
}

function extractOutermostJson(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) return null;
  return text.slice(start, end + 1);
}

function extractHtmlDocument(text) {
  const stripped = stripCodeFences(text);
  const lower = stripped.toLowerCase();
  const start = lower.indexOf("<!doctype html>");
  const end = lower.lastIndexOf("</html>");
  if (start === -1 || end === -1 || end < start) return null;
  return stripped.slice(start, end + "</html>".length);
}

function escapeUserData(idea) {
  return String(idea).replace(/<\/USER_REQUEST_DATA>/gi, "<\\/USER_REQUEST_DATA>");
}

function buildPromptText(stage, basePrompt, idea, spec, previousHtml) {
  if (stage === "v0") {
    const safeIdea = escapeUserData(idea);
    if (basePrompt.includes("<USER_REQUEST_DATA>")) {
      return basePrompt.replace(
        /<USER_REQUEST_DATA>[\s\S]*?<\/USER_REQUEST_DATA>/,
        `<USER_REQUEST_DATA>\n${safeIdea}\n</USER_REQUEST_DATA>`
      );
    }
    return `${basePrompt}\n\n<USER_REQUEST_DATA>\n${safeIdea}\n</USER_REQUEST_DATA>\n`;
  }

  const parts = [
    basePrompt,
    "",
    "# AUTO-FILLED INPUT SPEC (JSON)",
    JSON.stringify(spec, null, 2)
  ];

  if (previousHtml) {
    parts.push(
      "",
      "# PREVIOUS STAGE SOURCE CODE",
      previousHtml
    );
  }

  parts.push(
    "",
    "# STRICT OUTPUT REQUIREMENT",
    "Return ONE complete, self-contained HTML file starting with <!DOCTYPE html> and ending with </html>.",
    "Do NOT truncate code, omit sections, or leave placeholders or // TODO (except empty NETWORK hooks)."
  );

  return parts.join("\n");
}

function extractGeminiText(data) {
  const parts = data &&
    data.candidates &&
    data.candidates[0] &&
    data.candidates[0].content &&
    Array.isArray(data.candidates[0].content.parts)
      ? data.candidates[0].content.parts
      : [];

  return parts
    .filter((part) => part && part.thought !== true && typeof part.text === "string")
    .map((part) => part.text)
    .join("");
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "Method not allowed. Use POST." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const gateModel = process.env.GATE_MODEL;
  const buildModel = process.env.BUILD_MODEL;

  if (!apiKey || !gateModel || !buildModel) {
    return sendJson(res, 500, {
      error: "Server is missing required environment variables (GEMINI_API_KEY, GATE_MODEL, BUILD_MODEL)."
    });
  }

  let body;
  try {
    body = await parseJsonBody(req);
  } catch (err) {
    return sendJson(res, 400, { error: "Invalid JSON request body." });
  }

  const stage = body && typeof body.stage === "string" ? body.stage.trim() : "";
  if (!Object.prototype.hasOwnProperty.call(PROMPT_FILES, stage)) {
    return sendJson(res, 400, { error: "Invalid stage. Allowed values: v0, v1, v2, v3, v4." });
  }

  const isGate = stage === "v0";
  const idea = typeof body.idea === "string" ? body.idea.trim() : "";
  const spec = body.spec && typeof body.spec === "object" && !Array.isArray(body.spec) ? body.spec : null;
  const previousHtml = typeof body.previousHtml === "string" ? body.previousHtml : "";

  if (isGate) {
    if (idea.length < 1 || idea.length > MAX_IDEA_LEN) {
      return sendJson(res, 400, {
        error: `Field 'idea' must be a non-empty string up to ${MAX_IDEA_LEN} characters.`
      });
    }
  } else {
    if (!spec) {
      return sendJson(res, 400, { error: "Field 'spec' object is required for stages v1-v4." });
    }
    if (stage !== "v1") {
      if (!previousHtml || previousHtml.length > MAX_PREV_HTML_LEN) {
        return sendJson(res, 400, {
          error: `Field 'previousHtml' is required for stages v2-v4 and must be <= ${MAX_PREV_HTML_LEN} characters.`
        });
      }
    } else if (previousHtml.length > MAX_PREV_HTML_LEN) {
      return sendJson(res, 400, {
        error: `Field 'previousHtml' must be <= ${MAX_PREV_HTML_LEN} characters.`
      });
    }
  }

  let basePrompt;
  try {
    const promptPath = path.join(process.cwd(), "prompts", PROMPT_FILES[stage]);
    basePrompt = fs.readFileSync(promptPath, "utf8");
  } catch (err) {
    return sendJson(res, 500, { error: `Failed to load prompt file for stage '${stage}'.` });
  }

  const model = isGate ? gateModel : buildModel;
  const promptText = buildPromptText(stage, basePrompt, idea, spec, previousHtml);

  const generationConfig = {
    maxOutputTokens: isGate ? 2048 : 32768
  };
  if (isGate) {
    generationConfig.responseMimeType = "application/json";
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  let upstreamRes;
  let upstreamText;
  try {
    upstreamRes = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: promptText }] }],
        generationConfig
      })
    });
    upstreamText = await upstreamRes.text();
  } catch (err) {
    return sendJson(res, 502, { error: "Failed to reach upstream Gemini API." });
  }

  let upstreamData = null;
  try {
    upstreamData = JSON.parse(upstreamText);
  } catch (err) {
    upstreamData = null;
  }

  if (!upstreamRes.ok) {
    const msg = (upstreamData && upstreamData.error && upstreamData.error.message)
      ? upstreamData.error.message
      : `Upstream Gemini API error (HTTP ${upstreamRes.status}).`;
    return sendJson(res, upstreamRes.status, { error: msg });
  }

  const modelText = extractGeminiText(upstreamData);
  if (!modelText) {
    return sendJson(res, 502, { error: "Model returned an empty response." });
  }

  if (isGate) {
    const cleaned = stripCodeFences(modelText);
    const jsonSlice = extractOutermostJson(cleaned);
    if (!jsonSlice) {
      return sendJson(res, 502, { error: "Gate model did not return valid JSON." });
    }

    let gate;
    try {
      gate = JSON.parse(jsonSlice);
    } catch (err) {
      return sendJson(res, 502, { error: "Failed to parse gate JSON output." });
    }

    if (!gate || (gate.verdict !== "YES" && gate.verdict !== "NO")) {
      return sendJson(res, 502, { error: "Gate JSON missing valid 'verdict' ('YES' or 'NO')." });
    }

    if (gate.verdict === "YES") {
      const s = gate.spec && typeof gate.spec === "object" && !Array.isArray(gate.spec) ? gate.spec : {};
      const slug = sanitizeSlug(s.slug || s.title);
      gate.spec = {
        ...s,
        slug,
        bestKey: `gbe:${slug}:best:v1`,
        muteKey: `gbe:${slug}:muted:v1`,
        pvpKey: `gbe:${slug}:pvp:v1`
      };
    } else {
      delete gate.spec;
    }

    return sendJson(res, 200, { stage, model, gate });
  }

  const html = extractHtmlDocument(modelText);
  if (!html || !/<canvas\b/i.test(html)) {
    return sendJson(res, 502, {
      error: "Model output was incomplete or missing a <canvas> element."
    });
  }

  return sendJson(res, 200, { stage, model, html });
};
