import express from "express";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import {
  buildAdminOverview,
  csvEscape,
  emptyBundle,
  ensureUserBundle,
  getAdminEnvConfig,
  getAdminStatus,
  getSessionByToken,
  hashSecret,
  issueSession,
  loadStore,
  revokeAllUserSessions,
  revokeSession,
  safeCompareStrings,
  sanitizeUser,
  saveStore,
  verifySecret,
  type AuthSession,
  type StoredDataBundle,
  type StoredPlant,
} from "./server/store.ts";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

function extractBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== "string") return null;
  if (!header.toLowerCase().startsWith("bearer ")) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

function getAuthenticatedSession(req: express.Request): AuthSession | null {
  return getSessionByToken(extractBearerToken(req));
}

function requireUser(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
) {
  const session = getAuthenticatedSession(req);
  if (!session || session.role !== "user") {
    res.status(401).json({ error: "Please sign in to continue." });
    return;
  }
  const store = loadStore();
  const user = store.users.find((u) => u.id === session.userId);
  if (!user || !user.isActive) {
    revokeSession(session.token);
    res.status(403).json({ error: "Your account is currently deactivated. Contact an administrator." });
    return;
  }
  (req as express.Request & { authSession: AuthSession }).authSession = session;
  next();
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
) {
  const session = getAuthenticatedSession(req);
  if (!session) {
    res.status(401).json({ error: "Administrator sign-in required." });
    return;
  }
  if (session.role !== "admin") {
    res.status(403).json({ error: "Access denied. Administrator privileges required." });
    return;
  }
  (req as express.Request & { authSession: AuthSession }).authSession = session;
  next();
}

const VALID_SUNLIGHT = new Set([
  "Low Light",
  "Indirect Light",
  "Bright Indirect",
  "Partial Sun",
  "Full Sun",
]);
const VALID_HEALTH = new Set(["Healthy", "Needs Attention", "Diseased"]);

function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

