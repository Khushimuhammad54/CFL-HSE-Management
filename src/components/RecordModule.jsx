
import { useMemo, useState } from "react";
import useLocalRecords from "../hooks/useLocalRecords";

import { parseIncidentFile } from "../utils/incidentFileParser";
import { parseNCFile } from "../utils/ncFileParser";
import { parseInspectionFile } from "../utils/inspectionFileParser";
import { parseEmployeeFile } from "../utils/employeeFileParser";
import { parseTrainingFile } from "../utils/trainingFileParser";

function RecordModule({
    title,
    subtitle,
    storageKey,
    fields = [],
    columns = [],
    categoryStats = []
}) {
    const [records, setRecords] = useLocalRecords(storageKey);

    const [formData, setFormData] = useState({});
    const [editingId, setEditingId] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");

    const [importPreview, setImportPreview] = useState([]);
    const [importError, setImportError] = useState("");
    const [uploading, setUploading] = useState(false);

    const isNCModule = storageKey === "cflNCs";
    const isInspectionModule = storageKey === "cflInspections";
    const isEmployeeModule = storageKey === "cflEmployees";
    const isTrainingModule = storageKey === "cflTrainings";

    const isImportModule = [
        "cflIncidents",
        "cflNCs",
        "cflInspections",
        "cflEmployees",
        "cflTrainings"
    ].includes(storageKey);

    const moduleName = isEmployeeModule
        ? "Employee"
        : isTrainingModule
            ? "Training"
            : isInspectionModule
                ? "Inspection"
                : isNCModule
                    ? "Non-Conformity"
                    : "Incident";

    // Search records
    const filteredRecords = useMemo(() => {
        return records.filter((record) =>
            Object.values(record).some((value) =>
                String(value ?? "")
                    .toLowerCase()
                    .includes(searchTerm.toLowerCase())
            )
        );
    }, [records, searchTerm]);

    // Form field changes
    function handleChange(name, value) {
        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    }

    // Reset form
    function resetForm() {
        setFormData({});
        setEditingId(null);
        setShowForm(false);
    }

    // Edit record
    function handleEdit(record) {
        setFormData({ ...record });
        setEditingId(record.id);
        setShowForm(true);
    }

    // Save or update record
    function handleSubmit(event) {
        event.preventDefault();

        const newRecord = {
            ...formData,
            id: editingId ?? crypto.randomUUID()
        };

        if (editingId) {
            setRecords((previous) =>
                previous.map((record) =>
                    record.id === editingId
                        ? newRecord
                        : record
                )
            );
        } else {
            setRecords((previous) => [
                ...previous,
                newRecord
            ]);
        }

        resetForm();
    }

    // Delete record
    function handleDelete(id) {
        if (
            window.confirm(
                "Are you sure you want to delete this record?"
            )
        ) {
            setRecords((previous) =>
                previous.filter((record) => record.id !== id)
            );
        }
    }

    // Upload and read file
    async function handleFileUpload(event) {
        const file = event.target.files?.[0];

        if (!file) return;

        setImportError("");
        setImportPreview([]);
        setUploading(true);

        try {
            let extractedRecords;

            if (isEmployeeModule) {
                extractedRecords = await parseEmployeeFile(file);
            } else if (isTrainingModule) {
                extractedRecords = await parseTrainingFile(file);
            } else if (isInspectionModule) {
                extractedRecords = await parseInspectionFile(file);
            } else if (isNCModule) {
                extractedRecords = await parseNCFile(file);
            } else {
                extractedRecords = await parseIncidentFile(file);
            }

            if (!extractedRecords.length) {
                throw new Error(
                    "File mein koi record nahi mila."
                );
            }

            setImportPreview(extractedRecords);
        } catch (error) {
            setImportError(
                error.message || "File read nahi ho saki."
            );
        } finally {
            setUploading(false);
            event.target.value = "";
        }
    }

    // Update imported preview
    function updatePreview(index, field, value) {
        setImportPreview((previous) =>
            previous.map((record, i) =>
                i === index
                    ? { ...record, [field]: value }
                    : record
            )
        );
    }

    // Confirm imported records
    function confirmImport() {
        const requiredFields = fields
            .filter((field) => field.required)
            .map((field) => field.name);

        const invalidIndex = importPreview.findIndex(
            (record) =>
                requiredFields.some(
                    (field) =>
                        !String(record[field] ?? "").trim()
                )
        );

        if (invalidIndex !== -1) {
            setImportError(
                `Record ${invalidIndex + 1}: Please complete all required fields.`
            );
            return;
        }

        const importedRecords = importPreview.map((record) => ({
            ...record,
            id: crypto.randomUUID()
        }));

        setRecords((previous) => [
            ...previous,
            ...importedRecords
        ]);

        setImportPreview([]);
        setImportError("");

        window.alert(
            `${importedRecords.length} ${moduleName} records imported successfully.`
        );
    }

    // Cancel import
    function cancelImport() {
        setImportPreview([]);
        setImportError("");
    }

    // Calculate statistics
    const stats = categoryStats.map((stat) => ({
        ...stat,
        count: records.filter(
            (record) =>
                record[stat.field] === stat.value
        ).length
    }));

    return (
        <section className="dashboard">

            {/* Page Header */}

            <div className="page-header">
                <div>
                    <h1>{title}</h1>
                    <p>{subtitle}</p>
                </div>
            </div>

            {/* Statistics */}

            {stats.length > 0 && (
                <div className="stats-grid">
                    {stats.map((stat) => (
                        <div
                            className="stat-card"
                            key={stat.label}
                        >
                            <div className="stat-card-info">
                                <p>{stat.label}</p>
                                <h2>{stat.count}</h2>
                            </div>

                            {stat.icon && (
                                <span>{stat.icon}</span>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Import File Section */}

            {isImportModule && (
                <div className="employee-table">
                    <h2>Import {moduleName} Records</h2>

                    <p>
                        Upload Excel, CSV, Word DOCX or PDF file.
                    </p>

                    <input
                        type="file"
                        accept=".xlsx,.xls,.csv,.docx,.pdf"
                        onChange={handleFileUpload}
                        disabled={uploading}
                    />

                    {uploading && (
                        <p>Reading file, please wait...</p>
                    )}

                    {importError && (
                        <p style={{ color: "red" }}>
                            {importError}
                        </p>
                    )}

                    {/* Import Preview */}

                    {importPreview.length > 0 && (
                        <div className="import-preview">

                            <h3>
                                Import Preview (
                                {importPreview.length} records)
                            </h3>

                            {importPreview.map((record, index) => (
                                <div
                                    key={record.id}
                                    className="form-grid"
                                    style={{
                                        border: "1px solid #ddd",
                                        padding: "15px",
                                        marginBottom: "15px",
                                        borderRadius: "8px"
                                    }}
                                >
                                    <h4>
                                        Record {index + 1}
                                    </h4>

                                    {fields.map((field) => (
                                        <div
                                            className="form-group"
                                            key={field.name}
                                        >
                                            <label>
                                                {field.label}
                                                {field.required ? " *" : ""}
                                            </label>

                                            {field.type === "select" ? (
                                                <select
                                                    value={
                                                        record[field.name] ?? ""
                                                    }
                                                    required={field.required}
                                                    onChange={(event) =>
                                                        updatePreview(
                                                            index,
                                                            field.name,
                                                            event.target.value
                                                        )
                                                    }
                                                >
                                                    <option value="">
                                                        Select {field.label}
                                                    </option>

                                                    {field.options?.map(
                                                        (option) => (
                                                            <option
                                                                key={option}
                                                                value={option}
                                                            >
                                                                {option}
                                                            </option>
                                                        )
                                                    )}
                                                </select>
                                            ) : field.type === "textarea" ? (
                                                <textarea
                                                    value={
                                                        record[field.name] ?? ""
                                                    }
                                                    required={field.required}
                                                    onChange={(event) =>
                                                        updatePreview(
                                                            index,
                                                            field.name,
                                                            event.target.value
                                                        )
                                                    }
                                                />
                                            ) : (
                                                <input
                                                    type={
                                                        field.type || "text"
                                                    }
                                                    value={
                                                        record[field.name] ?? ""
                                                    }
                                                    required={field.required}
                                                    onChange={(event) =>
                                                        updatePreview(
                                                            index,
                                                            field.name,
                                                            event.target.value
                                                        )
                                                    }
                                                />
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ))}

                            <button
                                type="button"
                                onClick={confirmImport}
                            >
                                Confirm & Import Records
                            </button>

                            <button
                                type="button"
                                onClick={cancelImport}
                            >
                                Cancel Import
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Add / Edit Form */}

            <div className="employee-table">

                {!showForm ? (
                    <button
                        type="button"
                        onClick={() => setShowForm(true)}
                    >
                        + Add New Record
                    </button>
                ) : (
                    <>
                        <h2>
                            {editingId
                                ? "Edit Record"
                                : "Add New Record"}
                        </h2>

                        <form onSubmit={handleSubmit}>
                            <div className="form-grid">

                                {fields.map((field) => (
                                    <div
                                        className="form-group"
                                        key={field.name}
                                    >
                                        <label>
                                            {field.label}
                                            {field.required ? " *" : ""}
                                        </label>

                                        {field.type === "select" ? (
                                            <select
                                                value={
                                                    formData[field.name] ?? ""
                                                }
                                                onChange={(event) =>
                                                    handleChange(
                                                        field.name,
                                                        event.target.value
                                                    )
                                                }
                                                required={field.required}
                                            >
                                                <option value="">
                                                    Select {field.label}
                                                </option>

                                                {field.options?.map(
                                                    (option) => (
                                                        <option
                                                            key={option}
                                                            value={option}
                                                        >
                                                            {option}
                                                        </option>
                                                    )
                                                )}
                                            </select>
                                        ) : field.type === "textarea" ? (
                                            <textarea
                                                value={
                                                    formData[field.name] ?? ""
                                                }
                                                onChange={(event) =>
                                                    handleChange(
                                                        field.name,
                                                        event.target.value
                                                    )
                                                }
                                                required={field.required}
                                            />
                                        ) : (
                                            <input
                                                type={
                                                    field.type || "text"
                                                }
                                                value={
                                                    formData[field.name] ?? ""
                                                }
                                                onChange={(event) =>
                                                    handleChange(
                                                        field.name,
                                                        event.target.value
                                                    )
                                                }
                                                required={field.required}
                                            />
                                        )}
                                    </div>
                                ))}

                            </div>

                            <button type="submit">
                                {editingId
                                    ? "Update Record"
                                    : "Save Record"}
                            </button>

                            <button
                                type="button"
                                onClick={resetForm}
                            >
                                Cancel
                            </button>
                        </form>
                    </>
                )}
            </div>

            {/* Records Table */}

            <div className="employee-table">

                <h2>
                    Records ({filteredRecords.length})
                </h2>

                <input
                    type="search"
                    placeholder="Search records..."
                    value={searchTerm}
                    onChange={(event) =>
                        setSearchTerm(event.target.value)
                    }
                />

                <div className="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                {columns.map((column) => (
                                    <th key={column.key}>
                                        {column.label}
                                    </th>
                                ))}

                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {filteredRecords.map((record) => (
                                <tr key={record.id}>
                                    {columns.map((column) => (
                                        <td key={column.key}>
                                            {record[column.key] ?? "-"}
                                        </td>
                                    ))}

                                    <td>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleEdit(record)
                                            }
                                        >
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleDelete(record.id)
                                            }
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}

                            {filteredRecords.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={columns.length + 1}
                                    >
                                        No records found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

            </div>

        </section>
    );
}

export default RecordModule;
