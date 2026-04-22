import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { logoutUser } from "../../firebase/auth";
import {
  getAnalyticsSummary,
  subscribeAllTransactions,
  subscribeShiftStatus,
} from "../../firebase/firestore";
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

export default function OwnerDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [shift, setShift] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [showFilter, setShowFilter] = useState(false);

  const [customType, setCustomType] = useState("date");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [startMonth, setStartMonth] = useState("");
  const [endMonth, setEndMonth] = useState("");
  const [selectedYear, setSelectedYear] = useState("");

  useEffect(() => {
    const unsubscribeShift = subscribeShiftStatus((data) => {
      setShift(data);
    });

    const unsubscribeTransactions = subscribeAllTransactions((data) => {
      setTransactions(data);
    });

    return () => {
      unsubscribeShift();
      unsubscribeTransactions();
    };
  }, []);

  const analyticsFilters = {
    customType,
    startDate,
    endDate,
    startMonth,
    endMonth,
    selectedYear,
  };

  const summary = useMemo(
    () => getAnalyticsSummary(transactions, analyticsFilters),
    [transactions, customType, startDate, endDate, startMonth, endMonth, selectedYear]
  );

  const handleLogout = async () => {
    await logoutUser();
    navigate("/login", { replace: true });
  };

  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 5 }, (_, i) => String(currentYear - i));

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
        <div className="owner-dashboard-layout">
          <div className="owner-main-column">
            <section className="hero owner-hero">
              <div className="hero-topbar">
                <div className="hero-badge">Owner Dashboard</div>
                <button type="button" className="hero-logout" onClick={handleLogout}>
                  Logout
                </button>
              </div>

              <div className="hero-content">
                <div>
                  <h1>Halo, {user?.name || "Owner"}</h1>
                  <p>
                    Pantau performa penjualan, transaksi, dan produk terlaris dalam satu dashboard.
                  </p>
                </div>

                <div className="hero-logo">📊</div>
              </div>

              <div className="hero-stats">
                <div className="stat-card">
                  <span className="stat-label">Shift Saat Ini</span>
                  <strong className="stat-value">{shift?.status || "-"}</strong>
                </div>
                <div className="stat-card">
                  <span className="stat-label">Filter Aktif</span>
                  <strong className="stat-value">{summary.label}</strong>
                </div>
                <div className="stat-card">
                  <span className="stat-label">Omzet</span>
                  <strong className="stat-value">
                    {formatRupiah(summary.totalSales)}
                  </strong>
                </div>
              </div>
            </section>

            <section className="section-header">
              <div>
                <h2>Ringkasan Analitik</h2>
                <p>{summary.label}</p>
              </div>
            </section>

            <section className="owner-summary-grid analytics-summary-grid">
              <div className="summary-card">
                <span>Total Omzet</span>
                <strong>{formatRupiah(summary.totalSales)}</strong>
              </div>

              <div className="summary-card">
                <span>Total Transaksi</span>
                <strong>{summary.totalTransactions}</strong>
              </div>

              <div className="summary-card">
                <span>Total Item Terjual</span>
                <strong>{summary.totalItemsSold}</strong>
              </div>

              <div className="summary-card">
                <span>Pembayaran Cash</span>
                <strong>{formatRupiah(summary.totalCash)}</strong>
              </div>

              <div className="summary-card">
                <span>Pembayaran QRIS</span>
                <strong>{formatRupiah(summary.totalQris)}</strong>
              </div>

              <div className="summary-card">
                <span>Produk Terlaris</span>
                <strong>{summary.topProducts[0]?.name || "-"}</strong>
              </div>
            </section>
          </div>

          <div className="owner-side-column">
            <section className="cart-panel owner-side-panel">
              <div
                className="filter-toggle"
                onClick={() => setShowFilter((prev) => !prev)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    setShowFilter((prev) => !prev);
                  }
                }}
              >
                <div>
                  <h2>Custom Filter</h2>
                  <p>Pilih berdasarkan tanggal, bulan, atau tahun</p>
                </div>
                <span className={`filter-arrow ${showFilter ? "open" : ""}`}>▼</span>
              </div>

              {showFilter && (
                <>
                  <div className="payment-methods analytics-filter-grid">
                    <button
                      type="button"
                      className={`payment-btn ${customType === "date" ? "active" : ""}`}
                      onClick={() => setCustomType("date")}
                    >
                      Rentang Tanggal
                    </button>
                    <button
                      type="button"
                      className={`payment-btn ${customType === "month" ? "active" : ""}`}
                      onClick={() => setCustomType("month")}
                    >
                      Rentang Bulan
                    </button>
                    <button
                      type="button"
                      className={`payment-btn ${customType === "year" ? "active" : ""}`}
                      onClick={() => setCustomType("year")}
                    >
                      Tahun Tertentu
                    </button>
                  </div>

                  {customType === "date" ? (
                    <div className="filter-input-grid">
                      <div className="form-group">
                        <label htmlFor="startDate">Dari Tanggal</label>
                        <input
                          id="startDate"
                          type="date"
                          className="input-control"
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                        />
                      </div>

                      <div className="form-group">
                        <label htmlFor="endDate">Sampai Tanggal</label>
                        <input
                          id="endDate"
                          type="date"
                          className="input-control"
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                        />
                      </div>
                    </div>
                  ) : null}

                  {customType === "month" ? (
                    <div className="filter-input-grid">
                      <div className="form-group">
                        <label htmlFor="startMonth">Dari Bulan</label>
                        <input
                          id="startMonth"
                          type="month"
                          className="input-control"
                          value={startMonth}
                          onChange={(e) => setStartMonth(e.target.value)}
                        />
                      </div>

                      <div className="form-group">
                        <label htmlFor="endMonth">Sampai Bulan</label>
                        <input
                          id="endMonth"
                          type="month"
                          className="input-control"
                          value={endMonth}
                          onChange={(e) => setEndMonth(e.target.value)}
                        />
                      </div>
                    </div>
                  ) : null}

                  {customType === "year" ? (
                    <div className="filter-input-grid single-filter-input">
                      <div className="form-group">
                        <label htmlFor="selectedYear">Pilih Tahun</label>
                        <select
                          id="selectedYear"
                          className="input-control"
                          value={selectedYear}
                          onChange={(e) => setSelectedYear(e.target.value)}
                        >
                          <option value="">Pilih tahun</option>
                          {yearOptions.map((year) => (
                            <option key={year} value={year}>
                              {year}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ) : null}
                </>
              )}
            </section>

            <section className="cart-panel owner-side-panel">
              <div className="section-header cart-header">
                <div>
                  <h2>Top Produk</h2>
                  <p>{summary.label}</p>
                </div>
              </div>

              {summary.topProducts.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📊</div>
                  <h3>Belum ada data penjualan</h3>
                  <p>Top produk akan tampil setelah ada transaksi pada filter ini.</p>
                </div>
              ) : (
                <div className="cart-list">
                  {summary.topProducts.map((item, index) => (
                    <div key={item.name} className="history-card compact-history-card">
                      <div className="history-item-row">
                        <span>
                          #{index + 1} {item.name}
                        </span>
                        <strong>{item.qty} terjual</strong>
                      </div>
                      <div className="analytics-subtext">
                        Omzet: {formatRupiah(item.revenue)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="cart-panel owner-side-panel">
              <div className="section-header cart-header">
                <div>
                  <h2>Transaksi Terbaru</h2>
                  <p>{summary.label}</p>
                </div>
              </div>

              {summary.filteredTransactions.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📭</div>
                  <h3>Belum ada transaksi</h3>
                  <p>Transaksi untuk filter ini akan muncul di sini.</p>
                </div>
              ) : (
                <div className="cart-list">
                  {summary.filteredTransactions.slice(0, 5).map((trx) => (
                    <div key={trx.id} className="history-card compact-history-card">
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
                        <span>Kasir: {trx.cashierName || "-"}</span>
                        <span>Total Item: {trx.totalItems || 0}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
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