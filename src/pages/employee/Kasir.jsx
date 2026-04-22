import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { logoutUser } from "../../firebase/auth";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import {
  createTransactionWithStock,
  SHIFT_STATUS,
  subscribeProducts,
  subscribeShiftStatus,
} from "../../firebase/firestore";
import "../../App.css";

const categoryColor = {
  "Best Seller": "#fb923c",
  Sweet: "#f472b6",
  Gurih: "#4ade80",
  Snack: "#60a5fa",
};

const formatRupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

export default function Kasir() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [shift, setShift] = useState(null);
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [loadingCheckout, setLoadingCheckout] = useState(false);

  useEffect(() => {
    const unsubscribeProducts = subscribeProducts((items) => {
      const activeProducts = items.filter((item) => item.isActive !== false);
      setProducts(activeProducts);
    });

    const unsubscribeShift = subscribeShiftStatus((data) => {
      setShift(data);
    });

    return () => {
      unsubscribeProducts();
      unsubscribeShift();
    };
  }, []);

  const addToCart = (product) => {
    if ((product.stock ?? 0) <= 0) {
      toast.warning("Stok produk habis.");
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);

      if (existing) {
        if (existing.qty >= product.stock) {
          toast.warning("Jumlah melebihi stok tersedia.");
          return prev;
        }

        return prev.map((item) =>
          item.id === product.id
            ? { ...item, qty: item.qty + 1, subtotal: (item.qty + 1) * item.price }
            : item
        );
      }

      return [
        ...prev,
        {
          ...product,
          qty: 1,
          subtotal: product.price,
        },
      ];
    });
  };

  const increaseQty = (id) => {
    setCart((prev) =>
      prev.map((item) => {
        const latestProduct = products.find((product) => product.id === id);
        const latestStock = latestProduct?.stock ?? 0;

        if (item.qty >= latestStock) {
          return item;
        }

        if (item.id === id) {
          return {
            ...item,
            qty: item.qty + 1,
            subtotal: (item.qty + 1) * item.price,
          };
        }

        return item;
      })
    );
  };

  const decreaseQty = (id) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id
            ? {
                ...item,
                qty: item.qty - 1,
                subtotal: (item.qty - 1) * item.price,
              }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const removeItem = (id) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const total = useMemo(
    () => cart.reduce((sum, item) => sum + item.subtotal, 0),
    [cart]
  );

  const isShiftOpen = shift?.status === SHIFT_STATUS.OPEN;

  const handleCheckout = async () => {
    if (!isShiftOpen) {
      toast.warning("Shift belum dibuka owner.");
      return;
    }

    if (cart.length === 0) {
      toast.warning("Keranjang masih kosong.");
      return;
    }

    try {
      setLoadingCheckout(true);

      await createTransactionWithStock({
        cart,
        total,
        totalItems,
        paymentMethod,
        user,
      });

      toast.success("Transaksi berhasil disimpan.");
      setCart([]);
      setPaymentMethod("cash");
    } catch (error) {
      console.error("Gagal simpan transaksi:", error);
      toast.error(error.message || "Terjadi kesalahan saat menyimpan transaksi.");
    } finally {
      setLoadingCheckout(false);
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    navigate("/login", { replace: true });
  };

  const kasirNav = [
    { label: "Kasir", icon: "🛍️", path: "/kasir" },
    { label: "Riwayat", icon: "🧾", path: "/kasir/history" },
    { label: "Closing", icon: "🔒", path: "/kasir/closing" },
  ];

  return (
    <div className="page-shell page-shell--with-bottomnav">
      <div className="container">
        <section className="hero">
          <div className="hero-topbar">
            <div className="hero-badge">Dashboard Karyawan • Shanum POS</div>
            <button type="button" className="hero-logout" onClick={handleLogout}>
              Logout
            </button>
          </div>

          <div className="hero-content">
            <div>
              <h1>Kasir Risol Shanum</h1>
              <p>
                Halo, {user?.name || "Karyawan"}. Kelola transaksi harian dengan
                cepat, nyaman, dan responsif.
              </p>
            </div>

            <div className="hero-logo">🛍️</div>
          </div>

          <div className="hero-stats">
            <div className="stat-card">
              <span className="stat-label">Status Shift</span>
              <strong className="stat-value">{shift?.status || "-"}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Metode</span>
              <strong className="stat-value">
                {paymentMethod === "cash" ? "Cash" : "QRIS"}
              </strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Total</span>
              <strong className="stat-value">{formatRupiah(total)}</strong>
            </div>
          </div>
        </section>

        {!isShiftOpen ? (
          <section className="cart-panel">
            <div className="empty-state">
              <div className="empty-icon">⏳</div>
              <h3>
                {shift?.status === SHIFT_STATUS.CLOSING_REQUESTED
                  ? "Menunggu Approval Closing"
                  : "Shift Belum Dibuka"}
              </h3>
              <p>
                {shift?.status === SHIFT_STATUS.CLOSING_REQUESTED
                  ? "Transaksi dihentikan sementara sampai owner menyetujui atau menolak closing."
                  : "Karyawan belum bisa melakukan transaksi. Tunggu owner membuka shift terlebih dahulu."}
              </p>
            </div>
          </section>
        ) : null}

        <section className="section-header">
          <div>
            <h2>Daftar Produk</h2>
            <p>Pilih menu yang ingin ditambahkan ke transaksi</p>
          </div>
        </section>

        <section className="product-grid">
          {products.map((product) => {
            const isOutOfStock = (product.stock ?? 0) <= 0;

            return (
              <button
                key={product.id}
                className={`product-card ${isOutOfStock ? "disabled-card" : ""}`}
                onClick={() => addToCart(product)}
                disabled={!isShiftOpen || isOutOfStock}
                type="button"
              >
                <div className="product-top">
                  <div className="product-icon">{product.icon}</div>
                  <span
                    className="product-chip"
                    style={{ backgroundColor: categoryColor[product.category] }}
                  >
                    {product.category}
                  </span>
                </div>

                <div className="product-body">
                  <h3>{product.name}</h3>
                  <p>{product.desc}</p>
                </div>

                <div className="product-bottom">
                  <div>
                    <strong>{formatRupiah(product.price)}</strong>
                    <div className="stock-label">Stok: {product.stock ?? 0}</div>
                  </div>
                  <span className="add-button">
                    {isOutOfStock ? "Habis" : "Tambah"}
                  </span>
                </div>
              </button>
            );
          })}
        </section>

        <section className="cart-panel">
          <div className="section-header cart-header">
            <div>
              <h2>Keranjang</h2>
              <p>{totalItems} item dipilih</p>
            </div>
          </div>

          {cart.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🧾</div>
              <h3>Belum ada transaksi</h3>
              <p>Tambahkan produk terlebih dahulu untuk mulai checkout.</p>
            </div>
          ) : (
            <div className="cart-list">
              {cart.map((item) => (
                <div key={item.id} className="cart-item">
                  <div className="cart-left">
                    <div className="cart-thumb">{item.icon}</div>

                    <div className="cart-info">
                      <h4>{item.name}</h4>
                      <p>
                        {formatRupiah(item.price)} × {item.qty}
                      </p>
                      <strong>{formatRupiah(item.subtotal)}</strong>
                    </div>
                  </div>

                  <div className="cart-actions">
                    <div className="qty-control">
                      <button type="button" onClick={() => decreaseQty(item.id)}>
                        -
                      </button>
                      <span>{item.qty}</span>
                      <button type="button" onClick={() => increaseQty(item.id)}>
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      className="remove-btn"
                      onClick={() => removeItem(item.id)}
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="payment-box">
            <div className="payment-title">Metode Pembayaran</div>

            <div className="payment-methods">
              <button
                type="button"
                className={`payment-btn ${
                  paymentMethod === "cash" ? "active" : ""
                }`}
                onClick={() => setPaymentMethod("cash")}
              >
                <span>💵</span>
                Cash
              </button>

              <button
                type="button"
                className={`payment-btn ${
                  paymentMethod === "qris" ? "active" : ""
                }`}
                onClick={() => setPaymentMethod("qris")}
              >
                <span>📱</span>
                QRIS
              </button>
            </div>
          </div>
        </section>

        <section className="checkout-inline">
          <div className="checkout-card checkout-card--inline">
            <div className="checkout-summary">
              <span>Total Bayar</span>
              <strong>{formatRupiah(total)}</strong>
            </div>

            <button
              className="checkout-button"
              onClick={handleCheckout}
              disabled={loadingCheckout || !isShiftOpen}
            >
              {loadingCheckout ? "Menyimpan..." : "Bayar Sekarang"}
            </button>
          </div>
        </section>
      </div>

      <nav className="bottom-nav">
        {kasirNav.map((item) => {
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