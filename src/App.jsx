
import { useEffect, useState } from "react";
import "./App.css";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Employees from "./pages/Employees";
import Attendance from "./pages/Attendance";
import Inspections from "./pages/Inspections";
import NonConformities from "./pages/NonConformities";
import Training from "./pages/Training";
import ShiftRoster from "./pages/ShiftRoster";
import FireSafety from "./pages/FireSafety";
import Incidents from "./pages/Incidents";
import PPE from "./pages/PPE";
import Reports from "./pages/Reports";
import Inventory from "./pages/Inventory";
import ItemRegistration from "./pages/ItemRegistration";
import HODApprovals from "./pages/HODApprovals";

import LeaveManagement from "./pages/LeaveManagement";
import LeaveApprovals from "./pages/LeaveApprovals";

import OvertimeManagement from "./pages/overtime/OvertimeManagement";
import OvertimeApprovals from "./pages/overtime/OvertimeApprovals";

import Sidebar from "./components/Sidebar";
import Navbar from "./components/Navbar";

function ModulePlaceholder({ title }) {
    return (
        <div style={{
            padding: "30px",
            background: "#ffffff",
            borderRadius: "12px",
            minHeight: "250px",
            boxShadow: "0 2px 10px rgba(0,0,0,0.05)"
        }}>
            <h2 style={{
                color: "#172554",
                marginBottom: "12px"
            }}>
                {title}
            </h2>

            <p style={{ color: "#64748b" }}>
                This module is under development.
            </p>

            <p style={{
                color: "#64748b",
                fontSize: "13px"
            }}>
                The module will be implemented according to the CFL HSE
                Management System structure.
            </p>
        </div>
    );
}

