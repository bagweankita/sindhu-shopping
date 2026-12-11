import mongoose, { Schema } from "mongoose";

interface WishlistFields {
  userId: mongoose.Types.ObjectId;
  productIds: number[];
}

const wishlistSchema = new Schema<WishlistFields>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    productIds: [{ type: Number }],
  },
  { timestamps: true }
);

export const Wishlist =
  mongoose.models.Wishlist ?? mongoose.model<WishlistFields>("Wishlist", wishlistSchema);
