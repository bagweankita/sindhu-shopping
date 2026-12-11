import { z } from "zod";

export const adminProductSchema = z.object({
  name: z.string().trim().min(2).max(120),
  nameMr: z.string().trim().min(1).max(120),
  category: z.enum(["Food", "Fruits", "Fashion", "Home"]),
  price: z.number().finite().min(0).max(10_000_000),
  originalPrice: z.number().finite().min(0).max(10_000_000),
  emoji: z.string().trim().min(1).max(12),
  location: z.string().trim().min(2).max(100),
  rating: z.number().finite().min(0).max(5),
}).refine((product) => product.originalPrice >= product.price, {
  path: ["originalPrice"],
  message: "Original price must be greater than or equal to the sale price.",
});
