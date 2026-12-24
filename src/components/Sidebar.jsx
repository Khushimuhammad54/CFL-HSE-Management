import "./Sidebar.css";

export default function Sidebar({ activeMenu, setActiveMenu, currentUser, role }) {
  const groups = {
    "HSE": ["Dashboard", "Employees", "Inspections", "Corrective Actions / NC Tracking", "Training", "Fire Safety Inspections", "Incident Reporting", "PPE", "Item Registration", "Stock Receiving", "Stock Balance", "Stock Issuance", "HOD Approvals", "Reports & KPIs"]
  };
  const menus = groups.HSE;
  return <aside className="sidebar">
    <div className="sidebar-logo"><h2>CFL</h2><p>HSE Management System</p><span className="sidebar-role">{role === "ADMIN" ? "GM" : role}</span></div>
    <nav className="sidebar-navigation">
      {menus.map(item => <button key={item} type="button" className={`menu-item ${activeMenu === item ? "active" : ""}`} onClick={() => setActiveMenu(item)}>{item}</button>)}
    </nav>
    <div className="sidebar-footer"><small>© 2026 CFL HSE</small></div>
  </aside>;
}
