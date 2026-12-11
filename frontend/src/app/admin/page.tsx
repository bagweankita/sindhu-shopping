"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  CheckCircle2,
  LayoutDashboard,
  PackagePlus,
  PackageSearch,
  ReceiptText,
  Search,
  ShieldAlert,
  ShoppingBag,
  Users,
} from "lucide-react";
import { apiAssetUrl, apiRequest } from "@/lib/api";
import type { Product } from "@/types/product";

type AdminUser = { id: string; name: string; email: string; isAdmin: boolean };
type RecentOrder = {
  id: string;
  total: number;
  status: string;
  customerName: string;
  itemCount: number;
  createdAt: string;
};
type Overview = {
  metrics: { products: number; orders: number; customers: number; revenue: number };
  products: Product[];
  recentOrders: RecentOrder[];
};

export default function AdminPage() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [accessError, setAccessError] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [activeTab, setActiveTab] = useState<"overview" | "catalog" | "add">("overview");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [catalogSearch, setCatalogSearch] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const imagePreviewUrl = useRef("");

  useEffect(() => () => {
    if (imagePreviewUrl.current) URL.revokeObjectURL(imagePreviewUrl.current);
  }, []);

  useEffect(() => {
    let active = true;

    async function checkAccess() {
      try {
        const data = await apiRequest<{ user: AdminUser }>("/auth/me");
        if (active) setUser(data.user);
        if (active && data.user.isAdmin) {
          try {
            setOverview(await apiRequest<Overview>("/admin/overview"));
          } catch (error) {
            setCatalogError(error instanceof Error ? error.message : "Could not load dashboard data.");
          } finally {
            setCatalogLoading(false);
          }
        }
      } catch (error) {
        if (active) setAccessError(error instanceof Error ? error.message : "Could not verify administrator access.");
      } finally {
        if (active) setCheckingAccess(false);
      }
    }

    void checkAccess();
    return () => {
      active = false;
    };
  }, []);

  const loadOverview = async () => {
    setCatalogLoading(true);
    setCatalogError("");
    try {
      setOverview(await apiRequest<Overview>("/admin/overview"));
    } catch (error) {
      setCatalogError(error instanceof Error ? error.message : "Could not load dashboard data.");
    } finally {
      setCatalogLoading(false);
    }
  };

  const addProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    setSaving(true);
    setFormError("");
    setSuccess("");
    try {
      const product = await apiRequest<Product>("/admin/products", {
        method: "POST",
        body: formData,
      });
      setSuccess(`${product.name} was added to the catalog.`);
      form.reset();
      if (imagePreviewUrl.current) URL.revokeObjectURL(imagePreviewUrl.current);
      imagePreviewUrl.current = "";
      setImagePreview("");
      await loadOverview();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not add this product.");
    } finally {
      setSaving(false);
    }
  };

  const selectImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (imagePreviewUrl.current) URL.revokeObjectURL(imagePreviewUrl.current);
    imagePreviewUrl.current = "";
    setImagePreview("");

    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      event.currentTarget.value = "";
      setFormError("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      event.currentTarget.value = "";
      setFormError("Product images must be 5 MB or smaller.");
      return;
    }

    imagePreviewUrl.current = URL.createObjectURL(file);
    setImagePreview(imagePreviewUrl.current);
    setFormError("");
  };

  const filteredProducts = (overview?.products ?? []).filter((product) => {
    const term = catalogSearch.trim().toLowerCase();
    return !term || `${product.name} ${product.nameMr} ${product.category} ${product.location}`
      .toLowerCase().includes(term);
  });

  const formatDate = (value: string) =>
    new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" })
      .format(new Date(value));

  return (
    <main className="admin-page">
      <header className="admin-topbar">
        <Link className="admin-back" href="/"><ArrowLeft size={17} /> Back to storefront</Link>
        <span>Sindhu Shopping · Admin</span>
      </header>

      <div className="admin-layout">
        {checkingAccess ? (
          <section className="admin-access-card" role="status">Checking administrator access...</section>
        ) : accessError ? (
          <section className="admin-access-card" role="alert">
            <ShieldAlert size={30} />
            <h1>Sign in required</h1>
            <p>{accessError} Sign in with an administrator account, then return here.</p>
            <Link className="primary-button" href="/">Go to storefront</Link>
          </section>
        ) : !user?.isAdmin ? (
          <section className="admin-access-card" role="alert">
            <ShieldAlert size={30} />
            <h1>Administrator access required</h1>
            <p>This account does not have permission to manage the store.</p>
            <Link className="primary-button" href="/">Return to storefront</Link>
          </section>
        ) : (
          <>
            <aside className="admin-sidebar">
              <div className="admin-brand"><span>SS</span><div><strong>Sindhu</strong><small>Admin console</small></div></div>
              <nav className="admin-nav" aria-label="Admin navigation">
                <button className={activeTab === "overview" ? "active" : ""} onClick={() => setActiveTab("overview")}>
                  <LayoutDashboard size={17} /> Overview
                </button>
                <button className={activeTab === "catalog" ? "active" : ""} onClick={() => setActiveTab("catalog")}>
                  <PackageSearch size={17} /> Catalog
                </button>
                <button className={activeTab === "add" ? "active" : ""} onClick={() => setActiveTab("add")}>
                  <PackagePlus size={17} /> Add product
                </button>
              </nav>
              <div className="admin-account"><ShieldAlert size={16} /><span><small>Signed in as</small><strong>{user.email}</strong></span></div>
            </aside>

            <div className="admin-workspace">
              {activeTab === "overview" && (
                <>
                  <div className="admin-heading"><div><span className="admin-eyebrow">STORE OVERVIEW</span><h1>Good to see you, {user.name || "Admin"}</h1><p>Here is what is happening across your Sindhudurg storefront.</p></div></div>
                  {catalogLoading ? (
                    <div className="admin-loading">Loading dashboard...</div>
                  ) : catalogError ? (
                    <p className="admin-error" role="alert">{catalogError}</p>
                  ) : (
                    <>
                      <section className="admin-metrics">
                        <article><span className="metric-icon"><ShoppingBag size={20} /></span><div><p>Revenue</p><strong>₹{overview?.metrics.revenue.toLocaleString("en-IN") ?? 0}</strong></div></article>
                        <article><span className="metric-icon"><ReceiptText size={20} /></span><div><p>Total orders</p><strong>{overview?.metrics.orders ?? 0}</strong></div></article>
                        <article><span className="metric-icon"><Users size={20} /></span><div><p>Customers</p><strong>{overview?.metrics.customers ?? 0}</strong></div></article>
                        <article><span className="metric-icon"><PackageSearch size={20} /></span><div><p>Products</p><strong>{overview?.metrics.products ?? 0}</strong></div></article>
                      </section>
                      <section className="admin-card admin-orders-card">
                        <div className="admin-card-heading"><div><h2>Recent orders</h2><p>Latest customer purchases</p></div></div>
                        {overview?.recentOrders.length ? (
                          <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Date</th><th>Status</th></tr></thead><tbody>
                            {overview.recentOrders.map((order) => (
                              <tr key={order.id}><td>#{order.id.slice(-6).toUpperCase()}</td><td>{order.customerName}</td><td>{order.itemCount}</td><td>₹{order.total.toLocaleString("en-IN")}</td><td>{formatDate(order.createdAt)}</td><td><span className="status-pill">{order.status}</span></td></tr>
                            ))}
                          </tbody></table></div>
                        ) : <p className="admin-empty">No orders have been placed yet.</p>}
                      </section>
                    </>
                  )}
                </>
              )}

              {activeTab === "catalog" && (
                <>
                  <div className="admin-heading"><div><span className="admin-eyebrow">CATALOG</span><h1>Products</h1><p>Browse and manage the products available in the storefront.</p></div><button className="primary-button" onClick={() => setActiveTab("add")}><PackagePlus size={17} /> Add product</button></div>
                  <section className="admin-card">
                    <div className="catalog-toolbar"><div className="catalog-search"><Search size={16} /><input aria-label="Search catalog" value={catalogSearch} onChange={(event) => setCatalogSearch(event.target.value)} placeholder="Search products..." /></div><span>{filteredProducts.length} products</span></div>
                    {catalogLoading ? <div className="admin-loading">Loading catalog...</div> : catalogError ? <p className="admin-error" role="alert">{catalogError}</p> : (
                      <div className="admin-table-wrap"><table className="admin-table catalog-table"><thead><tr><th>Product</th><th>Category</th><th>Location</th><th>Price</th><th>Rating</th></tr></thead><tbody>
                        {filteredProducts.map((product) => (
                          <tr key={product.id}><td><div className="product-cell"><span className="product-cell-image">{product.imageUrl ? <Image src={apiAssetUrl(product.imageUrl)} alt="" width={38} height={38} unoptimized /> : product.emoji}</span><div><strong>{product.name}</strong><small>{product.nameMr}</small></div></div></td><td>{product.category}</td><td>{product.location}</td><td><strong>₹{product.price}</strong>{product.originalPrice > product.price && <small className="old-price">₹{product.originalPrice}</small>}</td><td>{product.rating} ★</td></tr>
                        ))}
                      </tbody></table></div>
                    )}
                  </section>
                </>
              )}

              {activeTab === "add" && (
                <>
                  <div className="admin-heading"><div><span className="admin-eyebrow">CATALOG MANAGEMENT</span><h1>Add a product</h1><p>Add products to the Sindhu Shopping catalog. New products appear in the storefront automatically.</p></div></div>
                  <section className="admin-card">
                    <div className="admin-card-heading"><span className="admin-card-icon"><PackagePlus size={21} /></span><div><h2>Product details</h2><p>Product IDs are generated automatically.</p></div></div>
                    {success && <p className="admin-success" role="status"><CheckCircle2 size={17} /> {success}</p>}
                    {formError && <p className="admin-error" role="alert">{formError}</p>}
                    <form className="admin-form" onSubmit={addProduct}>
                      <label>Product name (English)<input name="name" required minLength={2} maxLength={120} placeholder="e.g. Malvani Masala" /></label>
                      <label>Product name (Marathi)<input name="nameMr" required maxLength={120} placeholder="e.g. मालवणी मसाला" /></label>
                      <label>Category<select name="category" required defaultValue="Food"><option value="Food">Food</option><option value="Fruits">Fruits</option><option value="Fashion">Fashion</option><option value="Home">Home</option></select></label>
                      <label>Seller location<input name="location" required minLength={2} maxLength={100} placeholder="e.g. Malvan" /></label>
                      <label>Sale price (₹)<input name="price" type="number" required min="0" max="10000000" step="0.01" placeholder="150" /></label>
                      <label>Original price (₹)<input name="originalPrice" type="number" required min="0" max="10000000" step="0.01" placeholder="200" /></label>
                      <label>Rating<input name="rating" type="number" required min="0" max="5" step="0.1" defaultValue="4.5" /></label>
                      <label>Product emoji<input name="emoji" required maxLength={12} defaultValue="🛍️" /></label>
                      <div className="admin-image-control">
                        <label className="admin-image-upload">Product image (optional)<input name="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={selectImage} /><small>JPG, PNG, or WebP · up to 5 MB</small></label>
                        <div className="admin-image-preview">
                          {imagePreview ? <Image src={imagePreview} alt="Selected product preview" width={120} height={120} unoptimized /> : <span>Image preview</span>}
                        </div>
                      </div>
                      <div className="admin-form-actions"><button className="primary-button" disabled={saving}><PackagePlus size={18} /> {saving ? "Adding product..." : "Add product"}</button></div>
                    </form>
                  </section>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
