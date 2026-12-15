require("dotenv").config();
const express = require("express");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const API_KEY = (process.env.GEMINI_API_KEY || "").trim();
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image";

app.disable("x-powered-by");
app.use(express.json({ limit: "18mb" }));
app.use(express.static(path.join(__dirname, "public"), {
  etag: true,
  maxAge: "1h"
}));

function requireKey(req, res, next) {
  if (!API_KEY || API_KEY === "BU_YERGA_YANGI_API_KALIT") {
    return res.status(503).json({
      error: "API kalit sozlanmagan. Loyihaning asosiy papkasidagi .env faylini to‘ldiring."
    });
  }
  next();
}

function cleanContents(messages) {
  if (!Array.isArray(messages)) throw new Error("Xabarlar ro‘yxati noto‘g‘ri.");
  return messages.slice(-20).map((m) => {
    const role = m.role === "model" ? "model" : "user";
    if (!Array.isArray(m.parts)) throw new Error("Xabar tarkibi noto‘g‘ri.");
    const parts = m.parts.slice(0, 8).map((p) => {
      if (typeof p.text === "string") return { text: p.text.slice(0, 30000) };
      if (p.inlineData && typeof p.inlineData.data === "string") {
        const mimeType = String(p.inlineData.mimeType || "");
        if (!["image/png","image/jpeg","image/webp","image/gif"].includes(mimeType)) {
          throw new Error("Rasm formati qo‘llab-quvvatlanmaydi.");
        }
        if (p.inlineData.data.length > 14_000_000) throw new Error("Rasm hajmi juda katta.");
        return { inlineData: { mimeType, data: p.inlineData.data } };
      }
      throw new Error("Xabar turi qo‘llab-quvvatlanmaydi.");
    });
    return { role, parts };
  });
}

async function callGemini(model, body) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(API_KEY)}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(90000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error?.message || `Google AI xatosi: HTTP ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return data;
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true, configured: Boolean(API_KEY && API_KEY !== "BU_YERGA_YANGI_API_KALIT"), model: MODEL });
});

app.post("/api/chat", requireKey, async (req, res) => {
  try {
    const { messages, systemPrompt } = req.body || {};
    const contents = cleanContents(messages);
    if (!contents.length) return res.status(400).json({ error: "Kamida bitta xabar yuboring." });
    const data = await callGemini(MODEL, {
      systemInstruction: { parts: [{ text: String(systemPrompt || "Sen RAYA AI yordamchisisan. O‘zbek tilida aniq va foydali javob ber.").slice(0, 12000) }] },
      contents,
      generationConfig: { temperature: 0.7, maxOutputTokens: 8192 }
    });
    const answer = data?.candidates?.[0]?.content?.parts
      ?.filter(p => typeof p.text === "string").map(p => p.text).join("\n").trim();
    if (!answer) return res.status(502).json({ error: "Model javob qaytarmadi. Keyinroq qayta urinib ko‘ring." });
    res.json({ answer, model: MODEL });
  } catch (err) {
    console.error("Chat error:", err.message);
    res.status(err.status && err.status < 500 ? err.status : 502).json({
      error: err.name === "TimeoutError" ? "So‘rov vaqti tugadi. Qayta urinib ko‘ring." : err.message
    });
  }
});

app.post("/api/image", requireKey, async (req, res) => {
  try {
    const prompt = String(req.body?.prompt || "").trim().slice(0, 3000);
    if (!prompt) return res.status(400).json({ error: "Rasm tavsifini kiriting." });
    const data = await callGemini(IMAGE_MODEL, {
      contents: [{ role: "user", parts: [{ text: `Create a high-quality image based on this description: ${prompt}` }] }],
      generationConfig: { responseModalities: ["IMAGE", "TEXT"] }
    });
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const imagePart = parts.find(p => p.inlineData?.data);
    if (!imagePart) {
      const text = parts.filter(p => p.text).map(p => p.text).join(" ");
      return res.status(502).json({ error: text || "Rasm modeli tasvir qaytarmadi. Model mavjudligini tekshiring." });
    }
    res.json({ image: `data:${imagePart.inlineData.mimeType || "image/png"};base64,${imagePart.inlineData.data}` });
  } catch (err) {
    console.error("Image error:", err.message);
    res.status(err.status && err.status < 500 ? err.status : 502).json({ error: err.message });
  }
});

app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.listen(PORT, () => {
  console.log(`RAYA AI ishga tushdi: http://localhost:${PORT}`);
  if (!API_KEY) console.warn("Diqqat: .env faylida GEMINI_API_KEY sozlanmagan.");
});
