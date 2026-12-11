import mongoose, { Schema } from "mongoose";

export interface CartItemFields {
  productId: number;
  quantity: number;
}

interface CartFields {
  userId: mongoose.Types.ObjectId;
  items: CartItemFields[];
}

const cartSchema = new Schema<CartFields>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    items: [
      {
        _id: false,
        productId: { type: Number, required: true },
        quantity: { type: Number, required: true, min: 1, max: 99 },
      },
    ],
  },
  { timestamps: true }
);

export const Cart = mongoose.models.Cart ?? mongoose.model<CartFields>("Cart", cartSchema);