function App() {
    const [activeMenu, setActiveMenu] = useState("Dashboard");
    const [currentUser, setCurrentUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem("token");
        const savedUser = localStorage.getItem("user");

        if (token && savedUser) {
            try {
                const user = JSON.parse(savedUser);

                setCurrentUser({
                    ...user,
                    role: String(
                        user.role || user.role_name || ""
                    )
                        .toUpperCase()
                        .replaceAll(" ", "_")
                });
            } catch (error) {
                console.error("User data error:", error);
                localStorage.removeItem("token");
                localStorage.removeItem("user");
            }
        }

        setAuthLoading(false);
    }, []);

    const handleLogin = (user) => {
        setCurrentUser({
            ...user,
            role: String(
                user.role || user.role_name || ""
            )
                .toUpperCase()
                .replaceAll(" ", "_")
        });

        setActiveMenu("Dashboard");
    };

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setCurrentUser(null);
        setActiveMenu("Dashboard");
    };

    const role = String(currentUser?.role || "")
        .toUpperCase()
        .replaceAll(" ", "_");

    const roleMenus = {
        ADMIN: [
            "Dashboard",
            "Employees",
            "Attendance",
            "Leave Management",
            "Leave Approvals",
            "Shift Roster",
            "Overtime Approvals",
            "Advance Salary",
            "Advance Salary Approvals",
            "Attendance & Leave Reports",

            "Internal Audits",
            "External Audits",

            "Fire Safety Inspections",
            "Emergency & First Aid Inspections",
            "Lifting & Material Handling Inspections",
            "Industrial Equipment Inspections",
            "Workplace Safety Inspections",
            "Fire Mock Drill",
            "Inspection Schedule & History",
            "Corrective Actions / NC Tracking",

            "Internal Training",
            "External Training",
            "Civil Defence Training",
            "Training Schedule",
            "Training Attendance",
            "Employee Training History",
            "Training Reports",

            "Incident Reporting",
            "Accident / Near Miss",
            "Investigation",
            "Corrective & Preventive Actions",

            "PPE Stock",
            "Issue PPE to Employee",
            "PPE Return",
            "Employee PPE Profile",
            "Employee PPE History",
            "Pending PPE Returns",
            "Damaged / Unusable PPE",
            "PPE Reports",

            "Item Registration",
            "Stock Receiving",
            "Stock Balance",
            "Stock Issuance",
            "Stock History",

            "Monthly HSE Meeting",
            "Meeting Schedule",
            "Meeting Attendance",
            "Minutes of Meeting",
            "Action Tracker",
            "Meeting Reports",

            "HOD Approvals",
            "Reports & KPIs"
        ],

        HSE_TEAM: [
            "Dashboard",
            "Employees",
            "Attendance",
            "Leave Management",
            "Shift Roster",
            "Overtime Management",
            "Advance Salary",

            "Internal Audits",
            "External Audits",

            "Fire Safety Inspections",
            "Emergency & First Aid Inspections",
            "Lifting & Material Handling Inspections",
            "Industrial Equipment Inspections",
            "Workplace Safety Inspections",
            "Fire Mock Drill",
            "Inspection Schedule & History",
            "Corrective Actions / NC Tracking",

            "Internal Training",
            "External Training",
            "Civil Defence Training",
            "Training Schedule",
            "Training Attendance",
            "Employee Training History",
            "Training Reports",

            "Incident Reporting",
            "Accident / Near Miss",
            "Investigation",
            "Corrective & Preventive Actions",

            "PPE Stock",
            "Issue PPE to Employee",
            "PPE Return",
            "Employee PPE Profile",
            "Employee PPE History",
            "Pending PPE Returns",
            "Damaged / Unusable PPE",
            "PPE Reports",

            "Item Registration",
            "Stock Receiving",
            "Stock Balance",
            "Stock Issuance",
            "Stock History",

            "Monthly HSE Meeting",
            "Meeting Schedule",
            "Meeting Attendance",
            "Minutes of Meeting",
            "Action Tracker",
            "Meeting Reports",

            "Reports & KPIs"
        ],

        HOD: [
            "Dashboard",
            "Employees",
            "Attendance",
            "Leave Management",
            "Leave Approvals",
            "Shift Roster",
            "Overtime Approvals",
            "Advance Salary",
            "Advance Salary Approvals",
            "Attendance & Leave Reports",

            "HOD Approvals",

            "Item Registration",
            "Stock Receiving",
            "Stock Balance",
            "Stock Issuance",
            "Stock History",

            "Reports & KPIs"
        ]
    };

    const pages = {
        Dashboard: (
            <Dashboard
                currentUser={currentUser}
                role={role}
                departmentId={
                    currentUser?.departmentId ||
                    currentUser?.department_id
                }
                departmentName={
                    currentUser?.departmentName ||
                    currentUser?.department_name
                }
            />
        ),

        Employees: (
            <Employees currentUser={currentUser} />
        ),

        Attendance: (
            <Attendance currentUser={currentUser} />
        ),

        "Leave Management": (
            <LeaveManagement currentUser={currentUser} />
        ),

        "Leave Approvals": (
            <LeaveApprovals currentUser={currentUser} />
        ),

        "Shift Roster": (
            <ShiftRoster currentUser={currentUser} />
        ),

        "Overtime Management": (
            <OvertimeManagement
                currentUser={currentUser}
                role={role}
            />
        ),

        "Overtime Approvals": (
            <OvertimeApprovals
                currentUser={currentUser}
                role={role}
            />
        ),

        "Fire Safety Inspections": (
            <FireSafety currentUser={currentUser} />
        ),

        "Fire Mock Drill": (
            <FireSafety currentUser={currentUser} />
        ),

        "Emergency & First Aid Inspections": (
            <Inspections currentUser={currentUser} />
        ),

        "Lifting & Material Handling Inspections": (
            <Inspections currentUser={currentUser} />
        ),

        "Industrial Equipment Inspections": (
            <Inspections currentUser={currentUser} />
        ),

        "Workplace Safety Inspections": (
            <Inspections currentUser={currentUser} />
        ),

        "Inspection Schedule & History": (
            <Inspections currentUser={currentUser} />
        ),

        "Corrective Actions / NC Tracking": (
            <NonConformities currentUser={currentUser} />
        ),

        "Internal Training": (
            <Training currentUser={currentUser} />
        ),

        "External Training": (
            <Training currentUser={currentUser} />
        ),

        "Civil Defence Training": (
            <Training currentUser={currentUser} />
        ),

        "Training Schedule": (
            <Training currentUser={currentUser} />
        ),

        "Training Attendance": (
            <Training currentUser={currentUser} />
        ),

        "Employee Training History": (
            <Training currentUser={currentUser} />
        ),

        "Training Reports": (
            <Training currentUser={currentUser} />
        ),

        "Incident Reporting": (
            <Incidents currentUser={currentUser} />
        ),

        "Accident / Near Miss": (
            <Incidents currentUser={currentUser} />
        ),

        Investigation: (
            <Incidents currentUser={currentUser} />
        ),

        "Corrective & Preventive Actions": (
            <NonConformities currentUser={currentUser} />
        ),

        "PPE Stock": (
            <PPE currentUser={currentUser} />
        ),

        "Issue PPE to Employee": (
            <PPE currentUser={currentUser} />
        ),

        "PPE Return": (
            <PPE currentUser={currentUser} />
        ),

        "Employee PPE Profile": (
            <PPE currentUser={currentUser} />
        ),

        "Employee PPE History": (
            <PPE currentUser={currentUser} />
        ),

        "Pending PPE Returns": (
            <PPE currentUser={currentUser} />
        ),

        "Damaged / Unusable PPE": (
            <PPE currentUser={currentUser} />
        ),

        "PPE Reports": (
            <PPE currentUser={currentUser} />
        ),

        "Item Registration": (
            <ItemRegistration currentUser={currentUser} />
        ),

        "Stock Receiving": (
            <Inventory currentUser={currentUser} />
        ),

        "Stock Balance": (
            <Inventory currentUser={currentUser} />
        ),

        "Stock Issuance": (
            <Inventory currentUser={currentUser} />
        ),

        "Stock History": (
            <Inventory currentUser={currentUser} />
        ),

        "HOD Approvals": (
            <HODApprovals currentUser={currentUser} />
        ),

        "Reports & KPIs": (
            <Reports currentUser={currentUser} />
        )
    };

    if (authLoading) {
        return (
            <div className="loading-screen">
                Loading...
            </div>
        );
    }

    if (!currentUser) {
        return <Login onLogin={handleLogin} />;
    }

    const allowedMenus = roleMenus[role] || ["Dashboard"];

    const visibleMenu = allowedMenus.includes(activeMenu)
        ? activeMenu
        : "Dashboard";

    const currentPage = pages[visibleMenu] || (
        <ModulePlaceholder title={visibleMenu} />
    );

    return (
        <div className="app-layout">
            <Sidebar
                activeMenu={visibleMenu}
                setActiveMenu={setActiveMenu}
                currentUser={currentUser}
                role={role}
            />

            <div className="main-content">
                <Navbar
                    currentUser={currentUser}
                    onLogout={handleLogout}
                />

                <main className="page-content">
                    {currentPage}
                </main>
            </div>
        </div>
    );
}

export default App;
