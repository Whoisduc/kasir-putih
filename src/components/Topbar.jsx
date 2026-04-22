export default function Topbar({ setOpen, user }) {
  return (
    <header className="topbar">
      <button className="menu-btn" onClick={() => setOpen(true)}>
        ☰
      </button>

      <h1>Dashboard</h1>

      <div className="topbar-user">
        <span>{user?.name}</span>
      </div>
    </header>
  );
}