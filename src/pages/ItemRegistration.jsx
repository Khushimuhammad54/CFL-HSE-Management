
import { useEffect, useState } from "react";

const API = "http://localhost:5001/api";

function ItemRegistration() {
    const [activeTab, setActiveTab] = useState("register");
    const [form, setForm] = useState({
        itemName: "",
        category: "PPE",
        unit: "Pair",
        description: ""
    });

    const [requests, setRequests] = useState([]);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const token = localStorage.getItem("token");

    const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
    };

    async function loadRequests() {
        try {
            const response = await fetch(
                `${API}/item-registrations/my-requests`,
                { headers }
            );

            const data = await response.json();

            if (response.ok) {
                setRequests(data.requests || []);
            } else {
                setMessage(data.message || "Unable to load requests.");
            }
        } catch {
            setMessage("Backend connection failed.");
        }
    }

    useEffect(() => {
        if (activeTab === "my-requests") {
            loadRequests();
        }
    }, [activeTab]);

    async function submitRequest(e) {
        e.preventDefault();
        setLoading(true);
        setMessage("");

        try {
            const response = await fetch(
                `${API}/item-registrations`,
                {
                    method: "POST",
                    headers,
                    body: JSON.stringify(form)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message);
            }

            setMessage("Item registration submitted successfully.");

            setForm({
                itemName: "",
                category: "PPE",
                unit: "Pair",
                description: ""
            });

        } catch (error) {
            setMessage(error.message || "Registration failed.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="dashboard inventory-page">
            <h1>HSE Item Registration</h1>
            <p>Register new HSE inventory items for HOD approval.</p>

            <div className="inventory-tabs">
                <button
                    className={activeTab === "register" ? "active" : ""}
                    onClick={() => setActiveTab("register")}
                >
                    Add New Item
                </button>

                <button
                    className={activeTab === "my-requests" ? "active" : ""}
                    onClick={() => setActiveTab("my-requests")}
                >
                    My Requests
                </button>
            </div>

            {message && <p className="inventory-message">{message}</p>}

            {activeTab === "register" && (
                <form
                    className="employee-form"
                    onSubmit={submitRequest}
                >
                    <div className="form-grid">
                        <div>
                            <label>Item Name *</label>
                            <input
                                required
                                value={form.itemName}
                                onChange={e =>
                                    setForm({
                                        ...form,
                                        itemName: e.target.value
                                    })
                                }
                                placeholder="Example: Safety Shoes"
                            />
                        </div>

                        <div>
                            <label>Category *</label>
                            <select
                                value={form.category}
                                onChange={e =>
                                    setForm({
                                        ...form,
                                        category: e.target.value
                                    })
                                }
                            >
                                <option value="PPE">PPE</option>
                                <option value="Fire Safety">Fire Safety</option>
                                <option value="First Aid">First Aid</option>
                                <option value="Safety Equipment">Safety Equipment</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>

                        <div>
                            <label>Unit *</label>
                            <select
                                value={form.unit}
                                onChange={e =>
                                    setForm({
                                        ...form,
                                        unit: e.target.value
                                    })
                                }
                            >
                                <option value="Pair">Pair</option>
                                <option value="Piece">Piece</option>
                                <option value="Set">Set</option>
                                <option value="Box">Box</option>
                                <option value="Bottle">Bottle</option>
                                <option value="Kg">Kg</option>
                                <option value="Liter">Liter</option>
                            </select>
                        </div>

                        <div>
                            <label>Description</label>
                            <textarea
                                value={form.description}
                                onChange={e =>
                                    setForm({
                                        ...form,
                                        description: e.target.value
                                    })
                                }
                                placeholder="Item description"
                            />
                        </div>
                    </div>

                    <button type="submit" disabled={loading}>
                        {loading ? "Submitting..." : "Submit for HOD Approval"}
                    </button>
                </form>
            )}

            {activeTab === "my-requests" && (
                <div className="employee-table">
                    <table>
                        <thead>
                            <tr>
                                <th>Item Name</th>
                                <th>Category</th>
                                <th>Unit</th>
                                <th>Department</th>
                                <th>Status</th>
                                <th>Submitted</th>
                            </tr>
                        </thead>

                        <tbody>
                            {requests.map(request => (
                                <tr key={request.id}>
                                    <td>{request.item_name}</td>
                                    <td>{request.category}</td>
                                    <td>{request.unit}</td>
                                    <td>{request.department_name}</td>
                                    <td>{request.status}</td>
                                    <td>
                                        {request.created_at
                                            ? new Date(request.created_at).toLocaleDateString()
                                            : "-"}
                                    </td>
                                </tr>
                            ))}

                            {requests.length === 0 && (
                                <tr>
                                    <td colSpan="6">No requests found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

export default ItemRegistration;
