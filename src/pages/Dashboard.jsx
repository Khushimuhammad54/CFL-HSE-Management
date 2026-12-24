
import { useEffect, useState } from "react";
import useLocalRecords from "../hooks/useLocalRecords";
import "./Dashboard.css";

const API = "http://localhost:5001/api";

const departments = {
    1: "HSE",
    2: "Dyeing",
    3: "Dyeing Finishing",
    4: "ETP",
    5: "Chemical Store",
    6: "FFS",
    7: "FID",
    8: "Boiler",
    9: "Mechanical / Electrical",
    10: "Garment Wet Processing",
    11: "Circular / Flat Knitting",
    12: "Finishing",
    13: "Sewing",
    14: "Press",
    15: "Printing",
    16: "Induction Store"
};

function StatCard({ title, value, icon }) {
    return (
        <div className="stat-card">
            <div className="stat-icon">{icon}</div>
            <div className="stat-info">
                <h3>{title}</h3>
                <h2>{value}</h2>
            </div>
        </div>
    );
}

function Dashboard({ currentUser }) {
    const [employees] = useLocalRecords("cflEmployees");
    const [inspections] = useLocalRecords("cflInspections");
    const [ncs] = useLocalRecords("cflNCs");
    const [trainings] = useLocalRecords("cflTrainings");
    const [incidents] = useLocalRecords("cflIncidents");
    const [attendance] = useLocalRecords("cflAttendance");

    const [stockItems, setStockItems] = useState([]);
    const [pendingApprovals, setPendingApprovals] = useState(0);
    const [approvedIssuance, setApprovedIssuance] = useState(0);
    const [loading, setLoading] = useState(true);
    const [apiError, setApiError] = useState("");

    const role = (
        currentUser?.role ||
        currentUser?.role_name ||
        ""
    ).toUpperCase().trim();

    const departmentId = Number(
        currentUser?.departmentId ??
        currentUser?.department_id
    );

    const departmentName = departments[departmentId];

    function filterByDepartment(records = []) {
        if (role === "ADMIN" || role === "HSE_TEAM") {
            return records;
        }

        if (role === "HOD") {
            if (!departmentName) return [];

            return records.filter(record =>
                String(record.department ?? "")
                    .trim()
                    .toLowerCase() === departmentName.toLowerCase()
            );
        }

        return [];
    }

    // Load inventory and approval data
    useEffect(() => {
        let active = true;

        async function loadDashboardData() {
            const token = localStorage.getItem("token");

            const headers = {
                Authorization: `Bearer ${token}`
            };

            try {
                setLoading(true);
                setApiError("");

                const balanceResponse = await fetch(
                    `${API}/stock-balance`,
                    { headers }
                );

                if (!balanceResponse.ok) {
                    throw new Error("Unable to load stock balance.");
                }

                const balanceData = await balanceResponse.json();

                if (active) {
                    setStockItems(balanceData.items || []);
                }

                if (role === "HOD") {
                    const response = await fetch(
                        `${API}/stock-issuance/pending`,
                        { headers }
                    );

                    if (!response.ok) {
                        throw new Error("Unable to load HOD approvals.");
                    }

                    const data = await response.json();

                    if (active) {
                        setPendingApprovals(
                            data.totalRequests ??
                            data.requests?.length ??
                            0
                        );
                    }
                }

                if (role === "HSE_TEAM") {
                    const response = await fetch(
                        `${API}/stock-issuance/approved`,
                        { headers }
                    );

                    if (!response.ok) {
                        throw new Error("Unable to load approved requests.");
                    }

                    const data = await response.json();

                    if (active) {
                        setApprovedIssuance(
                            data.totalRequests ??
                            data.requests?.length ??
                            0
                        );
                    }
                }

            } catch (error) {
                console.error("Dashboard API error:", error);

                if (active) {
                    setApiError(error.message);
                }

            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        loadDashboardData();

        return () => {
            active = false;
        };

    }, [role]);

    // Unique employees
    const allUniqueEmployees = Array.from(
        new Map(
            employees
                .filter(employee =>
                    String(employee.employeeCode ?? "").trim() !== ""
                )
                .map(employee => [
                    String(employee.employeeCode).trim(),
                    employee
                ])
        ).values()
    );

    const uniqueEmployees = filterByDepartment(
        allUniqueEmployees
    );

    const employeeDepartments = new Map(
        allUniqueEmployees.map(employee => [
            String(employee.employeeCode).trim(),
            String(employee.department ?? "")
                .trim()
                .toLowerCase()
        ])
    );

    // Today's date
    const now = new Date();

    const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0")
    ].join("-");

    // Attendance
    const visibleAttendance = role === "HOD"
        ? attendance.filter(record => {
            const code = String(record.employeeCode ?? "").trim();

            return employeeDepartments.get(code) ===
                departmentName?.toLowerCase();
        })
        : filterByDepartment(attendance);

    const attendanceByEmployee = new Map();

    visibleAttendance.forEach(record => {
        const code = String(record.employeeCode ?? "").trim();

        if (
            record.date === today &&
            code &&
            ["Present", "Absent"].includes(record.status)
        ) {
            attendanceByEmployee.set(code, record);
        }
    });

    const todayAttendance = uniqueEmployees.map(employee =>
        attendanceByEmployee.get(
            String(employee.employeeCode).trim()
        ) || null
    );

    const presentCount = todayAttendance.filter(
        record => record?.status === "Present"
    ).length;

    const absentCount = todayAttendance.filter(
        record => record?.status === "Absent"
    ).length;

    const markedCount = presentCount + absentCount;

    const attendancePercentage = uniqueEmployees.length
        ? Math.round(
            (presentCount / uniqueEmployees.length) * 100
        )
        : 0;

    // Other modules
    const visibleInspections = filterByDepartment(inspections);
    const visibleNCs = filterByDepartment(ncs);
    const visibleTrainings = filterByDepartment(trainings);
    const visibleIncidents = filterByDepartment(incidents);

    const openNCs = visibleNCs.filter(
        item => item.status !== "Closed"
    ).length;

    const trainingDone = visibleTrainings.filter(
        item => item.status === "Completed"
    ).length;

    // Inventory statistics
    const totalItems = stockItems.length;

    const totalAvailableStock = stockItems.reduce(
        (total, item) =>
            total + Number(item.available_quantity || 0),
        0
    );

    const lowStockItems = stockItems.filter(item =>
        String(item.status || "").toLowerCase().includes("low")
    ).length;

    // Dashboard cards
    const stats = [
        {
            title: "Total Employees",
            value: uniqueEmployees.length,
            icon: "👥"
        },
        {
            title: "Present Today",
            value: presentCount,
            icon: "✅"
        },
        {
            title: "Absent Today",
            value: absentCount,
            icon: "❌"
        },
        {
            title: "Attendance %",
            value: `${attendancePercentage}%`,
            icon: "📊"
        },
        {
            title: "Total Inspections",
            value: visibleInspections.length,
            icon: "📋"
        },
        {
            title: "Open NCs",
            value: openNCs,
            icon: "⚠️"
        },
        {
            title: "Training Completed",
            value: trainingDone,
            icon: "🎓"
        },
        {
            title: "Total Incidents",
            value: visibleIncidents.length,
            icon: "🚨"
        },
        {
            title: "Inventory Items",
            value: loading ? "..." : totalItems,
            icon: "📦"
        },
        {
            title: "Available Stock",
            value: loading
                ? "..."
                : totalAvailableStock.toLocaleString(),
            icon: "🏬"
        },
        {
            title: "Low Stock Items",
            value: loading ? "..." : lowStockItems,
            icon: "⚠️"
        }
    ];

    if (role === "HOD") {
        stats.push({
            title: "Pending Issuance Approvals",
            value: loading ? "..." : pendingApprovals,
            icon: "📝"
        });
    }

    if (role === "HSE_TEAM") {
        stats.push({
            title: "Approved Issuance Requests",
            value: loading ? "..." : approvedIssuance,
            icon: "✅"
        });
    }

    const dashboardTitle = role === "ADMIN"
        ? "Admin Dashboard"
        : role === "HOD"
            ? "Department Dashboard"
            : "HSE Team Dashboard";

    return (
        <section className="dashboard">

            <h1>{dashboardTitle}</h1>

            {role === "HOD" && (
                <p>
                    Department: {departmentName || "Department not assigned"}
                </p>
            )}

            <div className="stats-container">
                {stats.map(item => (
                    <StatCard
                        key={item.title}
                        {...item}
                    />
                ))}
            </div>

            {role !== "HSE_TEAM" && (
                <p className="demo-note">
                    Today's attendance: {markedCount} of{" "}
                    {uniqueEmployees.length} employees marked.
                </p>
            )}

            {apiError && (
                <p className="error-message">
                    {apiError}
                </p>
            )}

        </section>
    );
}

export default Dashboard;
