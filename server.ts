import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));

// Lazy initializer for the Gemini AI SDK to prevent startup crashes if the key is missing
let aiInstance: GoogleGenAI | null = null;
function getAI(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY environment variable is required. Please verify your API key is correctly configured in Settings > Secrets."
    );
  }
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiInstance;
}

// API Route: Find Courts with Google Maps Grounding
app.post("/api/courts/search", async (req, res) => {
  try {
    const { query, latitude, longitude } = req.body;
    const ai = getAI();

    // Default search center is Islamabad, Pakistan if not provided by geolocation
    const lat = latitude || 33.6844;
    const lng = longitude || 73.0479;

    const searchQuery = query
      ? `Find Padel tennis courts or Padel clubs matching "${query}" in Pakistan. List active venues, address details, phone or contact if available, pricing context, and outstanding features.`
      : "Find major Padel tennis courts or Padel clubs in Pakistan. Provide a comprehensive list with locations across key cities like Islamabad, Lahore, Karachi, Rawalpindi, Faisalabad, and Peshawar. Include active clubs, their notable features, and estimated court configurations.";

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: searchQuery,
      config: {
        tools: [{ googleMaps: {} }],
        toolConfig: {
          retrievalConfig: {
            latLng: {
              latitude: Number(lat),
              longitude: Number(lng),
            },
          },
        },
      },
    });

    const text = response.text || "";
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    
    // Always extract and return grounding maps links
    const mapsLinks = groundingChunks
      .map((chunk: any) => {
        const title = chunk?.web?.title || chunk?.maps?.title || null;
        const uri = chunk?.web?.uri || chunk?.maps?.uri || null;
        if (uri) {
          return { title: title || "View Court Map", uri };
        }
        return null;
      })
      .filter(Boolean);

    res.json({
      success: true,
      text,
      mapsLinks,
    });
  } catch (error: any) {
    console.error("Error in /api/courts/search:", error);
    res.status(500).json({
      success: false,
      error: error.message || "An unexpected error occurred while searching for courts.",
    });
  }
});

// API Route: Generate High-Quality Padel Images
app.post("/api/image/generate", async (req, res) => {
  try {
    const { prompt, aspectRatio, imageSize } = req.body;
    const ai = getAI();

    if (!prompt) {
      return res.status(400).json({ success: false, error: "Prompt is required" });
    }

    // Enhance prompt to match Padel tennis context elegantly
    const enhancedPrompt = `A high-quality, professional ${aspectRatio === "16:9" ? "cinematic panoramic landscape banner" : "vibrant custom graphic design card"} featuring: ${prompt}. Clean composition, modern sports aesthetics, dramatic lighting, suitable for a professional Padel Tennis portal in Pakistan.`;

    // Note: We use the user-requested gemini-3-pro-image-preview model for high-quality image generation.
    // This model requires a billing-enabled API key.
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-image-preview",
      contents: enhancedPrompt,
      config: {
        imageConfig: {
          aspectRatio: aspectRatio || "1:1",
          imageSize: imageSize || "1K", // "1K", "2K", "4K"
        },
      },
    });

    let base64Image = null;
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          base64Image = part.inlineData.data;
          break;
        }
      }
    }

    if (!base64Image) {
      // Fallback: search for any text explaining or if no image was returned
      const textPart = response.candidates?.[0]?.content?.parts?.find((p: any) => p.text)?.text || "";
      throw new Error(textPart || "The AI model did not generate an image part. Please try another prompt.");
    }

    res.json({
      success: true,
      imageUrl: `data:image/png;base64,${base64Image}`,
    });
  } catch (error: any) {
    console.error("Error in /api/image/generate:", error);
    res.status(500).json({
      success: false,
      error: error.message || "An error occurred during high-quality image generation.",
    });
  }
});

// API Route: AI Assistant / Padel Coach Chat
app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body; // Array of { role: 'user'|'model', text: string }
    const ai = getAI();

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ success: false, error: "Messages array is required" });
    }

    // Format chat history for the modern SDK
    const contents = messages.map((m: any) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.text }],
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction:
          "You are an expert AI Padel Coach and Club Advisor for Padel Pakistan. You provide deep training advice, explain padel rules, recommend gear, suggest tactics (such as bandeja, chiquita, vibora), and help players find suitable clubs and partners in Pakistan. Keep your advice professional, structured, encouraging, and clear.",
      },
    });

    res.json({
      success: true,
      text: response.text || "",
    });
  } catch (error: any) {
    console.error("Error in /api/chat:", error);
    res.status(500).json({
      success: false,
      error: error.message || "An unexpected error occurred in AI coach chat.",
    });
  }
});

// Serve frontend assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Padel Pakistan Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
