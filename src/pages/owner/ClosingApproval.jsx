import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { logoutUser } from "../../firebase/auth";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import {
  approveClosingRequest,
  rejectClosingRequest,
  subscribeClosingRequests,
} from "../../firebase/firestore";
import "../../App.css";

function formatDateTime(timestamp) {
  if (!timestamp?.toDate) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(timestamp.toDate());
}

export default function ClosingApproval() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const toast = useToast();

  const [requests, setRequests] = useState([]);
  const [loadingId, setLoadingId] = useState("");

  useEffect(() => {
    const unsubscribe = subscribeClosingRequests(setRequests);
    return () => unsubscribe();
  }, []);

  const handleApprove = async (requestId) => {
    try {
      setLoadingId(requestId);
      await approveClosingRequest(requestId, user);
      toast.success("Closing disetujui. Shift ditutup.");
    } catch (error) {
      console.error(error);
      toast.error("Gagal approve closing.");
    } finally {
      setLoadingId("");
    }
  };

  const handleReject = async (requestId) => {
    try {
      setLoadingId(requestId);
      await rejectClosingRequest(requestId, user);
      toast.warning("Closing ditolak. Shift dibuka kembali.");
    } catch (error) {
      console.error(error);
      toast.error("Gagal reject closing.");
    } finally {
      setLoadingId("");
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
            <div className="hero-badge">Closing Approval</div>
            <button type="button" className="hero-logout" onClick={handleLogout}>
              Logout
            </button>
          </div>

          <div className="hero-content">
            <div>
              <h1>Approval Closing</h1>
              <p>
                Tinjau permintaan penutupan shift dan ambil keputusan dengan lebih cepat.
              </p>
            </div>
            <div className="hero-logo">✅</div>
          </div>
        </section>

        <section className="cart-panel">
          <div className="section-header cart-header">
            <div>
              <h2>Daftar Pengajuan</h2>
              <p>{requests.length} request ditemukan</p>
            </div>
          </div>

          {requests.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <h3>Belum ada pengajuan</h3>
              <p>Request closing dari karyawan akan muncul di sini.</p>
            </div>
          ) : (
            <div className="cart-list">
              {requests.map((request) => (
                <div key={request.id} className="approval-card">
                  <div className="history-top">
                    <div>
                      <h4>{request.requestedByName || "Karyawan"}</h4>
                      <p>{formatDateTime(request.requestedAt)}</p>
                    </div>
                    <span className="history-badge">
                      {(request.status || "-").toUpperCase()}
                    </span>
                  </div>

                  <div className="approval-note">
                    {request.note || "Tidak ada catatan."}
                  </div>

                  <div className="approval-actions">
                    <button
                      type="button"
                      className="checkout-button"
                      disabled={loadingId === request.id || request.status !== "pending"}
                      onClick={() => handleApprove(request.id)}
                    >
                      Approve
                    </button>

                    <button
                      type="button"
                      className="secondary-button"
                      disabled={loadingId === request.id || request.status !== "pending"}
                      onClick={() => handleReject(request.id)}
                    >
                      Reject
                    </button>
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