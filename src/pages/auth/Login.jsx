import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginUser } from "../../firebase/auth";
import "../../App.css";

export default function Login() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleChange(e) {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    try {
      setLoading(true);

      const user = await loginUser(form.email, form.password);

      if (user.role === "owner") {
        navigate("/owner", { replace: true });
        return;
      }

      if (user.role === "employee") {
        navigate("/kasir", { replace: true });
        return;
      }

      setError("Role user tidak valid.");
    } catch (error) {
      console.error("LOGIN PAGE ERROR:", error);

      if (error.code === "auth/invalid-credential") {
        setError("Email atau password salah.");
      } else if (error.code === "permission-denied") {
        setError("Akses Firestore ditolak. Cek Firestore Rules.");
      } else if (error.message === "USER_PROFILE_NOT_FOUND") {
        setError("Login berhasil, tapi profil user di collection users tidak ditemukan.");
      } else {
        setError(error.message || "Terjadi kesalahan saat login.");
      }
    }
  }

  return (
    <div className="page-shell auth-shell">
      <div className="container auth-container">
        <section className="hero">
          <div className="hero-badge">Shanum POS • Authentication</div>

          <div className="hero-content">
            <div>
              <h1>Masuk ke Sistem Kasir</h1>
              <p>
                Login sebagai owner atau karyawan untuk mengakses dashboard
                sesuai role.
              </p>
            </div>
            <div className="hero-logo">👋</div>
          </div>

          <div className="hero-stats">
            <div className="stat-card">
              <span className="stat-label">Mode</span>
              <strong className="stat-value">Secure Login</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Role</span>
              <strong className="stat-value">Owner / Karyawan</strong>
            </div>
          </div>
        </section>

        <section className="cart-panel auth-panel">
          <div className="section-header auth-header">
            <div>
              <h2>Login</h2>
              <p>Masukkan email dan password akun kamu</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                className="input-control"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="contoh@email.com"
                autoComplete="email"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                className="input-control"
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Masukkan password"
                autoComplete="current-password"
                required
              />
            </div>

            {error ? <p className="error-text">{error}</p> : null}

            <button type="submit" className="checkout-button" disabled={loading}>
              {loading ? "Memproses..." : "Login"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}