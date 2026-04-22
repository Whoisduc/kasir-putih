import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { logoutUser } from "../../firebase/auth";
import { useToast } from "../../context/ToastContext";
import {
  createProduct,
  subscribeProducts,
  toggleProductActive,
  updateProduct,
} from "../../firebase/firestore";
import "../../App.css";

const initialForm = {
  name: "",
  price: "",
  icon: "",
  desc: "",
  category: "Snack",
  stock: "",
};

export default function ProductManagement() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState("");
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState("all");
  const [showProductForm, setShowProductForm] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeProducts((items) => {
      setProducts(items);
    });

    return () => unsubscribe();
  }, []);

  const filteredProducts = useMemo(() => {
    if (filter === "all") return products;
    if (filter === "active") return products.filter((item) => item.isActive !== false);
    if (filter === "inactive") return products.filter((item) => item.isActive === false);
    return products;
  }, [products, filter]);

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId("");
    setShowProductForm(false);
  };

  const handleEdit = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name || "",
      price: product.price || "",
      icon: product.icon || "",
      desc: product.desc || "",
      category: product.category || "Snack",
      stock: product.stock ?? "",
    });
    setShowProductForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      toast.warning("Nama produk wajib diisi.");
      return;
    }

    if (!form.price) {
      toast.warning("Harga wajib diisi.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        ...form,
        price: Number(form.price),
        stock: Number(form.stock || 0),
      };

      if (editingId) {
        await updateProduct(editingId, payload);
        toast.success("Produk berhasil diperbarui.");
      } else {
        await createProduct(payload);
        toast.success("Produk berhasil ditambahkan.");
      }

      setForm(initialForm);
      setEditingId("");
      setShowProductForm(false);
    } catch (error) {
      console.error(error);
      toast.error("Gagal menyimpan produk.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (product) => {
    try {
      await toggleProductActive(product.id, product.isActive === false);
      toast.success(
        product.isActive === false
          ? "Produk berhasil diaktifkan."
          : "Produk berhasil dinonaktifkan."
      );
    } catch (error) {
      console.error(error);
      toast.error("Gagal mengubah status produk.");
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    navigate("/login", { replace: true });
  };

  const ownerNav = [
    { label: "Dashboard", icon: "📊", path: "/owner" },
    { label: "Stok", icon: "📦", path: "/owner/stocks" },
    { label: "Produk", icon: "🍱", path: "/owner/products" },
    { label: "Approval", icon: "✅", path: "/owner/closing-approval" },
    { label: "Transaksi", icon: "🧾", path: "/owner/transactions" },
  ];

  return (
    <div className="page-shell page-shell--with-bottomnav">
      <div className="container">
        <section className="hero">
          <div className="hero-topbar">
            <div className="hero-badge">Product Catalog</div>
            <button type="button" className="hero-logout" onClick={handleLogout}>
              Logout
            </button>
          </div>

          <div className="hero-content">
            <div>
              <h1>Kelola Produk</h1>
              <p>
                Kelola katalog produk, status penjualan, dan informasi menu secara terpusat.
              </p>
            </div>
            <div className="hero-logo">🍱</div>
          </div>

          <div className="hero-stats">
            <div className="stat-card">
              <span className="stat-label">Total Produk</span>
              <strong className="stat-value">{products.length}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Produk Aktif</span>
              <strong className="stat-value">
                {products.filter((item) => item.isActive !== false).length}
              </strong>
            </div>
          </div>
        </section>

        <section className="cart-panel">
          <div
            className="filter-toggle"
            onClick={() => setShowProductForm((prev) => !prev)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                setShowProductForm((prev) => !prev);
              }
            }}
          >
            <div>
              <h2>{editingId ? "Edit Produk" : "Tambah Produk"}</h2>
              <p>
                {editingId
                  ? "Form sedang menampilkan data produk yang dipilih"
                  : "Klik untuk membuka form tambah produk"}
              </p>
            </div>
            <span className={`filter-arrow ${showProductForm ? "open" : ""}`}>
              ▼
            </span>
          </div>

          {showProductForm && (
            <form onSubmit={handleSubmit} className="login-form product-form-collapse">
              <div className="form-group">
                <label htmlFor="name">Nama Produk</label>
                <input
                  id="name"
                  className="input-control"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Contoh: Risol Mayo"
                />
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label htmlFor="price">Harga</label>
                  <input
                    id="price"
                    className="input-control"
                    type="number"
                    min="0"
                    name="price"
                    value={form.price}
                    onChange={handleChange}
                    placeholder="2000"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="icon">Icon</label>
                  <input
                    id="icon"
                    className="input-control"
                    name="icon"
                    value={form.icon}
                    onChange={handleChange}
                    placeholder="🥐"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="category">Kategori</label>
                  <input
                    id="category"
                    className="input-control"
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    placeholder="Sweet / Gurih"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="stock">Stok</label>
                  <input
                    id="stock"
                    className="input-control"
                    type="number"
                    min="0"
                    name="stock"
                    value={form.stock}
                    onChange={handleChange}
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="desc">Deskripsi</label>
                <textarea
                  id="desc"
                  className="input-control textarea-control"
                  name="desc"
                  value={form.desc}
                  onChange={handleChange}
                  placeholder="Deskripsi singkat produk"
                  rows={4}
                />
              </div>

              <div className="compact-action-row">
                <button type="submit" className="checkout-button" disabled={saving}>
                  {saving
                    ? "Menyimpan..."
                    : editingId
                    ? "Update Produk"
                    : "Tambah Produk"}
                </button>

                <button
                  type="button"
                  className="secondary-button"
                  onClick={resetForm}
                >
                  Reset
                </button>
              </div>
            </form>
          )}
        </section>

        <section className="cart-panel">
          <div className="section-header cart-header">
            <div>
              <h2>Daftar Produk</h2>
              <p>Kelola semua menu yang tersedia</p>
            </div>
          </div>

          <div className="product-filter-compact">
            <button
              type="button"
              className={`payment-btn ${filter === "all" ? "active" : ""}`}
              onClick={() => setFilter("all")}
            >
              Semua
            </button>
            <button
              type="button"
              className={`payment-btn ${filter === "active" ? "active" : ""}`}
              onClick={() => setFilter("active")}
            >
              Aktif
            </button>
            <button
              type="button"
              className={`payment-btn ${filter === "inactive" ? "active" : ""}`}
              onClick={() => setFilter("inactive")}
            >
              Nonaktif
            </button>
          </div>

          <div className="product-manage-list">
            {filteredProducts.map((product) => (
              <div key={product.id} className="product-manage-card product-manage-card--compact">
                <div className="cart-left">
                  <div className="cart-thumb">{product.icon || "🍽️"}</div>
                  <div className="cart-info">
                    <h4>{product.name}</h4>
                    <p>
                      {product.category} • {new Intl.NumberFormat("id-ID", {
                        style: "currency",
                        currency: "IDR",
                        maximumFractionDigits: 0,
                      }).format(product.price || 0)}
                    </p>
                    <strong>
                      Stok: {product.stock ?? 0} •{" "}
                      {product.isActive === false ? "Nonaktif" : "Aktif"}
                    </strong>
                  </div>
                </div>

                <div className="product-manage-actions compact-two-buttons">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => handleEdit(product)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => handleToggleActive(product)}
                  >
                    {product.isActive === false ? "Aktifkan" : "Nonaktifkan"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <nav className="bottom-nav bottom-nav--owner">
        {ownerNav.map((item) => {
          const active = location.pathname === item.path;
          return (
            <button
              key={item.path}
              type="button"
              className={`bottom-nav__item ${active ? "is-active" : ""}`}
              onClick={() => navigate(item.path)}
            >
              <span className="bottom-nav__icon">{item.icon}</span>
              <span className="bottom-nav__label">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}