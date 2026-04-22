import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { logoutUser } from "../../firebase/auth";
import { subscribeAllTransactions } from "../../firebase/firestore";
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

function filterTransactions(transactions, filters) {
  const {
    customType,
    startDate,
    endDate,
    startMonth,
    endMonth,
    selectedYear,
  } = filters;

  let start = null;
  let end = null;
  let label = "Semua Transaksi";

  if (customType === "date") {
    if (startDate && endDate) {
      start = new Date(`${startDate}T00:00:00`);
      end = new Date(`${endDate}T23:59:59`);
      label = `${startDate} s/d ${endDate}`;
    } else {
      return { label: "Semua Transaksi", data: transactions };
    }
  }

  if (customType === "month") {
    if (startMonth && endMonth) {
      const [startYearVal, startMonthVal] = startMonth.split("-").map(Number);
      const [endYearVal, endMonthVal] = endMonth.split("-").map(Number);

      start = new Date(startYearVal, startMonthVal - 1, 1, 0, 0, 0);
      end = new Date(endYearVal, endMonthVal, 0, 23, 59, 59);
      label = `${startMonth} s/d ${endMonth}`;
    } else {
      return { label: "Semua Transaksi", data: transactions };
    }
  }

  if (customType === "year") {
    if (selectedYear) {
      const year = Number(selectedYear);
      start = new Date(year, 0, 1, 0, 0, 0);
      end = new Date(year, 11, 31, 23, 59, 59);
      label = `Tahun ${selectedYear}`;
    } else {
      return { label: "Semua Transaksi", data: transactions };
    }
  }

  const filtered = transactions.filter((trx) => {
    if (!trx.createdAt?.toDate || !start || !end) return true;
    const trxDate = trx.createdAt.toDate();
    return trxDate >= start && trxDate <= end;
  });

  return { label, data: filtered };
}

export default function Transactions() {
  const navigate = useNavigate();
  const location = useLocation();
  const [transactions, setTransactions] = useState([]);
  const [showFilter, setShowFilter] = useState(false);

  const [customType, setCustomType] = useState("date");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [startMonth, setStartMonth] = useState("");
  const [endMonth, setEndMonth] = useState("");
  const [selectedYear, setSelectedYear] = useState("");

  useEffect(() => {
    const unsubscribe = subscribeAllTransactions((data) => {
      setTransactions(data);
    });

    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await logoutUser();
    navigate("/login", { replace: true });
  };

  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 5 }, (_, i) => String(currentYear - i));

  const filteredResult = useMemo(
    () =>
      filterTransactions(transactions, {
        customType,
        startDate,
        endDate,
        startMonth,
        endMonth,
        selectedYear,
      }),
    [transactions, customType, startDate, endDate, startMonth, endMonth, selectedYear]
  );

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
            <div className="hero-badge">Transaction History</div>
            <button type="button" className="hero-logout" onClick={handleLogout}>
              Logout
            </button>
          </div>

          <div className="hero-content">
            <div>
              <h1>Semua Transaksi</h1>
              <p>
                Tinjau seluruh transaksi dengan filter yang memudahkan analisis harian hingga tahunan.
              </p>
            </div>
            <div className="hero-logo">📚</div>
          </div>
        </section>

        <section className="cart-panel">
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

        <section className="cart-panel">
          <div className="section-header cart-header">
            <div>
              <h2>Daftar Transaksi</h2>
              <p>
                {filteredResult.data.length} transaksi ditemukan • {filteredResult.label}
              </p>
            </div>
          </div>

          {filteredResult.data.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <h3>Belum ada transaksi</h3>
              <p>Transaksi yang sesuai filter akan muncul di sini.</p>
            </div>
          ) : (
            <div className="cart-list">
              {filteredResult.data.map((trx) => (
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
                    <span>Kasir: {trx.cashierName || "-"}</span>
                    <span>Total Item: {trx.totalItems || 0}</span>
                  </div>

                  <div className="history-items">
                    {(trx.items || []).map((item, index) => (
                      <div key={`${trx.id}-${index}`} className="history-item-row">
                        <span>
                          {item.name} × {item.qty}
                        </span>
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