import { Heart, MapPin, Plus, Star } from "lucide-react";
import Image from "next/image";
import { apiAssetUrl } from "@/lib/api";
import type { Product } from "@/types/product";

type ProductCardProps = {
  product: Product;
  quantity: number;
  saved: boolean;
  disabled: boolean;
  marathi: boolean;
  onAdd: () => void;
  onToggleWishlist: () => void;
};

export function ProductCard({
  product,
  quantity,
  saved,
  disabled,
  marathi,
  onAdd,
  onToggleWishlist,
}: ProductCardProps) {
  return (
    <article className="product-card">
      <button
        className={`wishlist ${saved ? "saved" : ""}`}
        aria-label={`${saved ? "Remove" : "Add"} ${product.name} ${saved ? "from" : "to"} wishlist`}
        onClick={onToggleWishlist}
      >
        <Heart size={19} fill={saved ? "currentColor" : "none"} />
      </button>
      <div className="product-image">
        {product.imageUrl ? (
          <Image
            src={apiAssetUrl(product.imageUrl)}
            alt={product.name}
            fill
            sizes="(max-width: 600px) 50vw, 280px"
            unoptimized
          />
        ) : product.emoji}
      </div>
      <div className="product-info">
        <small className="seller-location"><MapPin size={13} /> {product.location}</small>
        <h3>{marathi ? product.nameMr : product.name}</h3>
        <div className="rating"><Star size={14} fill="currentColor" /> {product.rating}</div>
        <div className="price">₹{product.price}<del>₹{product.originalPrice}</del></div>
        <button className="add-button" disabled={disabled} onClick={onAdd}>
          {quantity > 0 ? `Added (${quantity})` : marathi ? "कार्टमध्ये जोडा" : "Add to Cart"} <Plus size={17} />
        </button>
      </div>
    </article>
  );
}
