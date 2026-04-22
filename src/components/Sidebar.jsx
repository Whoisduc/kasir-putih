import { NavLink } from "react-router-dom";

export default function Sidebar({ open, setOpen }) {
  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <div className="sidebar-header">
        <h2>Shanum</h2>
        <button onClick={() => setOpen(false)}>✕</button>
      </div>

      <nav className="sidebar-menu">
        <NavLink to="/owner">Dashboard</NavLink>
        <NavLink to="/owner/products">Produk</NavLink>
        <NavLink to="/owner/stocks">Stok</NavLink>
        <NavLink to="/owner/history">Riwayat</NavLink>
      </nav>
    </aside>
  );
}