const DISEASE_SCHEMA = {
  type: "object",
  properties: {
    isPlantImage: {
      type: "boolean",
      description: "True if the photo clearly depicts a plant, leaf, stem, flower, or fruit.",
    },
    imageQuality: {
      type: "string",
      enum: ["clear", "unclear"],
      description: "Whether the image is clear enough to assess plant health.",
    },
    plantName: {
      type: "string",
      description: "Common name (and scientific name if recognizable), or 'Unknown plant' if not identifiable.",
    },
    diseaseName: {
      type: "string",
      description: "Specific disease or pest condition detected, 'No Disease Detected' if healthy, or 'Unable to Assess' if unclear.",
    },
    healthStatus: {
      type: "string",
      enum: ["Healthy", "Needs Attention", "Diseased", "Unclear"],
      description: "Overall plant health assessment.",
    },
    confidence: {
      type: "number",
      description: "Confidence estimate from 0 to 100 as an integer.",
    },
    summary: {
      type: "string",
      description: "Concise plain-language summary of what is visible in the leaf photo.",
    },
    symptoms: {
      type: "array",
      items: { type: "string" },
      description: "Observable visual symptoms on the leaf or plant.",
    },
    possibleCauses: {
      type: "array",
      items: { type: "string" },
      description: "Likely environmental, fungal, bacterial, viral, or pest causes.",
    },
    recommendedTreatment: {
      type: "array",
      items: { type: "string" },
      description: "Actionable step-by-step treatment advice.",
    },
    preventionMethods: {
      type: "array",
      items: { type: "string" },
      description: "Preventive care practices to keep the plant healthy.",
    },
    careTip: {
      type: "string",
      description: "One short practical daily care tip for this plant.",
    },
  },
  required: [
    "isPlantImage",
    "imageQuality",
    "plantName",
    "diseaseName",
    "healthStatus",
    "confidence",
    "summary",
    "symptoms",
    "possibleCauses",
    "recommendedTreatment",
    "preventionMethods",
    "careTip",
  ],
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

async function createServer() {
  // Initialize persistent store on boot
  loadStore();

  const app = express();
  app.use(express.json({ limit: "15mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.get("/api/categories", (_req, res) => {
    const store = loadStore();
    res.json({ categories: store.categories });
  });

  // --- User Authentication Endpoints ---
  app.post("/api/auth/register", (req, res) => {
    const body = req.body as {
      fullName?: unknown;
      email?: unknown;
      mobile?: unknown;
      password?: unknown;
    };
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const mobile = typeof body.mobile === "string" ? body.mobile.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (fullName.length < 2) {
      res.status(400).json({ error: "Full name must be at least 2 characters." });
      return;
    }
    if (!validateEmail(email)) {
      res.status(400).json({ error: "Please enter a valid email address." });
      return;
    }
    const digits = mobile.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) {
      res.status(400).json({ error: "Please enter a valid mobile number (7–15 digits)." });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: "Password must be at least 6 characters." });
      return;
    }

    const store = loadStore();
    if (store.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }

    const { salt, hash } = hashSecret(password);
    const newUser = {
      id: `user-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      fullName,
      email,
      mobile,
      role: "user" as const,
      isActive: true,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);
    store.userData[newUser.id] = emptyBundle();
    saveStore(store);

    const session = issueSession(newUser.id, newUser.email, "user");
    res.status(201).json({
      token: session.token,
      user: sanitizeUser(newUser),
      data: store.userData[newUser.id],
    });
  });

  app.post("/api/auth/login", (req, res) => {
    const body = req.body as { email?: unknown; password?: unknown };
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!validateEmail(email) || !password) {
      res.status(400).json({ error: "Enter a valid email and password." });
      return;
    }

    const store = loadStore();
    const user = store.users.find((u) => u.email.toLowerCase() === email && u.role !== "admin");
    if (!user) {
      res.status(401).json({ error: "No user account found with this email address." });
      return;
    }
    if (!verifySecret(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: "Incorrect password. Please try again." });
      return;
    }
    if (!user.isActive) {
      res.status(403).json({
        error: "Your account has been deactivated by an administrator. Please contact support.",
      });
      return;
    }

    const session = issueSession(user.id, user.email, "user");
    const data = ensureUserBundle(store, user.id);
    res.json({
      token: session.token,
      user: sanitizeUser(user),
      data,
    });
  });

  app.post("/api/auth/demo", (_req, res) => {
    const store = loadStore();
    const demoUser = store.users.find((u) => u.id === "user-demo-maya");
    if (!demoUser) {
      res.status(404).json({ error: "Demo account is unavailable." });
      return;
    }
    if (!demoUser.isActive) {
      res.status(403).json({
        error: "The demo account is currently deactivated by an administrator.",
      });
      return;
    }
    const session = issueSession(demoUser.id, demoUser.email, "user");
    const data = ensureUserBundle(store, demoUser.id);
    res.json({
      token: session.token,
      user: sanitizeUser(demoUser),
      data,
    });
  });

  app.post("/api/auth/forgot-password", (req, res) => {
    const body = req.body as { email?: unknown; newPassword?: unknown };
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

    if (!validateEmail(email)) {
      res.status(400).json({ error: "Enter a valid account email." });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({ error: "New password must be at least 6 characters." });
      return;
    }

    const store = loadStore();
    const user = store.users.find((u) => u.email.toLowerCase() === email && u.role !== "admin");
    if (!user) {
      res.status(404).json({ error: "No user account matches this email." });
      return;
    }

    const { salt, hash } = hashSecret(newPassword);
    user.passwordSalt = salt;
    user.passwordHash = hash;
    saveStore(store);
    revokeAllUserSessions(user.id);
    res.json({ ok: true });
  });

  app.post("/api/auth/logout", (req, res) => {
    revokeSession(extractBearerToken(req));
    res.json({ ok: true });
  });

  // --- Authenticated User Endpoints ---
  app.get("/api/me", requireUser, (req, res) => {
    const session = (req as express.Request & { authSession: AuthSession }).authSession;
    const store = loadStore();
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(404).json({ error: "Account not found." });
      return;
    }
    res.json({
      user: sanitizeUser(user),
      data: ensureUserBundle(store, user.id),
      categories: store.categories,
    });
  });

  app.put("/api/me/profile", requireUser, (req, res) => {
    const session = (req as express.Request & { authSession: AuthSession }).authSession;
    const body = req.body as {
      fullName?: unknown;
      email?: unknown;
      mobile?: unknown;
      avatarUrl?: unknown;
    };
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const mobile = typeof body.mobile === "string" ? body.mobile.trim() : "";
    const avatarUrl =
      typeof body.avatarUrl === "string" &&
      (body.avatarUrl === "" ||
        body.avatarUrl.startsWith("/src/assets/") ||
        body.avatarUrl.startsWith("data:image/"))
        ? body.avatarUrl
        : undefined;

    if (fullName.length < 2) {
      res.status(400).json({ error: "Full name must be at least 2 characters." });
      return;
    }
    if (!validateEmail(email)) {
      res.status(400).json({ error: "Please enter a valid email address." });
      return;
    }
    const digits = mobile.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) {
      res.status(400).json({ error: "Please enter a valid mobile number (7–15 digits)." });
      return;
    }

    const store = loadStore();
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(404).json({ error: "Account not found." });
      return;
    }
    const conflict = store.users.some(
      (u) => u.id !== user.id && u.email.toLowerCase() === email,
    );
    if (conflict) {
      res.status(409).json({ error: "Another account already uses this email address." });
      return;
    }

    user.fullName = fullName;
    user.email = email;
    user.mobile = mobile;
    if (body.avatarUrl !== undefined) {
      user.avatarUrl = avatarUrl || undefined;
    }
    saveStore(store);
    res.json({ user: sanitizeUser(user) });
  });

  app.put("/api/me/password", requireUser, (req, res) => {
    const session = (req as express.Request & { authSession: AuthSession }).authSession;
    const body = req.body as { currentPassword?: unknown; newPassword?: unknown };
    const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

    if (!currentPassword || newPassword.length < 6) {
      res.status(400).json({ error: "Enter your current password and a new password (6+ chars)." });
      return;
    }

    const store = loadStore();
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(404).json({ error: "Account not found." });
      return;
    }
    if (!verifySecret(currentPassword, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: "Current password is incorrect." });
      return;
    }
    const { salt, hash } = hashSecret(newPassword);
    user.passwordSalt = salt;
    user.passwordHash = hash;
    saveStore(store);
    res.json({ ok: true });
  });

  app.get("/api/me/data", requireUser, (req, res) => {
    const session = (req as express.Request & { authSession: AuthSession }).authSession;
    const store = loadStore();
    res.json({
      data: ensureUserBundle(store, session.userId),
      categories: store.categories,
    });
  });

  app.put("/api/me/data", requireUser, (req, res) => {
    const session = (req as express.Request & { authSession: AuthSession }).authSession;
    const body = req.body as { data?: Partial<StoredDataBundle> };
    if (!body.data || typeof body.data !== "object" || !Array.isArray(body.data.plants)) {
      res.status(400).json({ error: "Invalid plant data payload." });
      return;
    }
    const incoming = body.data;
    const store = loadStore();
    store.userData[session.userId] = {
      plants: Array.isArray(incoming.plants) ? incoming.plants : [],
      wateringSchedules: Array.isArray(incoming.wateringSchedules) ? incoming.wateringSchedules : [],
      wateringLogs: Array.isArray(incoming.wateringLogs) ? incoming.wateringLogs : [],
      fertilizerSchedules: Array.isArray(incoming.fertilizerSchedules) ? incoming.fertilizerSchedules : [],
      fertilizerLogs: Array.isArray(incoming.fertilizerLogs) ? incoming.fertilizerLogs : [],
      diseaseHistory: Array.isArray(incoming.diseaseHistory) ? incoming.diseaseHistory : [],
      notifications: Array.isArray(incoming.notifications) ? incoming.notifications : [],
      activities: Array.isArray(incoming.activities) ? incoming.activities : [],
    };
    saveStore(store);
    res.json({ ok: true });
  });

  // --- Administrator Authentication & RBAC Endpoints ---
  app.get("/api/admin/status", (_req, res) => {
    const store = loadStore();
    res.json(getAdminStatus(store));
  });

  app.post("/api/admin/bootstrap", (req, res) => {
    const store = loadStore();
    const env = getAdminEnvConfig();
    if (env.password) {
      res.status(403).json({
        error: "Administrator credentials are already configured via environment secrets.",
      });
      return;
    }
    if (store.adminCredential) {
      res.status(403).json({
        error: "Administrator account has already been claimed. Please sign in.",
      });
      return;
    }

    const body = req.body as { email?: unknown; password?: unknown; confirmPassword?: unknown };
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";

    if (!validateEmail(email)) {
      res.status(400).json({ error: "Enter a valid administrator email address." });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: "Administrator password must be at least 8 characters." });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: "Passwords do not match." });
      return;
    }

    const { salt, hash } = hashSecret(password);
    store.adminCredential = {
      email,
      passwordSalt: salt,
      passwordHash: hash,
      claimedAt: new Date().toISOString(),
    };
    saveStore(store);

    const session = issueSession("admin-root", email, "admin");
    res.status(201).json({
      token: session.token,
      admin: {
        id: "admin-root",
        email,
        fullName: "Administrator",
        role: "admin",
      },
    });
  });

  app.post("/api/admin/login", (req, res) => {
    const body = req.body as { email?: unknown; password?: unknown };
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!validateEmail(email) || !password) {
      res.status(400).json({ error: "Enter your administrator email and password." });
      return;
    }

    const store = loadStore();
    const env = getAdminEnvConfig();

    // Environment-configured credentials always take precedence
    if (env.password) {
      const emailOk = !env.email || safeCompareStrings(email, env.email);
      const passOk = safeCompareStrings(password, env.password);
      if (!emailOk || !passOk) {
        res.status(401).json({ error: "Invalid administrator credentials." });
        return;
      }
      const session = issueSession("admin-root", email, "admin");
      res.json({
        token: session.token,
        admin: {
          id: "admin-root",
          email,
          fullName: "Administrator",
          role: "admin",
        },
      });
      return;
    }

    if (!store.adminCredential) {
      res.status(409).json({
        error: "Administrator password has not been set up yet. Complete first-run setup first.",
      });
      return;
    }

    const emailMatch = safeCompareStrings(email, store.adminCredential.email.toLowerCase());
    const passMatch = verifySecret(
      password,
      store.adminCredential.passwordSalt,
      store.adminCredential.passwordHash,
    );
    if (!emailMatch || !passMatch) {
      res.status(401).json({ error: "Invalid administrator credentials." });
      return;
    }

    const session = issueSession("admin-root", store.adminCredential.email, "admin");
    res.json({
      token: session.token,
      admin: {
        id: "admin-root",
        email: store.adminCredential.email,
        fullName: "Administrator",
        role: "admin",
      },
    });
  });

  app.get("/api/admin/overview", requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({ stats: buildAdminOverview(store), categories: store.categories });
  });

  app.get("/api/admin/users", requireAdmin, (req, res) => {
    const store = loadStore();
    const q = typeof req.query.search === "string" ? req.query.search.trim().toLowerCase() : "";
    const users = store.users
      .filter((u) => u.role !== "admin")
      .filter((u) => {
        if (!q) return true;
        return (
          u.fullName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.mobile.toLowerCase().includes(q)
        );
      })
      .map((u) => {
        const bundle = store.userData[u.id] || emptyBundle();
        return {
          ...sanitizeUser(u),
          plantCount: bundle.plants.length,
          scanCount: bundle.diseaseHistory.length,
          wateringScheduleCount: bundle.wateringSchedules.length,
          fertilizerScheduleCount: bundle.fertilizerSchedules.length,
        };
      });
    res.json({ users });
  });

  app.patch("/api/admin/users/:userId/status", requireAdmin, (req, res) => {
    const { userId } = req.params;
    const body = req.body as { isActive?: unknown };
    if (typeof body.isActive !== "boolean") {
      res.status(400).json({ error: "isActive boolean is required." });
      return;
    }
    const store = loadStore();
    const user = store.users.find((u) => u.id === userId && u.role !== "admin");
    if (!user) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    user.isActive = body.isActive;
    saveStore(store);
    if (!body.isActive) {
      revokeAllUserSessions(user.id);
    }
    res.json({ user: sanitizeUser(user) });
  });

  app.get("/api/admin/plants", requireAdmin, (_req, res) => {
    const store = loadStore();
    const plants = [];
    for (const user of store.users.filter((u) => u.role !== "admin")) {
      const bundle = store.userData[user.id] || emptyBundle();
      for (const plant of bundle.plants) {
        plants.push({
          ...plant,
          ownerId: user.id,
          ownerName: user.fullName,
          ownerEmail: user.email,
        });
      }
    }
    res.json({ plants, categories: store.categories });
  });

  app.post("/api/admin/plants", requireAdmin, (req, res) => {
    const body = req.body as Partial<StoredPlant> & { ownerId?: unknown };
    const ownerId = typeof body.ownerId === "string" ? body.ownerId : "";
    const store = loadStore();
    const owner = store.users.find((u) => u.id === ownerId && u.role !== "admin");
    if (!owner) {
      res.status(404).json({ error: "Selected owner account not found." });
      return;
    }
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) {
      res.status(400).json({ error: "Plant name is required." });
      return;
    }
    const category =
      typeof body.category === "string" && body.category.trim()
        ? body.category.trim()
        : store.categories[0] || "Indoor Plants";
    const sunlight =
      typeof body.sunlight === "string" && VALID_SUNLIGHT.has(body.sunlight)
        ? (body.sunlight as StoredPlant["sunlight"])
        : "Bright Indirect";
    const healthStatus =
      typeof body.healthStatus === "string" && VALID_HEALTH.has(body.healthStatus)
        ? (body.healthStatus as StoredPlant["healthStatus"])
        : "Healthy";
    const photoUrl =
      typeof body.photoUrl === "string" &&
      (body.photoUrl === "" ||
        body.photoUrl.startsWith("/src/assets/") ||
        body.photoUrl.startsWith("data:image/"))
        ? body.photoUrl
        : "";

    const newPlant: StoredPlant = {
      id: `plant-admin-${Date.now()}`,
      name,
      scientificName: typeof body.scientificName === "string" ? body.scientificName.trim() : undefined,
      photoUrl,
      category,
      plantingDate:
        typeof body.plantingDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.plantingDate)
          ? body.plantingDate
          : new Date().toISOString().slice(0, 10),
      location: typeof body.location === "string" && body.location.trim() ? body.location.trim() : "Garden",
      soilType:
        typeof body.soilType === "string" && body.soilType.trim()
          ? body.soilType.trim()
          : "Well-draining mix",
      sunlight,
      wateringFrequencyDays: Math.max(1, Math.min(60, Number(body.wateringFrequencyDays) || 7)),
      healthStatus,
      notes: typeof body.notes === "string" ? body.notes.trim() : "",
      createdAt: new Date().toISOString(),
    };

    const bundle = ensureUserBundle(store, owner.id);
    bundle.plants.unshift(newPlant);
    bundle.activities.unshift({
      id: `act-admin-${Date.now()}`,
      kind: "plant",
      title: `Added ${newPlant.name} (Admin)`,
      detail: `${newPlant.category} · ${newPlant.location}`,
      timestamp: newPlant.createdAt,
    });
    saveStore(store);

    res.status(201).json({
      plant: {
        ...newPlant,
        ownerId: owner.id,
        ownerName: owner.fullName,
        ownerEmail: owner.email,
      },
    });
  });

  app.put("/api/admin/plants/:ownerId/:plantId", requireAdmin, (req, res) => {
    const { ownerId, plantId } = req.params;
    const body = req.body as Partial<StoredPlant>;
    const store = loadStore();
    const owner = store.users.find((u) => u.id === ownerId && u.role !== "admin");
    if (!owner) {
      res.status(404).json({ error: "Owner not found." });
      return;
    }
    const bundle = ensureUserBundle(store, owner.id);
    const idx = bundle.plants.findIndex((p) => p.id === plantId);
    if (idx === -1) {
      res.status(404).json({ error: "Plant not found." });
      return;
    }
    const existing = bundle.plants[idx];
    const updated: StoredPlant = {
      ...existing,
      name: typeof body.name === "string" && body.name.trim() ? body.name.trim() : existing.name,
      scientificName:
        typeof body.scientificName === "string" ? body.scientificName.trim() : existing.scientificName,
      category:
        typeof body.category === "string" && body.category.trim() ? body.category.trim() : existing.category,
      location:
        typeof body.location === "string" && body.location.trim() ? body.location.trim() : existing.location,
      soilType:
        typeof body.soilType === "string" && body.soilType.trim() ? body.soilType.trim() : existing.soilType,
      sunlight:
        typeof body.sunlight === "string" && VALID_SUNLIGHT.has(body.sunlight)
          ? (body.sunlight as StoredPlant["sunlight"])
          : existing.sunlight,
      healthStatus:
        typeof body.healthStatus === "string" && VALID_HEALTH.has(body.healthStatus)
          ? (body.healthStatus as StoredPlant["healthStatus"])
          : existing.healthStatus,
      wateringFrequencyDays:
        body.wateringFrequencyDays !== undefined
          ? Math.max(1, Math.min(60, Number(body.wateringFrequencyDays) || existing.wateringFrequencyDays))
          : existing.wateringFrequencyDays,
      photoUrl:
        typeof body.photoUrl === "string" &&
        (body.photoUrl === "" ||
          body.photoUrl.startsWith("/src/assets/") ||
          body.photoUrl.startsWith("data:image/"))
          ? body.photoUrl
          : existing.photoUrl,
      notes: typeof body.notes === "string" ? body.notes : existing.notes,
    };
    bundle.plants[idx] = updated;
    saveStore(store);
    res.json({
      plant: {
        ...updated,
        ownerId: owner.id,
        ownerName: owner.fullName,
        ownerEmail: owner.email,
      },
    });
  });

  app.delete("/api/admin/plants/:ownerId/:plantId", requireAdmin, (req, res) => {
    const { ownerId, plantId } = req.params;
    const store = loadStore();
    const bundle = store.userData[ownerId];
    if (!bundle) {
      res.status(404).json({ error: "Plant record not found." });
      return;
    }
    const before = bundle.plants.length;
    bundle.plants = bundle.plants.filter((p) => p.id !== plantId);
    bundle.wateringSchedules = bundle.wateringSchedules.filter((s) => s.plantId !== plantId);
    bundle.fertilizerSchedules = bundle.fertilizerSchedules.filter((s) => s.plantId !== plantId);
    if (bundle.plants.length === before) {
      res.status(404).json({ error: "Plant not found." });
      return;
    }
    saveStore(store);
    res.json({ ok: true });
  });

  app.get("/api/admin/categories", requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({ categories: store.categories });
  });

  app.post("/api/admin/categories", requireAdmin, (req, res) => {
    const body = req.body as { name?: unknown };
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (name.length < 2 || name.length > 40) {
      res.status(400).json({ error: "Category name must be between 2 and 40 characters." });
      return;
    }
    const store = loadStore();
    if (store.categories.some((c) => c.toLowerCase() === name.toLowerCase())) {
      res.status(409).json({ error: "Category already exists." });
      return;
    }
    store.categories.push(name);
    saveStore(store);
    res.status(201).json({ categories: store.categories });
  });

  app.delete("/api/admin/categories/:name", requireAdmin, (req, res) => {
    const target = decodeURIComponent(req.params.name).trim();
    const store = loadStore();
    if (store.categories.length <= 1) {
      res.status(400).json({ error: "At least one plant category must remain." });
      return;
    }
    store.categories = store.categories.filter((c) => c !== target);
    saveStore(store);
    res.json({ categories: store.categories });
  });

  app.get("/api/admin/disease-records", requireAdmin, (_req, res) => {
    const store = loadStore();
    const records = [];
    for (const user of store.users.filter((u) => u.role !== "admin")) {
      const bundle = store.userData[user.id] || emptyBundle();
      for (const scan of bundle.diseaseHistory) {
        records.push({
          ...scan,
          ownerId: user.id,
          ownerName: user.fullName,
          ownerEmail: user.email,
        });
      }
    }
    records.sort((a, b) => (a.scannedAt < b.scannedAt ? 1 : -1));
    res.json({ records });
  });

  app.delete("/api/admin/disease-records/:ownerId/:scanId", requireAdmin, (req, res) => {
    const { ownerId, scanId } = req.params;
    const store = loadStore();
    const bundle = store.userData[ownerId];
    if (!bundle) {
      res.status(404).json({ error: "Record not found." });
      return;
    }
    bundle.diseaseHistory = bundle.diseaseHistory.filter((s) => s.id !== scanId);
    saveStore(store);
    res.json({ ok: true });
  });

  app.get("/api/admin/schedules", requireAdmin, (_req, res) => {
    const store = loadStore();
    const watering = [];
    const fertilization = [];
    for (const user of store.users.filter((u) => u.role !== "admin")) {
      const bundle = store.userData[user.id] || emptyBundle();
      const plantMap = new Map(bundle.plants.map((p) => [p.id, p.name]));
      for (const ws of bundle.wateringSchedules) {
        watering.push({
          schedule: ws,
          plantName: plantMap.get(ws.plantId) || "Unknown plant",
          ownerId: user.id,
          ownerName: user.fullName,
          ownerEmail: user.email,
        });
      }
      for (const fsItem of bundle.fertilizerSchedules) {
        fertilization.push({
          schedule: fsItem,
          plantName: plantMap.get(fsItem.plantId) || "Unknown plant",
          ownerId: user.id,
          ownerName: user.fullName,
          ownerEmail: user.email,
        });
      }
    }
    res.json({ watering, fertilization });
  });

  app.get("/api/admin/reports/:type", requireAdmin, (req, res) => {
    const { type } = req.params;
    const format = req.query.format === "csv" ? "csv" : "json";
    const store = loadStore();
    const users = store.users.filter((u) => u.role !== "admin");

    let headers: string[] = [];
    let rows: (string | number | boolean)[][] = [];
    let filename = `plant-care-${type}-report.csv`;

    if (type === "users") {
      headers = ["Full Name", "Email", "Mobile", "Status", "Plants", "Disease Scans", "Joined"];
      rows = users.map((u) => {
        const b = store.userData[u.id] || emptyBundle();
        return [
          u.fullName,
          u.email,
          u.mobile,
          u.isActive ? "Active" : "Deactivated",
          b.plants.length,
          b.diseaseHistory.length,
          u.createdAt.slice(0, 10),
        ];
      });
    } else if (type === "plants") {
      headers = ["Plant Name", "Category", "Owner", "Location", "Sunlight", "Water Every (d)", "Health"];
      for (const u of users) {
        const b = store.userData[u.id] || emptyBundle();
        for (const p of b.plants) {
          rows.push([
            p.name,
            p.category,
            u.fullName,
            p.location,
            p.sunlight,
            p.wateringFrequencyDays,
            p.healthStatus,
          ]);
        }
      }
    } else if (type === "disease") {
      headers = ["Date", "Owner", "Plant Name", "Disease", "Status", "Confidence (%)"];
      for (const u of users) {
        const b = store.userData[u.id] || emptyBundle();
        for (const s of b.diseaseHistory) {
          rows.push([
            s.scannedAt.slice(0, 10),
            u.fullName,
            s.plantName,
            s.diseaseName,
            s.healthStatus,
            s.confidence,
          ]);
        }
      }
    } else if (type === "activity") {
      headers = ["Timestamp", "Owner", "Type", "Activity", "Details"];
      for (const u of users) {
        const b = store.userData[u.id] || emptyBundle();
        for (const a of b.activities) {
          rows.push([a.timestamp.slice(0, 19).replace("T", " "), u.fullName, a.kind, a.title, a.detail]);
        }
      }
    } else {
      res.status(400).json({ error: "Unknown report type." });
      return;
    }

    if (format === "csv") {
      const csv = [
        headers.map(csvEscape).join(","),
        ...rows.map((r) => r.map(csvEscape).join(",")),
      ].join("\n");
      res.setHeader("Content-Type", "text/csv;charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(csv);
      return;
    }

    res.json({ type, headers, rows, generatedAt: new Date().toISOString() });
  });

  app.post("/api/detect-disease", async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          "AI disease detection service is not configured. Please check that GEMINI_API_KEY is set in Settings > Secrets.",
      });
      return;
    }

    const body = req.body as {
      imageBase64?: unknown;
      mimeType?: unknown;
      plantHint?: unknown;
    };

    if (typeof body.imageBase64 !== "string" || !body.imageBase64.trim()) {
      res.status(400).json({ error: "Please upload a valid plant photograph before scanning." });
      return;
    }

    const rawMime = typeof body.mimeType === "string" ? body.mimeType.toLowerCase().trim() : "image/jpeg";
    const normalizedMime = rawMime === "image/jpg" ? "image/jpeg" : rawMime;
    if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
      res.status(400).json({
        error: "Unsupported image format. Please use a JPEG, PNG, or WebP photograph.",
      });
      return;
    }

    const cleanedBase64 = body.imageBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "").trim();
    if (cleanedBase64.length < 100 || cleanedBase64.length > 10_500_000) {
      res.status(400).json({
        error: "The uploaded image appears empty or too large (maximum ~7.5 MB).",
      });
      return;
    }

    const plantHint =
      typeof body.plantHint === "string" && body.plantHint.trim()
        ? body.plantHint.trim().slice(0, 100)
        : "";

    const promptText = plantHint
      ? `Analyze this plant photograph for diseases, pests, nutrient deficiencies, or signs of stress. The user believes this plant may be: "${plantHint}". If the image is NOT a plant or is too blurry/dark/distant to analyze reliably, set isPlantImage appropriately, imageQuality to "unclear", healthStatus to "Unclear", diseaseName to "Unable to Assess", and explain what kind of photo to retake. Do not guess randomly.`
      : `Analyze this plant photograph for diseases, pests, nutrient deficiencies, or signs of stress. Identify the plant species if recognizable. If the image is NOT a plant or is too blurry/dark/distant to analyze reliably, set isPlantImage appropriately, imageQuality to "unclear", healthStatus to "Unclear", diseaseName to "Unable to Assess", and explain what kind of photo to retake. Do not guess randomly.`;

    try {
      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        system_instruction:
          "You are an expert botanist and plant pathologist. Provide accurate, cautious, visual-evidence-based plant health assessments. Never fabricate a disease when a plant looks healthy or when an image is unclear. Return concise, practical, non-technical advice tailored to home gardeners.",
        input: [
          {
            type: "image",
            mime_type: normalizedMime,
            data: cleanedBase64,
          },
          {
            type: "text",
            text: promptText,
          },
        ],
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: DISEASE_SCHEMA,
        },
        generation_config: {
          thinking_level: "low",
        },
        store: false,
      });

      const rawOutput = interaction.output_text?.trim();
      if (!rawOutput) {
        res.status(502).json({
          error: "The analysis service returned an empty response. Please try again with a clearer photo.",
        });
        return;
      }

      const parsed = JSON.parse(rawOutput) as Record<string, unknown>;
      res.json({
        result: {
          isPlantImage: Boolean(parsed.isPlantImage),
          imageQuality: parsed.imageQuality === "unclear" ? "unclear" : "clear",
          plantName: typeof parsed.plantName === "string" ? parsed.plantName : "Unknown plant",
          diseaseName: typeof parsed.diseaseName === "string" ? parsed.diseaseName : "Unable to Assess",
          healthStatus:
            parsed.healthStatus === "Healthy" ||
            parsed.healthStatus === "Needs Attention" ||
            parsed.healthStatus === "Diseased" ||
            parsed.healthStatus === "Unclear"
              ? parsed.healthStatus
              : "Unclear",
          confidence:
            typeof parsed.confidence === "number" && Number.isFinite(parsed.confidence)
              ? Math.max(0, Math.min(100, Math.round(parsed.confidence)))
              : 0,
          summary: typeof parsed.summary === "string" ? parsed.summary : "",
          symptoms: Array.isArray(parsed.symptoms) ? parsed.symptoms.map(String) : [],
          possibleCauses: Array.isArray(parsed.possibleCauses) ? parsed.possibleCauses.map(String) : [],
          recommendedTreatment: Array.isArray(parsed.recommendedTreatment)
            ? parsed.recommendedTreatment.map(String)
            : [],
          preventionMethods: Array.isArray(parsed.preventionMethods)
            ? parsed.preventionMethods.map(String)
            : [],
          careTip: typeof parsed.careTip === "string" ? parsed.careTip : "",
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("Plant disease detection error:", message);

      if (message.includes("429") || message.includes("RESOURCE_EXHAUSTED")) {
        res.status(429).json({
          error: "Analysis quota temporarily reached. Please wait a moment and try again.",
        });
        return;
      }
      if (message.includes("401") || message.includes("403") || message.includes("API_KEY_INVALID")) {
        res.status(502).json({
          error: "Could not authenticate with the analysis service. Please verify your API key in Settings > Secrets.",
        });
        return;
      }
      res.status(502).json({
        error: "Unable to analyze the image right now. Please try again with a clear, well-lit leaf photograph.",
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`PLANT CARE server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
