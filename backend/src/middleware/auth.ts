import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { getJwtSecret } from "../config";
import { AppError } from "../errors";
import { User } from "../models/User";

const cookieName = "sindhu_session";

export function setAuthCookie(response: Response, userId: string) {
  const token = jwt.sign({ userId }, getJwtSecret(), { expiresIn: "7d" });
  response.cookie(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

export function clearAuthCookie(response: Response) {
  response.clearCookie(cookieName, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}

export function requireAuth(request: Request, response: Response, next: NextFunction) {
  const token: unknown = request.cookies?.[cookieName];
  if (typeof token !== "string") {
    return response.status(401).json({ error: "Please sign in to continue." });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    if (typeof payload === "string" || typeof payload.userId !== "string") {
      return response.status(401).json({ error: "Your session is invalid. Please sign in again." });
    }

    request.userId = payload.userId;
    return next();
  } catch {
    clearAuthCookie(response);
    return response.status(401).json({ error: "Your session has expired. Please sign in again." });
  }
}

export function authenticatedUserId(request: Request) {
  if (!request.userId) {
    throw new AppError(401, "Please sign in to continue.");
  }
  return request.userId;
}

export async function requireAdmin(request: Request, response: Response, next: NextFunction) {
  const user = await User.findById(authenticatedUserId(request)).select("isAdmin").lean();
  if (!user) {
    clearAuthCookie(response);
    return response.status(401).json({ error: "Account not found. Please sign in again." });
  }
  if (user.isAdmin !== true) {
    return response.status(403).json({ error: "Administrator access is required." });
  }
  return next();
}
