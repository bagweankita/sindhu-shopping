import "dotenv/config";
import mongoose from "mongoose";
import { z } from "zod";
import { getMongoUri } from "../src/config";
import { User } from "../src/models/User";

async function promoteAdmin() {
  const parsedEmail = z.string().email().safeParse(process.argv[2]?.trim().toLowerCase());
  if (!parsedEmail.success) {
    throw new Error("Usage: npm run make-admin -w backend -- <registered-email>");
  }

  await mongoose.connect(getMongoUri());
  const user = await User.findOneAndUpdate(
    { email: parsedEmail.data },
    { $set: { isAdmin: true } },
    { new: true, runValidators: true }
  ).select("email isAdmin");

  if (!user) {
    throw new Error(`No account found for ${parsedEmail.data}. Register that account first.`);
  }

  console.log(`Administrator access granted to ${user.email}.`);
}

void promoteAdmin()
  .catch((error: unknown) => {
    console.error("Failed to grant administrator access:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
