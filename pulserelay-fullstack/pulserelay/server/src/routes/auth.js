import crypto from "node:crypto";
import { Router } from "express";
import bcrypt from "bcryptjs";
import { User, ALLOWED_INTERESTS } from "../models/User.js";
import { requireAuth, signToken } from "../middleware/auth.js";
import {
  guestAuthSchema,
  registerSchema,
  loginSchema,
  updateInterestsSchema,
  validateBody,
} from "../middleware/validate.js";

const ADJECTIVES = ["Swift", "Bright", "Calm", "Bold", "Keen", "Clear", "Warm", "Sharp"];
const NOUNS = ["Pulse", "Signal", "Wave", "Node", "Spark", "Stream", "Orbit", "Echo"];

function randomGuestName() {
  const adj = ADJECTIVES[crypto.randomInt(ADJECTIVES.length)];
  const noun = NOUNS[crypto.randomInt(NOUNS.length)];
  const num = crypto.randomInt(10, 99);
  return `${adj}${noun}${num}`;
}

export function createAuthRouter() {
  const router = Router();

  router.get("/interests", (_req, res) => {
    res.json({ interests: ALLOWED_INTERESTS });
  });

  // Zero-friction guest session for instant live demo access
  router.post("/guest", validateBody(guestAuthSchema), async (req, res, next) => {
    try {
      const { displayName, interests } = req.validated;
      const user = await User.create({
        displayName: displayName || randomGuestName(),
        isGuest: true,
        interests,
      });

      const token = signToken(user);
      res.status(201).json({ token, user: user.toSafeJSON() });
    } catch (err) {
      next(err);
    }
  });

  router.post("/register", validateBody(registerSchema), async (req, res, next) => {
    try {
      const { displayName, email, password, interests } = req.validated;
      const existing = await User.findOne({ email });
      if (existing) {
        return res.status(409).json({ error: "An account with this email already exists." });
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const user = await User.create({
        displayName,
        email,
        passwordHash,
        isGuest: false,
        interests,
      });

      const token = signToken(user);
      res.status(201).json({ token, user: user.toSafeJSON() });
    } catch (err) {
      next(err);
    }
  });

  router.post("/login", validateBody(loginSchema), async (req, res, next) => {
    try {
      const { email, password } = req.validated;
      const user = await User.findOne({ email }).select("+passwordHash");
      if (!user || !user.passwordHash) {
        return res.status(401).json({ error: "Invalid email or password." });
      }

      const match = await bcrypt.compare(password, user.passwordHash);
      if (!match) {
        return res.status(401).json({ error: "Invalid email or password." });
      }
      if (user.isBanned) {
        return res.status(403).json({ error: "Account has been suspended." });
      }

      const token = signToken(user);
      res.json({ token, user: user.toSafeJSON() });
    } catch (err) {
      next(err);
    }
  });

  router.get("/me", requireAuth, (req, res) => {
    res.json({ user: req.user.toSafeJSON() });
  });

  router.patch(
    "/me/interests",
    requireAuth,
    validateBody(updateInterestsSchema),
    async (req, res, next) => {
      try {
        req.user.interests = [...new Set(req.validated.interests)];
        await req.user.save();
        res.json({ user: req.user.toSafeJSON() });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
