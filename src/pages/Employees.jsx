
import { useEffect, useState } from "react";
import api from "../services/api";

function Employees({ currentUser }) {
    const role = currentUser?.role?.toUpperCase();

    const isAdmin = role === "ADMIN";
    const canManageEmployees = ["ADMIN", "HOD"].includes(role);
    const canChangeStatus = canManageEmployees;

    const [employees, setEmployees] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [search, setSearch] = useState("");
    const [editingId, setEditingId] = useState(null);

    const initialForm = {
        employee_code: "",
        full_name: "",
        cnic: "",
        mobile: "",
        designation: "",
        department_id: currentUser?.departmentId || 1,
        shift: "General",
        joining_date: "",
        employment_status: "ACTIVE"
    };

    const [form, setForm] = useState(initialForm);

    async function loadEmployees() {
        try {
            setLoading(true);
            setError("");
            const data = await api.get("/employees");
            setEmployees(data.employees || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    async function loadDepartments() {
        if (!isAdmin) {
            setDepartments([{
                id: currentUser?.departmentId || 1,
                name: "HSE",
                is_active: true
            }]);
            return;
        }

        try {
            const data = await api.get("/departments");
            setDepartments(
                (data.departments || []).filter(d => d.is_active)
            );
        } catch (err) {
            setError("Departments load nahi ho sakay: " + err.message);
        }
    }

    useEffect(() => {
        loadEmployees();
        loadDepartments();
    }, []);

    function handleChange(e) {
        const { name, value } = e.target;
        setForm(previous => ({ ...previous, [name]: value }));
    }

    function resetForm() {
        setForm({
            ...initialForm,
            department_id: currentUser?.departmentId || 1
        });
        setEditingId(null);
    }

    async function handleSubmit(e) {
        e.preventDefault();

        if (editingId && !canManageEmployees) {
            setError("You do not have permission to edit employees.");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const payload = {
                ...form,
                department_id: Number(form.department_id),
                cnic: form.cnic.trim() || null,
                mobile: form.mobile.trim() || null,
                joining_date: form.joining_date || null
            };

            if (editingId) {
                await api.put(`/employees/${editingId}`, payload);
                setSuccess("Employee updated successfully.");
            } else {
                await api.post("/employees", payload);
                setSuccess("Employee added successfully.");
            }

            resetForm();
            await loadEmployees();
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    function handleEdit(employee) {
        if (!canManageEmployees) {
            setError("You do not have permission to edit employees.");
            return;
        }

        setEditingId(employee.id);
        setForm({
            employee_code: employee.employee_code || "",
            full_name: employee.full_name || "",
            cnic: employee.cnic || "",
            mobile: employee.mobile || "",
            designation: employee.designation || "",
            department_id: employee.department_id || 1,
            shift: employee.shift || "General",
            joining_date: employee.joining_date
                ? String(employee.joining_date).slice(0, 10)
                : "",
            employment_status: employee.employment_status || "ACTIVE"
        });

        setError("");
        setSuccess("");
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    async function handleDelete(employee) {
        if (!canManageEmployees) {
            setError("You do not have permission to delete employees.");
            return;
        }

        if (!window.confirm(`Are you sure you want to delete ${employee.full_name}?`)) {
            return;
        }

        try {
            setError("");
            setSuccess("");
            await api.delete(`/employees/${employee.id}`);
            setSuccess("Employee deleted successfully.");

            if (editingId === employee.id) resetForm();
            await loadEmployees();
        } catch (err) {
            setError(err.message);
        }
    }

    async function handleStatusChange(employee) {
        if (!canChangeStatus) return;

        const newStatus = employee.employment_status === "ACTIVE"
            ? "INACTIVE"
            : "ACTIVE";

        if (!window.confirm(`Change ${employee.full_name} status to ${newStatus}?`)) {
            return;
        }

        try {
            setError("");
            setSuccess("");

            await api.patch(`/employees/${employee.id}/status`, {
                employment_status: newStatus
            });

            setSuccess("Employee status updated.");
            await loadEmployees();
        } catch (err) {
            setError(err.message);
        }
    }

    const filteredEmployees = employees.filter(employee => {
        const keyword = search.toLowerCase();

        return (
            employee.employee_code?.toLowerCase().includes(keyword) ||
            employee.full_name?.toLowerCase().includes(keyword) ||
            employee.designation?.toLowerCase().includes(keyword) ||
            employee.department_name?.toLowerCase().includes(keyword)
        );
    });

    const styles = {
        page: {
            padding: "16px",
            color: "#1f2937",
            maxWidth: "1250px",
            width: "100%",
            margin: "0 auto",
            boxSizing: "border-box"
        },
        header: {
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px",
            marginBottom: "14px"
        },
        card: {
            background: "#fff",
            padding: "15px",
            borderRadius: "9px",
            border: "1px solid #e5e7eb",
            marginBottom: "14px"
        },
        input: {
            width: "100%",
            padding: "8px 10px",
            border: "1px solid #d1d5db",
            borderRadius: "6px",
            boxSizing: "border-box",
            fontSize: "12px",
            minHeight: "35px",
            outlineColor: "#2563eb"
        },
        label: {
            display: "block",
            marginBottom: "4px",
            fontWeight: "600",
            fontSize: "11px",
            color: "#4b5563"
        },
        grid: {
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(155px, 1fr))",
            gap: "10px"
        },
        button: {
            padding: "8px 12px",
            border: "none",
            borderRadius: "5px",
            cursor: "pointer",
            fontWeight: "600",
            fontSize: "11px",
            whiteSpace: "nowrap"
        },
        table: {
            width: "100%",
            borderCollapse: "collapse",
            minWidth: "850px"
        },
        cell: {
            padding: "9px 10px",
            borderBottom: "1px solid #e5e7eb",
            textAlign: "left",
            fontSize: "11px",
            whiteSpace: "nowrap"
        },
        heading: {
            fontSize: "14px",
            fontWeight: "700",
            margin: "0 0 12px"
        },
        message: {
            padding: "9px 12px",
            borderRadius: "6px",
            marginBottom: "10px",
            fontSize: "12px"
        }
    };

    return (
        <div style={styles.page}>
            <div style={styles.header}>
                <div>
                    <h2 style={{ margin: 0, fontSize: "19px" }}>
                        Employee Management
                    </h2>
                    <p style={{
                        margin: "4px 0 0",
                        fontSize: "11px",
                        color: "#6b7280"
                    }}>
                        Combined Fabrics Limited — Employee Records
                    </p>
                </div>

                <span style={{
                    fontSize: "11px",
                    background: "#eff6ff",
                    color: "#1d4ed8",
                    padding: "6px 10px",
                    borderRadius: "20px",
                    fontWeight: "600"
                }}>
                    Total Employees: {employees.length}
                </span>
            </div>

            {error && (
                <div style={{
                    ...styles.message,
                    background: "#fee2e2",
                    color: "#991b1b"
                }}>
                    {error}
                </div>
            )}

            {success && (
                <div style={{
                    ...styles.message,
                    background: "#dcfce7",
                    color: "#166534"
                }}>
                    {success}
                </div>
            )}

            <div style={styles.card}>
                <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "12px"
                }}>
                    <h3 style={styles.heading}>
                        {editingId ? "Edit Employee" : "Add New Employee"}
                    </h3>

                    {editingId && (
                        <button
                            type="button"
                            onClick={resetForm}
                            style={{
                                ...styles.button,
                                background: "#f3f4f6"
                            }}
                        >
                            Cancel
                        </button>
                    )}
                </div>

                <form onSubmit={handleSubmit}>
                    <div style={styles.grid}>
                        {[
                            { label: "Employee Code *", name: "employee_code", required: true },
                            { label: "Employee Name *", name: "full_name", required: true },
                            { label: "CNIC", name: "cnic", placeholder: "XXXXX-XXXXXXX-X" },
                            { label: "Mobile", name: "mobile" },
                            { label: "Designation *", name: "designation", required: true }
                        ].map(field => (
                            <div key={field.name}>
                                <label style={styles.label}>{field.label}</label>
                                <input
                                    style={styles.input}
                                    name={field.name}
                                    value={form[field.name]}
                                    onChange={handleChange}
                                    required={field.required}
                                    placeholder={field.placeholder || ""}
                                />
                            </div>
                        ))}

                        <div>
                            <label style={styles.label}>Department *</label>
                            <select
                                style={styles.input}
                                name="department_id"
                                value={form.department_id}
                                onChange={handleChange}
                                required
                            >
                                {departments.map(department => (
                                    <option key={department.id} value={department.id}>
                                        {department.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label style={styles.label}>Shift *</label>
                            <select
                                style={styles.input}
                                name="shift"
                                value={form.shift}
                                onChange={handleChange}
                                required
                            >
                                <option>1st Shift</option>
                                <option>2nd Shift</option>
                                <option>Night Shift</option>
                                <option>General</option>
                            </select>
                        </div>

                        <div>
                            <label style={styles.label}>Joining Date</label>
                            <input
                                style={styles.input}
                                type="date"
                                name="joining_date"
                                value={form.joining_date}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <div style={{ display: "flex", gap: "8px", marginTop: "13px" }}>
                        <button
                            type="submit"
                            disabled={saving}
                            style={{
                                ...styles.button,
                                background: "#2563eb",
                                color: "#fff",
                                opacity: saving ? 0.7 : 1
                            }}
                        >
                            {saving
                                ? "Saving..."
                                : editingId
                                    ? "Update Employee"
                                    : "Save Employee"}
                        </button>
                    </div>
                </form>
            </div>

            <div style={styles.card}>
                <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "10px",
                    marginBottom: "12px"
                }}>
                    <h3 style={{ ...styles.heading, margin: 0 }}>
                        Employee Records ({filteredEmployees.length})
                    </h3>

                    <div style={{ display: "flex", gap: "7px", flexWrap: "wrap" }}>
                        <input
                            style={{ ...styles.input, width: "260px" }}
                            placeholder="Search code, name, designation..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />

                        <button
                            type="button"
                            onClick={loadEmployees}
                            style={{
                                ...styles.button,
                                background: "#e5e7eb"
                            }}
                        >
                            Refresh
                        </button>
                    </div>
                </div>

                {loading ? (
                    <p style={{ fontSize: "12px" }}>Loading employees...</p>
                ) : (
                    <div style={{ overflowX: "auto" }}>
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    {[
                                        "Code",
                                        "Employee Name",
                                        "Designation",
                                        "Department",
                                        "Shift",
                                        "Joining Date",
                                        "Status",
                                        "Actions"
                                    ].map(heading => (
                                        <th
                                            key={heading}
                                            style={{
                                                ...styles.cell,
                                                background: "#f3f4f6",
                                                fontWeight: "700",
                                                color: "#374151"
                                            }}
                                        >
                                            {heading}
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>
                                {filteredEmployees.map(employee => (
                                    <tr key={employee.id}>
                                        <td style={styles.cell}>{employee.employee_code}</td>
                                        <td style={styles.cell}>
                                            <strong>{employee.full_name}</strong>
                                        </td>
                                        <td style={styles.cell}>{employee.designation}</td>
                                        <td style={styles.cell}>{employee.department_name || "-"}</td>
                                        <td style={styles.cell}>{employee.shift}</td>
                                        <td style={styles.cell}>
                                            {employee.joining_date
                                                ? String(employee.joining_date).slice(0, 10)
                                                : "-"}
                                        </td>
                                        <td style={styles.cell}>
                                            <span style={{
                                                padding: "4px 7px",
                                                borderRadius: "12px",
                                                fontSize: "10px",
                                                fontWeight: "700",
                                                background:
                                                    employee.employment_status === "ACTIVE"
                                                        ? "#dcfce7"
                                                        : "#fee2e2",
                                                color:
                                                    employee.employment_status === "ACTIVE"
                                                        ? "#166534"
                                                        : "#991b1b"
                                            }}>
                                                {employee.employment_status}
                                            </span>
                                        </td>
                                        <td style={styles.cell}>
                                            <div style={{ display: "flex", gap: "5px" }}>
                                                {canManageEmployees && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleEdit(employee)}
                                                            style={{
                                                                ...styles.button,
                                                                background: "#dbeafe",
                                                                color: "#1d4ed8"
                                                            }}
                                                        >
                                                            Edit
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(employee)}
                                                            style={{
                                                                ...styles.button,
                                                                background: "#fee2e2",
                                                                color: "#991b1b"
                                                            }}
                                                        >
                                                            Delete
                                                        </button>
                                                    </>
                                                )}

                                                {canChangeStatus && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleStatusChange(employee)}
                                                        style={{
                                                            ...styles.button,
                                                            background:
                                                                employee.employment_status === "ACTIVE"
                                                                    ? "#fef3c7"
                                                                    : "#dcfce7"
                                                        }}
                                                    >
                                                        {employee.employment_status === "ACTIVE"
                                                            ? "Deactivate"
                                                            : "Activate"}
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}

                                {filteredEmployees.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan="8"
                                            style={{
                                                ...styles.cell,
                                                textAlign: "center",
                                                padding: "22px"
                                            }}
                                        >
                                            No employee records found.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Employees;
