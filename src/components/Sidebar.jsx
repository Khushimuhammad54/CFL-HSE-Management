import "./Sidebar.css";

export default function Sidebar({ activeMenu, setActiveMenu, role, allowedMenus = [] }) {
  const label = role === "ADMIN" ? "GM" : role || "USER";

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <h2>CFL</h2>
        <p>HSE Management System</p>
        <span className="sidebar-role">{label}</span>
      </div>

      <nav className="sidebar-navigation">
        {allowedMenus.map((item) => (
          <button
            key={item}
            type="button"
            className={`menu-item ${activeMenu === item ? "active" : ""}`}
            onClick={() => setActiveMenu(item)}
          >
            {item}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <small>© 2026 CFL HSE</small>
      </div>
    </aside>
  );
}
