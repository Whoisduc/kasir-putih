import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { logoutUser } from "../../firebase/auth";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import {
  closeShift,
  openShift,
  seedDefaultProducts,
  SHIFT_STATUS,
  subscribeProducts,
  subscribeShiftStatus,
  updateProductStock,
} from "../../firebase/firestore";
import "../../App.css";

const defaultProducts = [
  {
    name: "Piscok Lumer",
    price: 2000,
    icon: "🍌",
    desc: "Pisang coklat lumer di dalam",
    category: "Sweet",
    stock: 0,
  },
  {
    name: "Risol Mayo",
    price: 2000,
    icon: "🥐",
    desc: "Isi mayo gurih favorit",
    category: "Best Seller",
    stock: 0,
  },
  {
    name: "Risol Ayam Suwir",
    price: 2000,
    icon: "🍗",
    desc: "Ayam suwir gurih dan padat",
    category: "Gurih",
    stock: 0,
  },
  {
    name: "Risol Matcha",
    price: 2000,
    icon: "🍵",
    desc: "Rasa matcha unik dan creamy",
    category: "Sweet",
    stock: 0,
  },
  {
    name: "Bola-Bola Ubi",
    price: 2000,
    icon: "🍠",
    desc: "Ubi manis digoreng renyah",
    category: "Snack",
    stock: 0,
  },
  {
    name: "Lumpia Ubi Strawberry",
    price: 2000,
    icon: "🍓",
    desc: "Ubi manis dengan isian strawberry",
    category: "Sweet",
    stock: 0,
  },
  {
    name: "Tahu Isi Bakso",
    price: 2000,
    icon: "🥟",
    desc: "Tahu isi bakso gurih",
    category: "Gurih",
    stock: 0,
  },
  {
    name: "Cireng Ayam Suwir",
    price: 2000,
    icon: "🍘",
    desc: "Cireng isi ayam suwir pedas gurih",
    category: "Snack",
    stock: 0,
  },
];

export default function StockManagement() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [shift, setShift] = useState(null);
  const [loadingSeed, setLoadingSeed] = useState(false);
  const [savingId, setSavingId] = useState("");
  const [stockInputs, setStockInputs] = useState({});

  useEffect(() => {
    const unsubscribeProducts = subscribeProducts((items) => {
      setProducts(items);

      const nextInputs = {};
      items.forEach((item) => {
        nextInputs[item.id] = item.stock ?? 0;
      });
      setStockInputs(nextInputs);
    });

    const unsubscribeShift = subscribeShiftStatus((data) => {
      setShift(data);
    });

    return () => {
      unsubscribeProducts();
      unsubscribeShift();
    };
  }, []);

  const handleSeedProducts = async () => {
    try {
      setLoadingSeed(true);
      await seedDefaultProducts(defaultProducts);
      toast.success("Produk default berhasil disiapkan.");
    } catch (error) {
      console.error(error);
      toast.error("Gagal menyiapkan produk default.");
    } finally {
      setLoadingSeed(false);
    }
  };

  const handleChangeStock = (productId, value) => {
    setStockInputs((prev) => ({
      ...prev,
      [productId]: value,
    }));
  };

  const handleSaveStock = async (productId) => {
    try {
      setSavingId(productId);
      await updateProductStock(productId, stockInputs[productId]);
      toast.success("Stok berhasil diupdate.");
    } catch (error) {
      console.error(error);
      toast.error("Gagal update stok.");
    } finally {
      setSavingId("");
    }
  };

  const handleOpenShift = async () => {
    try {
      await openShift(user);
      toast.success("Shift berhasil dibuka.");
    } catch (error) {
      console.error(error);
      toast.error("Gagal membuka shift.");
    }
  };

  const handleCloseShift = async () => {
    try {
      await closeShift(user);
      toast.success("Shift berhasil ditutup.");
    } catch (error) {
      console.error(error);
      toast.error("Gagal menutup shift.");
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
            <div className="hero-badge">Inventory & Shift Control</div>
            <button type="button" className="hero-logout" onClick={handleLogout}>
              Logout
            </button>
          </div>

          <div className="hero-content">
            <div>
              <h1>Kelola Stok & Shift</h1>
              <p>
                Kelola ketersediaan produk dan kontrol operasional shift secara lebih rapi.
              </p>
            </div>
            <div className="hero-logo">📦</div>
          </div>

          <div className="hero-stats">
            <div className="stat-card">
              <span className="stat-label">Status Shift</span>
              <strong className="stat-value">{shift?.status || "-"}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Total Produk</span>
              <strong className="stat-value">{products.length}</strong>
            </div>
          </div>
        </section>

        <section className="cart-panel">
          <div className="section-header cart-header">
            <div>
              <h2>Kontrol Shift</h2>
              <p>Buka atau tutup operasional outlet</p>
            </div>
          </div>

          <div className="owner-action-grid">
            <button
              type="button"
              className={`payment-btn ${
                shift?.status === SHIFT_STATUS.OPEN ? "active" : ""
              }`}
              onClick={handleOpenShift}
            >
              Buka Shift
            </button>

            <button
              type="button"
              className={`payment-btn ${
                shift?.status === SHIFT_STATUS.CLOSED ? "active" : ""
              }`}
              onClick={handleCloseShift}
            >
              Tutup Shift
            </button>
          </div>
        </section>

        {/* <section className="cart-panel">
          <div className="section-header cart-header">
            <div>
              <h2>Setup Produk</h2>
              <p>Siapkan produk default sekali di awal</p>
            </div>
          </div>

          <button
            type="button"
            className="checkout-button"
            onClick={handleSeedProducts}
            disabled={loadingSeed}
          >
            {loadingSeed ? "Menyiapkan..." : "Seed Produk Default"}
          </button>
        </section> */}

        <section className="cart-panel">
          <div className="section-header cart-header">
            <div>
              <h2>Daftar Stok</h2>
              <p>Atur stok setiap menu</p>
            </div>
          </div>

          <div className="stock-list-compact">
            {products.map((product) => (
              <div key={product.id} className="stock-compact-card">
                <div className="stock-compact-top">
                  <div className="cart-left">
                    <div className="cart-thumb">{product.icon}</div>
                    <div className="cart-info">
                      <h4>{product.name}</h4>
                      <p>{product.category}</p>
                      <strong>Stok saat ini: {product.stock ?? 0}</strong>
                    </div>
                  </div>
                </div>

                <div className="stock-compact-actions">
                  <input
                    type="number"
                    min="0"
                    className="input-control stock-input"
                    value={stockInputs[product.id] ?? 0}
                    onChange={(e) => handleChangeStock(product.id, e.target.value)}
                  />
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => handleSaveStock(product.id)}
                    disabled={savingId === product.id}
                  >
                    {savingId === product.id ? "Menyimpan..." : "Simpan"}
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