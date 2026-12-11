import mongoose from "mongoose";
import { getMongoUri } from "./config";

export async function connectToDatabase() {
  await mongoose.connect(getMongoUri());
  console.log("Connected to MongoDB.");
}
