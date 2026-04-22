import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { logoutUser } from "../../firebase/auth";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import {
  requestClosing,
  SHIFT_STATUS,
  subscribeShiftStatus,
} from "../../firebase/firestore";
import "../../App.css";

export default function Closing() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const toast = useToast();

  const [shift, setShift] = useState(null);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeShiftStatus((data) => {
      setShift(data);
    });

    return () => unsubscribe();
  }, []);

  const handleRequestClosing = async () => {
    try {
      setLoading(true);
      await requestClosing(user, note);
      toast.success("Permintaan closing berhasil dikirim ke owner.");
      navigate("/kasir", { replace: true });
    } catch (error) {
      console.error(error);
      toast.error("Gagal mengajukan closing.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    navigate("/login", { replace: true });
  };

  const canRequestClosing = shift?.status === SHIFT_STATUS.OPEN;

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
            <div className="hero-badge">Closing Request • Karyawan</div>
            <button type="button" className="hero-logout" onClick={handleLogout}>
              Logout
            </button>
          </div>

          <div className="hero-content">
            <div>
              <h1>Ajukan Closing</h1>
              <p>
                Ajukan penutupan shift ke owner. Setelah diajukan, transaksi akan
                ditahan sampai ada keputusan owner.
              </p>
            </div>
            <div className="hero-logo">🔒</div>
          </div>

          <div className="hero-stats">
            <div className="stat-card">
              <span className="stat-label">Status Shift</span>
              <strong className="stat-value">{shift?.status || "-"}</strong>
            </div>
          </div>
        </section>

        <section className="cart-panel">
          <div className="section-header cart-header">
            <div>
              <h2>Catatan Closing</h2>
              <p>Tambahkan catatan jika diperlukan</p>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="closing-note">Catatan</label>
            <textarea
              id="closing-note"
              className="input-control textarea-control"
              placeholder="Contoh: stok sudah dicek, outlet siap closing"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={5}
            />
          </div>

          <div className="secondary-action-wrap">
            <button
              type="button"
              className="checkout-button"
              disabled={!canRequestClosing || loading}
              onClick={handleRequestClosing}
            >
              {loading ? "Mengirim..." : "Ajukan Closing"}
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