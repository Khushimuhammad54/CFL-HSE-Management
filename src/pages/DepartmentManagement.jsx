
import { useEffect, useState } from "react";

const API = "http://localhost:5001/api";

function DepartmentManagement() {
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editingId, setEditingId] = useState(null);
    const [departmentName, setDepartmentName] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const getDepartments = async () => {
        try {
            setLoading(true);

            const token = localStorage.getItem("token");

            const response = await fetch(`${API}/departments`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to load departments.");
            }

            setDepartments(data.departments || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        getDepartments();
    }, []);

    const startEditing = (department) => {
        setEditingId(department.id);
        setDepartmentName(department.name);
        setMessage("");
        setError("");
    };

    const cancelEditing = () => {
        setEditingId(null);
        setDepartmentName("");
    };

    const saveDepartment = async (id) => {
        try {
            setMessage("");
            setError("");

            if (!departmentName.trim()) {
                setError("Department name is required.");
                return;
            }

            const token = localStorage.getItem("token");

            const response = await fetch(`${API}/departments/${id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    name: departmentName.trim()
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to update department.");
            }

            setMessage("Department renamed successfully.");
            setEditingId(null);
            setDepartmentName("");

            await getDepartments();
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="department-management">
            <div className="department-header">
                <div>
                    <h2>Department Management</h2>
                    <p>View and manage factory departments.</p>
                </div>

                <div className="department-total">
                    Total Departments: {departments.length}
                </div>
            </div>

            {message && <div className="department-success">{message}</div>}
            {error && <div className="department-error">{error}</div>}

            {loading ? (
                <p>Loading departments...</p>
            ) : (
                <div className="department-table-wrapper">
                    <table className="department-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Department Name</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {departments.map((department) => (
                                <tr key={department.id}>
                                    <td>{department.id}</td>

                                    <td>
                                        {editingId === department.id ? (
                                            <input
                                                type="text"
                                                value={departmentName}
                                                onChange={(e) =>
                                                    setDepartmentName(e.target.value)
                                                }
                                                maxLength={100}
                                            />
                                        ) : (
                                            department.name
                                        )}
                                    </td>

                                    <td>
                                        {department.is_active ? "Active" : "Inactive"}
                                    </td>

                                    <td>
                                        {editingId === department.id ? (
                                            <>
                                                <button
                                                    onClick={() => saveDepartment(department.id)}
                                                >
                                                    Save
                                                </button>

                                                <button onClick={cancelEditing}>
                                                    Cancel
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                onClick={() => startEditing(department)}
                                            >
                                                Rename
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}

                            {departments.length === 0 && (
                                <tr>
                                    <td colSpan="4">No departments found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

export default DepartmentManagement;
