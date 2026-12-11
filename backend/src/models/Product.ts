import mongoose, { Schema } from "mongoose";

export interface ProductFields {
  id: number;
  name: string;
  nameMr: string;
  category: string;
  price: number;
  originalPrice: number;
  emoji: string;
  imageUrl?: string;
  location: string;
  rating: number;
}

const productSchema = new Schema<ProductFields>(
  {
    id: { type: Number, required: true, min: 1, unique: true },
    name: { type: String, required: true, trim: true },
    nameMr: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, required: true, min: 0 },
    emoji: { type: String, required: true },
    imageUrl: { type: String, trim: true },
    location: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 0, max: 5 },
  },
  { timestamps: true }
);

export const Product =
  mongoose.models.Product ?? mongoose.model<ProductFields>("Product", productSchema);

export function productResponse(product: ProductFields): ProductFields {
  return {
    id: product.id,
    name: product.name,
    nameMr: product.nameMr,
    category: product.category,
    price: product.price,
    originalPrice: product.originalPrice,
    emoji: product.emoji,
    imageUrl: product.imageUrl,
    location: product.location,
    rating: product.rating,
  };
}
