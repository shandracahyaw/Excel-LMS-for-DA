import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Parse JSON request bodies
app.use(express.json());

// Initialize Gemini client lazily to avoid crashing on start if the key is missing
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not defined. Please configure it in your Secrets panel.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// AI Assistant Endpoint
app.post("/api/gemini", async (req, res) => {
  try {
    const { prompt, context } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required." });
    }

    const ai = getGeminiClient();

    const systemInstruction = `Anda adalah Asisten Ahli Excel & Data Analysis profesional.
Tugas Anda adalah membantu pengguna memahami pintasan (shortcuts), rumus Excel (seperti VLOOKUP, XLOOKUP, INDEX, MATCH, IF, IFS, TRIM, PROPER, dll.), dan langkah-langkah data analisis di Microsoft Excel.
Berikan penjelasan yang taktis, elegan, dan solutif.
Gunakan bahasa Indonesia yang ramah, profesional, dan mudah dipahami.
Fokuskan jawaban pada dataset Retail Sales yang memiliki kolom berikut:
- Order ID (Format: OD-1001, OD-1002, dll.)
- Date (Format Tanggal: DD/MM/YYYY)
- Customer Name (Teks nama pelanggan)
- Product Category (Elektronik, Pakaian, Rumah Tangga, Buku)
- Sales (Angka penjualan)
- Quantity (Jumlah barang)
- Status (Paid, Pending, Refunded, atau Kosong)

Berikan format jawaban yang rapi menggunakan Markdown, sertakan formula Excel yang siap disalin dalam block kode, beserta penjelasan singkat kegunaan shortcut/rumus tersebut secara praktis.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        { text: `Context about current dataset state:\n${JSON.stringify(context || {})}` },
        { text: prompt }
      ],
      config: {
        systemInstruction,
        temperature: 0.7,
      }
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    res.status(500).json({
      error: error.message || "Terjadi kesalahan internal pada server saat menghubungi Gemini API."
    });
  }
});

// Main async function to start the full-stack server
async function main() {
  if (process.env.NODE_ENV !== "production") {
    // Setup Vite middleware in development
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve static assets from dist/ in production
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] running on http://localhost:${PORT} under NODE_ENV=${process.env.NODE_ENV || "development"}`);
  });
}

main().catch((err) => {
  console.error("Failed to start full-stack server:", err);
});
