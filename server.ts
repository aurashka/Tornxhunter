import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
// import { fileURLToPath } from "url";

// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Proxy for Weav3r API
  app.get("/api/marketplace/:itemId", async (req: any, res: any) => {
    const { itemId } = req.params;
    const url = `https://weav3r.dev/api/marketplace/${itemId}`;

    try {
      const response = await fetch(url);
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("Weav3r API Proxy Error:", error);
      res.status(500).json({ error: "Failed to fetch from Weav3r API" });
    }
  });

  // Proxy for Torn API to avoid CORS issues
  app.get("/api/torn/*", async (req: any, res: any) => {
    const tornPath = req.params[0];
    const queryParams = new URLSearchParams(req.query as any).toString();
    const url = `https://api.torn.com/${tornPath}?${queryParams}`;

    try {
      const response = await fetch(url);
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("Torn API Proxy Error:", error);
      res.status(500).json({ error: "Failed to fetch from Torn API" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: any, res: any) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
