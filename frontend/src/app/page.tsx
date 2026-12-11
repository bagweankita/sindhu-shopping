"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ShoppingCart,
  MapPin,
  Heart,
  ShieldCheck,
  Plus,
  Minus,
  X,
  UserRound,
  PackageCheck,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import { ProductCard } from "@/components/ProductCard";
import { useProducts } from "@/hooks/useProducts";
import type { Product } from "@/types/product";

const categories = [
  { name: "All", mr: "सर्व", icon: "🛍️" },
  { name: "Food", mr: "खाद्यपदार्थ", icon: "🌶️" },
  { name: "Fruits", mr: "फळे", icon: "🥭" },
  { name: "Fashion", mr: "फॅशन", icon: "👗" },
  { name: "Home", mr: "घरगुती", icon: "🏠" },
];

type User = { id: string; name: string; email: string; isAdmin: boolean };
type CartItem = { productId: number; quantity: number; product: Product };
type CartData = { items: CartItem[]; total: number; count: number };
type Order = {
  id: string;
  items: { name: string; quantity: number; unitPrice: number }[];
  total: number;
  status: string;
  createdAt: string;
};
type AuthResponse = { user: User };

const emptyCart: CartData = { items: [], total: 0, count: 0 };

export default function Home() {
  const router = useRouter();
  const [language, setLanguage] = useState<"en" | "mr">("en");
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const { products, loading: productsLoading, error: productsError } = useProducts(search, category);
  const [cart, setCart] = useState<CartData>(emptyCart);
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [showCart, setShowCart] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [wishlistError, setWishlistError] = useState("");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const mr = language === "mr";

  useEffect(() => {
    let active = true;
    let redirecting = false;
    async function loadSession() {
      try {
        const data = await apiRequest<{ user: User }>("/auth/me");
        if (active && data.user.isAdmin) {
          redirecting = true;
          router.replace("/admin");
          return;
        }
        if (active) setUser(data.user);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active && !redirecting) setAuthLoading(false);
      }
    }
    void loadSession();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    let active = true;
    async function loadCustomerData() {
      if (!user) {
        setCart(emptyCart);
        setWishlist([]);
        return;
      }
      try {
        const [cartData, wishlistData] = await Promise.all([
          apiRequest<CartData>("/cart"),
          apiRequest<{ productIds: number[] }>("/wishlist"),
        ]);
        if (active) {
          setCart(cartData);
          setWishlist(wishlistData.productIds);
        }
      } catch (error) {
        if (active) {
          setActionError(error instanceof Error ? error.message : "Could not load your account data.");
        }
      }
    }
    void loadCustomerData();
    return () => {
      active = false;
    };
  }, [user]);

  const addToCart = async (productId: number) => {
    if (!user) {
      setAuthMode("login");
      setAuthOpen(true);
      setActionError("Sign in to save items in your cart.");
      return;
    }
    setBusy(true);
    setActionError("");
    try {
      setCart(await apiRequest<CartData>("/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId }),
      }));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not update your cart.");
    } finally {
      setBusy(false);
    }
  };

  const updateQty = async (productId: number, quantity: number) => {
    setBusy(true);
    setActionError("");
    try {
      setCart(await apiRequest<CartData>(`/cart/items/${productId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
      }));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not update your cart.");
    } finally {
      setBusy(false);
    }
  };

  const toggleWishlist = async (productId: number) => {
    if (!user) {
      setAuthMode("login");
      setAuthOpen(true);
      setActionError("Sign in to save items to your wishlist.");
      return;
    }
    setActionError("");
    try {
      const isSaved = wishlist.includes(productId);
      const data = await apiRequest<{ productIds: number[] }>(
        `/wishlist/${productId}`,
        { method: isSaved ? "DELETE" : "POST" }
      );
      setWishlist(data.productIds);
      if (isSaved) {
        setWishlistItems((items) => items.filter((product) => product.id !== productId));
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not update your wishlist.";
      setActionError(message);
      if (wishlistOpen) setWishlistError(message);
    }
  };

  const openWishlist = async () => {
    if (!user) {
      setAuthMode("login");
      setAuthOpen(true);
      setActionError("Sign in to view your wishlist.");
      return;
    }

    setWishlistOpen(true);
    setWishlistLoading(true);
    setWishlistError("");
    try {
      const [wishlistData, allProducts] = await Promise.all([
        apiRequest<{ productIds: number[] }>("/wishlist"),
        apiRequest<Product[]>("/products"),
      ]);
      setWishlist(wishlistData.productIds);
      setWishlistItems(allProducts.filter((product) => wishlistData.productIds.includes(product.id)));
    } catch (error) {
      setWishlistError(error instanceof Error ? error.message : "Could not load your wishlist.");
    } finally {
      setWishlistLoading(false);
    }
  };

  const handleAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setActionError("");
    const formData = new FormData(event.currentTarget);
    const payload: Record<string, string> = {
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
    };
    if (authMode === "register") payload.name = String(formData.get("name") ?? "");

    try {
      const data = await apiRequest<AuthResponse>(`/auth/${authMode}`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (authMode === "login" && data.user.isAdmin) {
        router.replace("/admin");
        return;
      }
      setUser(data.user);
      setAuthOpen(false);
      setNotice(`Welcome${data.user.name ? `, ${data.user.name}` : ""}!`);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    setActionError("");
    try {
      await apiRequest<{ message: string }>("/auth/logout", { method: "POST" });
      setUser(null);
      setNotice("You have signed out.");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not sign out.");
    }
  };

  const loadOrders = async () => {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    setActionError("");
    setOrdersOpen(true);
    try {
      setOrders(await apiRequest<Order[]>("/orders"));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not load your orders.");
    }
  };

  const checkout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setActionError("");
    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(
      ["name", "phone", "street", "city", "state", "pincode"].map((key) => [
        key,
        String(formData.get(key) ?? ""),
      ])
    );
    try {
      const result = await apiRequest<{ order: { id: string; total: number } }>("/orders", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setCart(emptyCart);
      setCheckoutOpen(false);
      setShowCart(false);
      setNotice(`Order placed. Order number: ${result.order.id}`);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not place your order.");
    } finally {
      setBusy(false);
    }
  };

  const cartCount = cart.count;
  const total = cart.total;
  if (authLoading) {
    return <main className="session-loading" role="status">Checking your account...</main>;
  }

  return (
    <main>
      <div className="topbar">
        <span>Welcome to Sindhu Shopping ❤️</span>
        <span>Serving Sindhudurg, Maharashtra</span>
      </div>

      <header className="header">
        <div className="brand">
          <div className="brand-icon">🛍️</div>
          <div>
            <h1>Sindhu Shopping</h1>
            <small>Apulya Sindhudurg cha Apula Shopping</small>
          </div>
        </div>
        <div className="location"><MapPin size={17} /><span>Deliver to Sindhudurg</span></div>
        <div className="header-actions">
          <button className="language" onClick={() => setLanguage(mr ? "en" : "mr")}>
            {mr ? "English" : "मराठी"}
          </button>
          {user ? (
            <>
              <button className="language" onClick={() => void loadOrders()}><PackageCheck size={17} /> Orders</button>
              {user.isAdmin && <Link className="language" href="/admin"><ShieldCheck size={17} /> Admin</Link>}
              <button className="language" onClick={() => void signOut()}>{user.name} · Sign out</button>
            </>
          ) : (
            <button className="language" onClick={() => { setAuthMode("login"); setAuthOpen(true); }}>
              <UserRound size={17} /> {authLoading ? "Account" : "Sign in"}
            </button>
          )}
          <button className="language wishlist-link" onClick={() => void openWishlist()}>
            <Heart size={17} /> Wishlist ({wishlist.length})
          </button>
          <button className="cart-button" onClick={() => setShowCart(true)}>
            <ShoppingCart size={20} /> Cart ({cartCount})
          </button>
        </div>
      </header>

      {notice && <div className="action-notice" role="status">{notice}<button onClick={() => setNotice("")}>Dismiss</button></div>}
      {actionError && <div className="action-error" role="alert">{actionError}<button onClick={() => setActionError("")}>Dismiss</button></div>}

      <section className="hero">
        <div className="hero-content">
          <span className="hero-label">LOCAL LOVE, LOCAL SHOPPING</span>
          <h2>{mr ? "आता सिंधुदुर्गातील खरेदी ऑनलाइन!" : "Your Local Shopping, Now Online!"}</h2>
          <p>{mr ? "आपल्या स्थानिक दुकानदारांकडून खरेदी करा." : "Discover authentic products from your favourite local shops."}</p>
          <button className="primary-button" onClick={() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth" })}>
            {mr ? "आत्ताच खरेदी करा" : "Shop Now"} →
          </button>
        </div>
        <div className="hero-art" aria-hidden="true">🥭 🥥 🌶️ 🛍️</div>
      </section>

      <section className="categories">
        <h2>{mr ? "श्रेण्या" : "Shop by Category"}</h2>
        <div className="category-list">
          {categories.map((item) => (
            <button key={item.name} className={`category-card ${category === item.name ? "active" : ""}`} aria-pressed={category === item.name} onClick={() => setCategory(item.name)}>
              <span>{item.icon}</span>{mr ? item.mr : item.name}
            </button>
          ))}
        </div>
      </section>

      <section className="products-section" id="products">
        <div className="section-heading">
          <div>
            <h2>{mr ? "लोकप्रिय उत्पादने" : "Popular Products"}</h2>
            <p>Discover products from local Sindhudurg sellers</p>
          </div>
          <div className="search-box">
            <Search size={19} />
            <input type="search" aria-label="Search products" placeholder={mr ? "उत्पादने शोधा..." : "Search products..."} value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
        </div>

        <div className="product-grid">
          {products.map((product) => {
            const quantity = cart.items.find((item) => item.productId === product.id)?.quantity ?? 0;
            return (
              <ProductCard
                key={product.id}
                product={product}
                quantity={quantity}
                saved={wishlist.includes(product.id)}
                disabled={busy}
                marathi={mr}
                onAdd={() => void addToCart(product.id)}
                onToggleWishlist={() => void toggleWishlist(product.id)}
              />
            );
          })}
        </div>
        {productsLoading && <p className="empty" role="status">Loading products...</p>}
        {productsError && <p className="empty" role="alert">{productsError}</p>}
        {!productsLoading && !productsError && products.length === 0 && <p className="empty">No products found. Try another search.</p>}
      </section>

      {showCart && (
        <div className="cart-overlay" role="presentation" onClick={() => setShowCart(false)}>
          <section className="cart-panel" role="dialog" aria-modal="true" aria-label="Shopping cart" onClick={(event) => event.stopPropagation()}>
            <div className="cart-heading">
              <h2>My Cart ({cartCount})</h2>
              <button aria-label="Close cart" onClick={() => setShowCart(false)}><X /></button>
            </div>
            {!user ? <>
              <p>Please sign in to view and save your cart.</p>
              <button className="primary-button" onClick={() => { setShowCart(false); setAuthMode("login"); setAuthOpen(true); }}>Sign in</button>
            </> : cart.items.length === 0 ? <p>Your shopping cart is empty.</p> : <>
              {cart.items.map((item) => (
                <div className="cart-item" key={item.productId}>
                  <span>{item.product.emoji}</span>
                  <div className="cart-product"><b>{item.product.name}</b><p>₹{item.product.price}</p></div>
                  <div className="quantity">
                    <button aria-label="Decrease quantity" disabled={busy} onClick={() => void updateQty(item.productId, item.quantity - 1)}><Minus size={14} /></button>
                    {item.quantity}
                    <button aria-label="Increase quantity" disabled={busy} onClick={() => void updateQty(item.productId, item.quantity + 1)}><Plus size={14} /></button>
                  </div>
                </div>
              ))}
              <h3 className="cart-total">Total: ₹{total}</h3>
              <button className="primary-button checkout" disabled={busy} onClick={() => setCheckoutOpen(true)}>Proceed to Checkout</button>
            </>}
          </section>
        </div>
      )}

      {wishlistOpen && (
        <div className="cart-overlay" role="presentation" onClick={() => setWishlistOpen(false)}>
          <section className="cart-panel wishlist-panel" role="dialog" aria-modal="true" aria-labelledby="wishlist-title" onClick={(event) => event.stopPropagation()}>
            <div className="cart-heading">
              <h2 id="wishlist-title">My wishlist ({wishlist.length})</h2>
              <button aria-label="Close wishlist" onClick={() => setWishlistOpen(false)}><X /></button>
            </div>
            {wishlistLoading ? (
              <p className="wishlist-empty" role="status">Loading your saved items...</p>
            ) : wishlistError ? (
              <p className="wishlist-empty" role="alert">{wishlistError}</p>
            ) : wishlistItems.length === 0 ? (
              <div className="wishlist-empty">
                <Heart size={28} />
                <b>Your wishlist is empty</b>
                <p>Tap the heart on a product to save it here.</p>
                <button className="primary-button" onClick={() => {
                  setWishlistOpen(false);
                  document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
                }}>Explore products</button>
              </div>
            ) : (
              <div className="wishlist-list">
                {wishlistItems.map((product) => (
                  <article className="wishlist-item" key={product.id}>
                    <span className="wishlist-item-image" aria-hidden="true">{product.emoji}</span>
                    <div className="wishlist-item-info">
                      <b>{mr ? product.nameMr : product.name}</b>
                      <small>{product.location}</small>
                      <strong>₹{product.price}</strong>
                    </div>
                    <div className="wishlist-item-actions">
                      <button className="wishlist-add" disabled={busy} onClick={() => void addToCart(product.id)}>Add</button>
                      <button className="wishlist-remove" aria-label={`Remove ${product.name} from wishlist`} onClick={() => void toggleWishlist(product.id)}>
                        <Heart size={17} fill="currentColor" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {authOpen && (
        <div className="cart-overlay modal-overlay" role="presentation" onClick={() => setAuthOpen(false)}>
          <section className="form-panel" role="dialog" aria-modal="true" aria-labelledby="auth-title" onClick={(event) => event.stopPropagation()}>
            <div className="cart-heading">
              <h2 id="auth-title">{authMode === "login" ? "Sign in" : "Create account"}</h2>
              <button aria-label="Close sign-in" onClick={() => setAuthOpen(false)}><X /></button>
            </div>
            <form className="api-form" onSubmit={handleAuth}>
              {authMode === "register" && <label>Name<input name="name" autoComplete="name" required minLength={2} maxLength={80} /></label>}
              <label>Email<input name="email" type="email" autoComplete="email" required /></label>
              <label>Password<input name="password" type="password" autoComplete={authMode === "login" ? "current-password" : "new-password"} required minLength={authMode === "login" ? undefined : 8} /></label>
              <button className="primary-button" disabled={busy}>{busy ? "Please wait..." : authMode === "login" ? "Sign in" : "Create account"}</button>
            </form>
            <button className="text-button" onClick={() => { setActionError(""); setAuthMode(authMode === "login" ? "register" : "login"); }}>
              {authMode === "login" ? "New here? Create an account" : "Already have an account? Sign in"}
            </button>
          </section>
        </div>
      )}

      {checkoutOpen && (
        <div className="cart-overlay modal-overlay" role="presentation" onClick={() => setCheckoutOpen(false)}>
          <section className="form-panel" role="dialog" aria-modal="true" aria-labelledby="checkout-title" onClick={(event) => event.stopPropagation()}>
            <div className="cart-heading">
              <h2 id="checkout-title">Delivery details</h2>
              <button aria-label="Close checkout" onClick={() => setCheckoutOpen(false)}><X /></button>
            </div>
            <form className="api-form" onSubmit={checkout}>
              <label>Full name<input name="name" autoComplete="name" required minLength={2} /></label>
              <label>Phone<input name="phone" type="tel" autoComplete="tel" required /></label>
              <label>Street address<input name="street" autoComplete="street-address" required minLength={5} /></label>
              <label>City<input name="city" autoComplete="address-level2" required /></label>
              <label>State<input name="state" autoComplete="address-level1" required /></label>
              <label>PIN code<input name="pincode" inputMode="numeric" autoComplete="postal-code" required pattern="[0-9]{6}" /></label>
              <p>Pay on delivery · Total ₹{total}</p>
              <button className="primary-button" disabled={busy}>{busy ? "Placing order..." : "Place order"}</button>
            </form>
          </section>
        </div>
      )}

      {ordersOpen && (
        <div className="cart-overlay modal-overlay" role="presentation" onClick={() => setOrdersOpen(false)}>
          <section className="form-panel" role="dialog" aria-modal="true" aria-labelledby="orders-title" onClick={(event) => event.stopPropagation()}>
            <div className="cart-heading">
              <h2 id="orders-title">My orders</h2>
              <button aria-label="Close orders" onClick={() => setOrdersOpen(false)}><X /></button>
            </div>
            {orders.length === 0 ? <p>You have no orders yet.</p> : orders.map((order) => (
              <article className="order-card" key={order.id}>
                <b>Order {order.id}</b>
                <p>{new Date(order.createdAt).toLocaleDateString()} · {order.status}</p>
                <p>{order.items.map((item) => `${item.name} × ${item.quantity}`).join(", ")}</p>
                <strong>Total: ₹{order.total}</strong>
              </article>
            ))}
          </section>
        </div>
      )}

      <footer className="footer">
        <h2>🛍️ Sindhu Shopping</h2>
        <p>Made with ❤️ for Sindhudurg</p>
        <small>© 2026 Sindhu Shopping. All rights reserved.</small>
      </footer>
    </main>
  );
}
