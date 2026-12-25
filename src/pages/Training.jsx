import { useEffect, useMemo, useState } from "react";
import api from "../services/api";

const emptyForm = {
    employeeName: "",
    department: "",
    trainingTitle: "",
    trainer: "",
    trainingDate: "",
    duration: "",
    status: "Scheduled"
};

function Training() {
    const [records, setRecords] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const currentUser = (() => {
        try {
            return JSON.parse(localStorage.getItem("user") || "{}");
        } catch {
            return {};
        }
    })();
    const canManage = currentUser.role === "HSE_TEAM";

    async function loadRecords() {
        setLoading(true);
        setError("");
        try {
            const response = await api.get("/training");
            setRecords(response.records || []);
        } catch (err) {
            setError(err.message || "Unable to load training records.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadRecords();
    }, []);

    const filteredRecords = useMemo(() => {
        const term = search.toLowerCase();
        return records.filter((record) =>
            [record.employeeName, record.department, record.trainingTitle, record.trainer, record.status]
                .some((value) => String(value ?? "").toLowerCase().includes(term))
        );
    }, [records, search]);

    const completed = records.filter((record) => record.status === "Completed").length;
    const scheduled = records.filter((record) => record.status === "Scheduled").length;
    const absent = records.filter((record) => record.status === "Absent").length;

    function updateField(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    }

    function resetForm() {
        setForm(emptyForm);
        setEditingId(null);
        setShowForm(false);
    }

    function editRecord(record) {
        setForm({
            employeeName: record.employeeName || "",
            department: record.department || "",
            trainingTitle: record.trainingTitle || "",
            trainer: record.trainer || "",
            trainingDate: String(record.trainingDate || "").slice(0, 10),
            duration: record.duration || "",
            status: record.status || "Scheduled"
        });
        setEditingId(record.id);
        setShowForm(true);
    }

    async function submitForm(event) {
        event.preventDefault();
        setSaving(true);
        setError("");
        try {
            if (editingId) await api.put(`/training/${editingId}`, form);
            else await api.post("/training", form);
            resetForm();
            await loadRecords();
        } catch (err) {
            setError(err.message || "Unable to save training record.");
        } finally {
            setSaving(false);
        }
    }

    async function deleteRecord(id) {
        if (!window.confirm("Delete this training record?")) return;
        setError("");
        try {
            await api.delete(`/training/${id}`);
            await loadRecords();
        } catch (err) {
            setError(err.message || "Unable to delete training record.");
        }
    }

    return (
        <section className="dashboard">
            <div className="page-header">
                <div>
                    <h1>Training Management</h1>
                    <p>Employee training and attendance records</p>
                </div>
                {canManage && <button className="btn-primary" onClick={() => { resetForm(); setShowForm(true); }}>Add Training Record</button>}
            </div>

            <div className="stats-grid">
                <div className="stat-card"><div className="stat-card-info"><p>Total Records</p><h2>{records.length}</h2></div></div>
                <div className="stat-card"><div className="stat-card-info"><p>Completed</p><h2>{completed}</h2></div></div>
                <div className="stat-card"><div className="stat-card-info"><p>Scheduled</p><h2>{scheduled}</h2></div></div>
                <div className="stat-card"><div className="stat-card-info"><p>Absent</p><h2>{absent}</h2></div></div>
            </div>

            {error && <p role="alert" style={{ color: "#b42318" }}>{error}</p>}

            {showForm && canManage && (
                <form className="employee-table" onSubmit={submitForm}>
                    <h2>{editingId ? "Update Training Record" : "New Training Record"}</h2>
                    <div className="form-grid">
                        <div className="form-group"><label htmlFor="employeeName">Employee Name *</label><input id="employeeName" name="employeeName" value={form.employeeName} onChange={updateField} required maxLength="150" /></div>
                        <div className="form-group"><label htmlFor="department">Department *</label><input id="department" name="department" value={form.department} onChange={updateField} required maxLength="150" /></div>
                        <div className="form-group"><label htmlFor="trainingTitle">Training Title *</label><input id="trainingTitle" name="trainingTitle" value={form.trainingTitle} onChange={updateField} required maxLength="200" /></div>
                        <div className="form-group"><label htmlFor="trainer">Trainer Name *</label><input id="trainer" name="trainer" value={form.trainer} onChange={updateField} required maxLength="150" /></div>
                        <div className="form-group"><label htmlFor="trainingDate">Training Date *</label><input id="trainingDate" name="trainingDate" type="date" value={form.trainingDate} onChange={updateField} required /></div>
                        <div className="form-group"><label htmlFor="duration">Duration</label><input id="duration" name="duration" value={form.duration} onChange={updateField} placeholder="e.g. 1 hour" maxLength="80" /></div>
                        <div className="form-group"><label htmlFor="status">Status *</label><select id="status" name="status" value={form.status} onChange={updateField} required><option>Scheduled</option><option>Completed</option><option>Absent</option></select></div>
                    </div>
                    <div style={{ display: "flex", gap: "10px", marginTop: "16px" }}>
                        <button className="btn-primary" type="submit" disabled={saving}>{saving ? "Saving..." : "Save Record"}</button>
                        <button type="button" onClick={resetForm}>Cancel</button>
                    </div>
                </form>
            )}

            <div className="employee-table">
                <div className="page-header">
                    <h2>Training History</h2>
                    <input aria-label="Search training records" placeholder="Search records..." value={search} onChange={(event) => setSearch(event.target.value)} />
                </div>
                {loading ? <p>Loading training records...</p> : (
                    <div className="table-responsive">
                        <table>
                            <thead><tr><th>Employee</th><th>Department</th><th>Training</th><th>Trainer</th><th>Date</th><th>Duration</th><th>Status</th>{canManage && <th>Actions</th>}</tr></thead>
                            <tbody>
                                {filteredRecords.length === 0 ? <tr><td colSpan={canManage ? 8 : 7}>No training records found.</td></tr> : filteredRecords.map((record) => (
                                    <tr key={record.id}>
                                        <td>{record.employeeName}</td><td>{record.department}</td><td>{record.trainingTitle}</td><td>{record.trainer}</td><td>{String(record.trainingDate || "").slice(0, 10)}</td><td>{record.duration || "—"}</td><td>{record.status}</td>
                                        {canManage && <td><button type="button" onClick={() => editRecord(record)}>Edit</button><button type="button" onClick={() => deleteRecord(record.id)}>Delete</button></td>}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </section>
    );
}

export default Training;
