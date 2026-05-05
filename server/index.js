import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openTrackerSession, saveTrackerState } from "./store.js";

const app = express();
const port = Number(process.env.PORT ?? 4000);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
const distDirectory = path.join(projectRoot, "dist");

app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_, response) => {
  response.json({ ok: true, date: new Date().toISOString() });
});

app.post("/api/tracker/session", async (request, response) => {
  try {
    const tracker = await openTrackerSession(request.body);

    if (!tracker) {
      response.status(404).json({
        message:
          "Shared tracker not found. Check the share ID, or create it first."
      });
      return;
    }

    response.json({
      shareId: tracker.shareId,
      settings: tracker.settings,
      actions: tracker.actions,
      updatedAt: tracker.updatedAt
    });
  } catch (error) {
    response.status(400).json({ message: error.message });
  }
});

app.put("/api/tracker", async (request, response) => {
  try {
    const tracker = await saveTrackerState(request.body);

    response.json({
      shareId: tracker.shareId,
      settings: tracker.settings,
      actions: tracker.actions,
      updatedAt: tracker.updatedAt
    });
  } catch (error) {
    response.status(400).json({ message: error.message });
  }
});

if (fs.existsSync(distDirectory)) {
  app.use(express.static(distDirectory));
  app.get("*", (_, response) => {
    response.sendFile(path.join(distDirectory, "index.html"));
  });
}

app.listen(port, () => {
  console.log(`BabyMedTrack server running on http://localhost:${port}`);
});
