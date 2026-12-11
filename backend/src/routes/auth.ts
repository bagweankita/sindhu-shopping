import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { clearAuthCookie, requireAuth, setAuthCookie, authenticatedUserId } from "../middleware/auth";
import { User } from "../models/User";

const router = Router();

const registrationSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(100),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(100),
});

function isDuplicateKeyError(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

router.post("/register", async (request, response) => {
  const parsed = registrationSchema.safeParse(request.body);
  if (!parsed.success) {
    return response.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid account details." });
  }

  const name = parsed.data.name;
  const email = parsed.data.email.toLowerCase();
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  try {
    const user = await User.create({ name, email, passwordHash });
    setAuthCookie(response, user.id);
    return response.status(201).json({
      user: { id: user.id, name: user.name, email: user.email, isAdmin: user.isAdmin === true },
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return response.status(409).json({ error: "An account with this email already exists." });
    }
    throw error;
  }
});

router.post("/login", async (request, response) => {
  const parsed = loginSchema.safeParse(request.body);
  if (!parsed.success) {
    return response.status(400).json({ error: "Enter a valid email and password." });
  }

  const user = await User.findOne({ email: parsed.data.email.toLowerCase() }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return response.status(401).json({ error: "Email or password is incorrect." });
  }

  setAuthCookie(response, user.id);
  return response.json({
    user: { id: user.id, name: user.name, email: user.email, isAdmin: user.isAdmin === true },
  });
});

router.post("/logout", (_request, response) => {
  clearAuthCookie(response);
  return response.json({ message: "Signed out." });
});

router.get("/me", requireAuth, async (request, response) => {
  const user = await User.findById(authenticatedUserId(request)).lean();
  if (!user) {
    clearAuthCookie(response);
    return response.status(401).json({ error: "Account not found. Please sign in again." });
  }
  return response.json({
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      isAdmin: user.isAdmin === true,
    },
  });
});

export default router;
