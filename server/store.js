import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDirectory = path.join(__dirname, "data");
const storePath = path.join(dataDirectory, "tracker-store.json");

function hashAccessCode(accessCode) {
  return crypto.createHash("sha256").update(accessCode).digest("hex");
}

async function ensureStoreFile() {
  await fs.mkdir(dataDirectory, { recursive: true });

  try {
    await fs.access(storePath);
  } catch {
    await fs.writeFile(
      storePath,
      JSON.stringify({ trackers: {} }, null, 2),
      "utf8"
    );
  }
}

async function readStore() {
  await ensureStoreFile();
  const rawStore = await fs.readFile(storePath, "utf8");
  return JSON.parse(rawStore);
}

async function writeStore(store) {
  await fs.writeFile(storePath, JSON.stringify(store, null, 2), "utf8");
}

function normalizeShareId(shareId) {
  return shareId
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

export async function openTrackerSession({
  shareId,
  accessCode,
  createIfMissing,
  initialState
}) {
  const normalizedShareId = normalizeShareId(shareId);

  if (!normalizedShareId) {
    throw new Error("Share ID is required.");
  }

  if (!accessCode?.trim()) {
    throw new Error("Access code is required.");
  }

  const hashedAccessCode = hashAccessCode(accessCode.trim());
  const store = await readStore();
  const existingTracker = store.trackers[normalizedShareId];

  if (!existingTracker) {
    if (!createIfMissing) {
      return null;
    }

    const nextTracker = {
      shareId: normalizedShareId,
      accessCodeHash: hashedAccessCode,
      settings: initialState?.settings ?? null,
      actions: initialState?.actions ?? [],
      updatedAt: new Date().toISOString()
    };

    store.trackers[normalizedShareId] = nextTracker;
    await writeStore(store);
    return nextTracker;
  }

  if (existingTracker.accessCodeHash !== hashedAccessCode) {
    throw new Error("The access code did not match this shared tracker.");
  }

  return existingTracker;
}

export async function saveTrackerState({
  shareId,
  accessCode,
  settings,
  actions
}) {
  const normalizedShareId = normalizeShareId(shareId);

  if (!normalizedShareId) {
    throw new Error("Share ID is required.");
  }

  if (!accessCode?.trim()) {
    throw new Error("Access code is required.");
  }

  const store = await readStore();
  const existingTracker = store.trackers[normalizedShareId];

  if (!existingTracker) {
    throw new Error("Shared tracker not found.");
  }

  if (existingTracker.accessCodeHash !== hashAccessCode(accessCode.trim())) {
    throw new Error("The access code did not match this shared tracker.");
  }

  const nextTracker = {
    ...existingTracker,
    settings,
    actions,
    updatedAt: new Date().toISOString()
  };

  store.trackers[normalizedShareId] = nextTracker;
  await writeStore(store);
  return nextTracker;
}
