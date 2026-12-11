import { AppError } from "./errors";

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new AppError(500, "JWT_SECRET must be set to at least 32 characters.");
  }
  return secret;
}

export function getMongoUri() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new AppError(500, "MONGODB_URI is not configured.");
  }
  return uri;
}
