
function Navbar({ currentUser, onLogout }) {
    const fullName =
        currentUser?.fullName ||
        currentUser?.full_name ||
        currentUser?.username ||
        "User";

    const role = (
        currentUser?.role ||
        currentUser?.role_name ||
        "USER"
    ).replaceAll("_", " ");

    return (
        <header className="navbar">
            <div className="navbar-left">
                <h2>CFL HSE Management System</h2>
            </div>

            <div className="navbar-right">
                <div className="navbar-user">
                    <div className="navbar-avatar">
                        {fullName.charAt(0).toUpperCase()}
                    </div>

                    <div className="navbar-user-info">
                        <strong>{fullName}</strong>
                        <span>{role}</span>
                    </div>
                </div>

                <button
                    type="button"
                    className="logout-btn"
                    onClick={onLogout}
                >
                    Logout
                </button>
            </div>
        </header>
    );
}

export default Navbar;
