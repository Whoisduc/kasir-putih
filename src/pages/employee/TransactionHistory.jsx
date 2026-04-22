import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { logoutUser } from "../../firebase/auth";
import { useAuth } from "../../context/AuthContext";
import { subscribeTransactions } from "../../firebase/firestore";
import "../../App.css";

const formatRupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

function formatDateTime(timestamp) {
  if (!timestamp?.toDate) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(timestamp.toDate());
}

function isToday(timestamp) {
  if (!timestamp?.toDate) return false;

  const date = timestamp.toDate();
  const now = new Date();

  return (
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear()
  );
}

export default function TransactionHistory() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    if (!user?.uid) return;

    const unsubscribe = subscribeTransactions(
      (data) => {
        setTransactions(data);
      },
      { cashierId: user.uid }
    );

    return () => unsubscribe();
  }, [user]);

  const handleLogout = async () => {
    await logoutUser();
    navigate("/login", { replace: true });
  };

  const todaySummary = useMemo(() => {
    const todayTransactions = transactions.filter((trx) => isToday(trx.createdAt));

    let totalSales = 0;
    let totalCash = 0;
    let totalQris = 0;
    let totalItems = 0;

    todayTransactions.forEach((trx) => {
      const trxTotal = Number(trx.total ?? 0);
      totalSales += trxTotal;

      if (trx.paymentMethod === "cash") {
        totalCash += trxTotal;
      }

      if (trx.paymentMethod === "qris") {
        totalQris += trxTotal;
      }

      totalItems += Number(trx.totalItems ?? 0);
    });

    return {
      totalTransactions: todayTransactions.length,
      totalSales,
      totalCash,
      totalQris,
      totalItems,
    };
  }, [transactions]);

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
            <div className="hero-badge">Riwayat Transaksi • Karyawan</div>
            <button type="button" className="hero-logout" onClick={handleLogout}>
              Logout
            </button>
          </div>

          <div className="hero-content">
            <div>
              <h1>Riwayat Transaksi</h1>
              <p>
                Lihat transaksi yang sudah kamu lakukan dan pantau total uang
                hari ini agar tidak terjadi selisih.
              </p>
            </div>
            <div className="hero-logo">🧾</div>
          </div>
        </section>

        <section className="section-header">
          <div>
            <h2>Ringkasan Hari Ini</h2>
            <p>Rekap transaksi untuk perhitungan kas harian</p>
          </div>
        </section>

        <section className="owner-summary-grid analytics-summary-grid">
          <div className="summary-card">
            <span>Total Transaksi</span>
            <strong>{todaySummary.totalTransactions}</strong>
          </div>

          <div className="summary-card">
            <span>Total Item Terjual</span>
            <strong>{todaySummary.totalItems}</strong>
          </div>

          <div className="summary-card">
            <span>Total Pemasukan</span>
            <strong>{formatRupiah(todaySummary.totalSales)}</strong>
          </div>

          <div className="summary-card">
            <span>Cash Hari Ini</span>
            <strong>{formatRupiah(todaySummary.totalCash)}</strong>
          </div>

          <div className="summary-card">
            <span>QRIS Hari Ini</span>
            <strong>{formatRupiah(todaySummary.totalQris)}</strong>
          </div>
        </section>

        <section className="cart-panel">
          <div className="section-header cart-header">
            <div>
              <h2>Daftar Transaksi</h2>
              <p>{transactions.length} transaksi ditemukan</p>
            </div>
          </div>

          {transactions.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <h3>Belum ada transaksi</h3>
              <p>Transaksi yang berhasil disimpan akan muncul di sini.</p>
            </div>
          ) : (
            <div className="cart-list">
              {transactions.map((trx) => (
                <div key={trx.id} className="history-card">
                  <div className="history-top">
                    <div>
                      <h4>{formatRupiah(trx.total || 0)}</h4>
                      <p>{formatDateTime(trx.createdAt)}</p>
                    </div>
                    <span className="history-badge">
                      {(trx.paymentMethod || "-").toUpperCase()}
                    </span>
                  </div>

                  <div className="owner-transaction-meta">
                    <span>Total Item: {trx.totalItems || 0}</span>
                    <span>
                      Status: {isToday(trx.createdAt) ? "Transaksi Hari Ini" : "Arsip"}
                    </span>
                  </div>

                  <div className="history-items">
                    {(trx.items || []).map((item, index) => (
                      <div key={`${trx.id}-${index}`} className="history-item-row">
                        <span>{item.name} × {item.qty}</span>
                        <strong>{formatRupiah(item.subtotal || 0)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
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