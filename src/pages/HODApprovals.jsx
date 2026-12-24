
import { useEffect, useState } from "react";
import "./HODApprovals.css";

const API = "http://localhost:5001/api";

function HODApprovals() {
    const [activeTab, setActiveTab] = useState("items");

    const [requests, setRequests] = useState([]);
    const [receivingRequests, setReceivingRequests] = useState([]);
    const [issuanceRequests, setIssuanceRequests] = useState([]);

    const [approvalQuantities, setApprovalQuantities] = useState({});
    const [closingRemarks, setClosingRemarks] = useState({});

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [processingId, setProcessingId] = useState(null);

    const token = localStorage.getItem("token");

    const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
    };

    async function loadItemRequests() {
        const response = await fetch(`${API}/item-approvals/pending`, {
            headers
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load item requests.");
        }

        setRequests(data.requests || []);
    }

    async function loadReceivingRequests() {
        const response = await fetch(`${API}/stock-receiving/pending`, {
            headers
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load receiving requests.");
        }

        setReceivingRequests(data.requests || []);
    }

    async function loadIssuanceRequests() {
        const response = await fetch(`${API}/stock-issuance/pending`, {
            headers
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load issuance requests.");
        }

        setIssuanceRequests(data.requests || []);
    }

    async function loadRequests() {
        setLoading(true);
        setError("");

        try {
            await Promise.all([
                loadItemRequests(),
                loadReceivingRequests(),
                loadIssuanceRequests()
            ]);
        } catch (err) {
            setError(err.message || "Unable to load approval requests.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadRequests();
    }, []);

    async function processItemRequest(id, action) {
        const confirmed = window.confirm(
            `Are you sure you want to ${action} this item?`
        );

        if (!confirmed) return;

        setProcessingId(id);
        setMessage("");
        setError("");

        try {
            const response = await fetch(
                `${API}/item-approvals/${id}/${action}`,
                {
                    method: "POST",
                    headers
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Item approval failed.");
            }

            setMessage(data.message || "Item request processed successfully.");
            await loadItemRequests();
        } catch (err) {
            setError(err.message || "Item approval failed.");
        } finally {
            setProcessingId(null);
        }
    }

    async function processReceivingRequest(id, decision) {
        const action = decision === "APPROVED" ? "approve" : "reject";

        const confirmed = window.confirm(
            `Are you sure you want to ${action} this stock receiving request?`
        );

        if (!confirmed) return;

        setProcessingId(id);
        setMessage("");
        setError("");

        try {
            const response = await fetch(
                `${API}/stock-receiving/${id}/decision`,
                {
                    method: "PATCH",
                    headers,
                    body: JSON.stringify({
                        decision,
                        remarks: ""
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Receiving approval failed.");
            }

            setMessage(data.message || "Receiving request processed successfully.");
            await loadReceivingRequests();
        } catch (err) {
            setError(err.message || "Receiving approval failed.");
        } finally {
            setProcessingId(null);
        }
    }

    async function processIssuanceRequest(id, decision) {
        const request = issuanceRequests.find(
            (item) => Number(item.id) === Number(id)
        );

        if (!request) {
            setError("Issuance request not found.");
            return;
        }

        const requested = Number(request.quantity || 0);
        const alreadyApproved = Number(request.approved_quantity || 0);
        const available = Number(request.available_quantity || 0);

        const remainingToApprove = Math.max(
            requested - alreadyApproved,
            0
        );

        let approvedQuantity = 0;

        if (decision === "APPROVED") {
            approvedQuantity = Number(approvalQuantities[id]);

            if (!Number.isFinite(approvedQuantity) || approvedQuantity <= 0) {
                setError("Please enter a valid approval quantity.");
                return;
            }

            if (approvedQuantity > remainingToApprove) {
                setError(
                    `Approval cannot exceed remaining requested quantity (${remainingToApprove}).`
                );
                return;
            }

            if (approvedQuantity > available) {
                setError(`Available stock is only ${available}.`);
                return;
            }
        }

        const confirmed = window.confirm(
            decision === "APPROVED"
                ? `Approve ${approvedQuantity} units for request #${id}?`
                : `Are you sure you want to reject request #${id}?`
        );

        if (!confirmed) return;

        setProcessingId(id);
        setMessage("");
        setError("");

        try {
            const response = await fetch(
                `${API}/stock-issuance/${id}/decision`,
                {
                    method: "PATCH",
                    headers,
                    body: JSON.stringify({
                        decision,
                        approvedQuantity:
                            decision === "APPROVED" ? approvedQuantity : 0,
                        remarks: ""
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Issuance approval failed.");
            }

            setMessage(data.message || "Issuance request processed successfully.");

            setApprovalQuantities((previous) => ({
                ...previous,
                [id]: ""
            }));

            await loadIssuanceRequests();
        } catch (err) {
            setError(err.message || "Issuance approval failed.");
        } finally {
            setProcessingId(null);
        }
    }

    async function closeIssuanceRequest(id) {
        const request = issuanceRequests.find(
            (item) => Number(item.id) === Number(id)
        );

        if (!request) {
            setError("Issuance request not found.");
            return;
        }

        const requested = Number(request.quantity || 0);
        const approved = Number(request.approved_quantity || 0);

        const canClose =
            approved > 0 &&
            approved < requested &&
            ["PARTIALLY_APPROVED", "PARTIALLY_ISSUED"].includes(
                request.status
            );

        if (!canClose) {
            setError("Only partially approved requests can be closed.");
            return;
        }

        const remarks = (closingRemarks[id] || "").trim();

        if (!remarks) {
            setError("Closing comment is mandatory.");
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to close the remaining ${requested - approved} units of request #${id}?`
        );

        if (!confirmed) return;

        setProcessingId(id);
        setMessage("");
        setError("");

        try {
            const response = await fetch(
                `${API}/stock-issuance/${id}/close`,
                {
                    method: "PATCH",
                    headers,
                    body: JSON.stringify({
                        closingRemarks: remarks
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to close issuance request.");
            }

            setMessage(data.message || "Remaining request closed successfully.");

            setClosingRemarks((previous) => ({
                ...previous,
                [id]: ""
            }));

            await loadIssuanceRequests();
        } catch (err) {
            setError(err.message || "Unable to close issuance request.");
        } finally {
            setProcessingId(null);
        }
    }

    function formatDate(date) {
        if (!date) return "-";

        const value = String(date).slice(0, 10);
        const [year, month, day] = value.split("-");

        if (!year || !month || !day) return date;

        return `${day}/${month}/${year}`;
    }

    const tabs = [
        {
            id: "items",
            label: "Item Registration",
            count: requests.length
        },
        {
            id: "receiving",
            label: "Stock Receiving",
            count: receivingRequests.length
        },
        {
            id: "issuance",
            label: "Stock Issuance",
            count: issuanceRequests.length
        }
    ];

    const activeTabLabel = tabs.find(
        (tab) => tab.id === activeTab
    )?.label;

    return (
        <div className="hod-approval-page">

            <div className="hod-approval-header">
                <div>
                    <span className="hod-approval-eyebrow">
                        CFL HSE MANAGEMENT SYSTEM
                    </span>

                    <h1>HOD Approvals</h1>

                    <p>
                        Review and process HSE department requests.
                    </p>
                </div>

                <div className="hod-approval-role">
                    <span>Approval Authority</span>
                    <strong>HOD</strong>
                </div>
            </div>

            {message && (
                <div className="hod-alert hod-alert-success">
                    <span>✓</span>
                    {message}
                </div>
            )}

            {error && (
                <div className="hod-alert hod-alert-error">
                    <span>!</span>
                    {error}
                </div>
            )}

            <div className="hod-approval-summary">
                <div className="hod-summary-card">
                    <div className="hod-summary-icon hod-summary-orange">
                        ◷
                    </div>
                    <div>
                        <span>Total Pending Requests</span>
                        <strong>
                            {requests.length +
                                receivingRequests.length +
                                issuanceRequests.length}
                        </strong>
                    </div>
                </div>

                <div className="hod-summary-card">
                    <div className="hod-summary-icon hod-summary-blue">
                        ✓
                    </div>
                    <div>
                        <span>Approval Category</span>
                        <strong>3 Modules</strong>
                    </div>
                </div>
            </div>

            <section className="hod-approval-panel">

                <div className="hod-panel-heading">
                    <div>
                        <h2>Approval Management</h2>
                        <p>Select a category to review pending requests.</p>
                    </div>

                    <button
                        type="button"
                        className="hod-refresh-btn"
                        onClick={loadRequests}
                        disabled={loading}
                    >
                        ↻ {loading ? "Loading..." : "Refresh"}
                    </button>
                </div>

                <div className="hod-approval-tabs">
                    {tabs.map((tab) => (
                        <button
                            type="button"
                            key={tab.id}
                            className={
                                activeTab === tab.id
                                    ? "hod-tab hod-tab-active"
                                    : "hod-tab"
                            }
                            onClick={() => {
                                setActiveTab(tab.id);
                                setError("");
                                setMessage("");
                            }}
                        >
                            {tab.label}
                            <span>{tab.count}</span>
                        </button>
                    ))}
                </div>

                <div className="hod-tab-content">
                    <div className="hod-section-heading">
                        <div>
                            <h2>{activeTabLabel} Approvals</h2>
                            <p>Pending requests requiring your review</p>
                        </div>
                    </div>

                    {loading ? (
                        <div className="hod-empty-state">
                            <div className="hod-loader"></div>
                            <p>Loading approval requests...</p>
                        </div>
                    ) : (
                        <>
                            {activeTab === "items" && (
                                requests.length === 0 ? (
                                    <div className="hod-empty-state">
                                        <div className="hod-empty-icon">✓</div>
                                        <h3>No Pending Item Requests</h3>
                                        <p>There are no item registration requests awaiting approval.</p>
                                    </div>
                                ) : (
                                    <div className="hod-request-list">
                                        {requests.map((request) => (
                                            <article
                                                className="hod-request-card"
                                                key={request.id}
                                            >
                                                <div className="hod-request-top">
                                                    <div className="hod-request-title">
                                                        <div className="hod-request-avatar">I</div>
                                                        <div>
                                                            <h3>{request.item_name}</h3>
                                                            <p>Request ID: #{request.id}</p>
                                                        </div>
                                                    </div>

                                                    <span className="hod-pending-badge">
                                                        <span></span>
                                                        Pending Approval
                                                    </span>
                                                </div>

                                                <div className="hod-details-grid">
                                                    <div className="hod-detail">
                                                        <span>Category</span>
                                                        <strong>{request.category || "-"}</strong>
                                                    </div>
                                                    <div className="hod-detail">
                                                        <span>Unit</span>
                                                        <strong>{request.unit || "-"}</strong>
                                                    </div>
                                                    <div className="hod-detail">
                                                        <span>Department</span>
                                                        <strong>{request.department_name || "-"}</strong>
                                                    </div>
                                                    <div className="hod-detail">
                                                        <span>Requested By</span>
                                                        <strong>{request.requested_by || "-"}</strong>
                                                    </div>
                                                </div>

                                                <div className="hod-description">
                                                    <span>Description</span>
                                                    <p>{request.description || "No description provided."}</p>
                                                </div>

                                                <div className="hod-card-actions">
                                                    <button
                                                        type="button"
                                                        className="hod-approve-btn"
                                                        disabled={processingId !== null}
                                                        onClick={() =>
                                                            processItemRequest(request.id, "approve")
                                                        }
                                                    >
                                                        {processingId === request.id
                                                            ? "Processing..."
                                                            : "✓ Approve Item"}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="hod-reject-btn"
                                                        disabled={processingId !== null}
                                                        onClick={() =>
                                                            processItemRequest(request.id, "reject")
                                                        }
                                                    >
                                                        ✕ Reject
                                                    </button>
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                )
                            )}

                            {activeTab === "receiving" && (
                                receivingRequests.length === 0 ? (
                                    <div className="hod-empty-state">
                                        <div className="hod-empty-icon">✓</div>
                                        <h3>No Pending Receiving Requests</h3>
                                        <p>There are no stock receiving requests awaiting approval.</p>
                                    </div>
                                ) : (
                                    <div className="hod-request-list">
                                        {receivingRequests.map((request) => (
                                            <article
                                                className="hod-request-card"
                                                key={request.id}
                                            >
                                                <div className="hod-request-top">
                                                    <div className="hod-request-title">
                                                        <div className="hod-request-avatar">R</div>
                                                        <div>
                                                            <h3>{request.item_name || "Stock Receiving Request"}</h3>
                                                            <p>Request ID: #{request.id}</p>
                                                        </div>
                                                    </div>

                                                    <span className="hod-pending-badge">
                                                        <span></span>
                                                        Pending Approval
                                                    </span>
                                                </div>

                                                <div className="hod-details-grid">
                                                    <div className="hod-detail">
                                                        <span>Item Code</span>
                                                        <strong>{request.item_code || "-"}</strong>
                                                    </div>
                                                    <div className="hod-detail">
                                                        <span>Quantity</span>
                                                        <strong>{request.quantity} {request.unit || ""}</strong>
                                                    </div>
                                                    <div className="hod-detail">
                                                        <span>Location</span>
                                                        <strong>{request.location_name || "-"}</strong>
                                                    </div>
                                                    <div className="hod-detail">
                                                        <span>Reference Number</span>
                                                        <strong>{request.reference_number || "-"}</strong>
                                                    </div>
                                                    <div className="hod-detail">
                                                        <span>Requested By</span>
                                                        <strong>{request.requested_by || "-"}</strong>
                                                    </div>
                                                    <div className="hod-detail">
                                                        <span>Request Date</span>
                                                        <strong>{formatDate(request.created_at)}</strong>
                                                    </div>
                                                </div>

                                                <div className="hod-description">
                                                    <span>Reason</span>
                                                    <p>{request.reason || "No reason provided."}</p>
                                                </div>

                                                <div className="hod-card-actions">
                                                    <button
                                                        type="button"
                                                        className="hod-approve-btn"
                                                        disabled={processingId !== null}
                                                        onClick={() =>
                                                            processReceivingRequest(request.id, "APPROVED")
                                                        }
                                                    >
                                                        {processingId === request.id
                                                            ? "Processing..."
                                                            : "✓ Approve Receiving"}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="hod-reject-btn"
                                                        disabled={processingId !== null}
                                                        onClick={() =>
                                                            processReceivingRequest(request.id, "REJECTED")
                                                        }
                                                    >
                                                        ✕ Reject
                                                    </button>
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                )
                            )}

                            {activeTab === "issuance" && (
                                issuanceRequests.length === 0 ? (
                                    <div className="hod-empty-state">
                                        <div className="hod-empty-icon">✓</div>
                                        <h3>No Pending Issuance Requests</h3>
                                        <p>There are no stock issuance requests awaiting approval.</p>
                                    </div>
                                ) : (
                                    <div className="hod-request-list">
                                        {issuanceRequests.map((request) => {
                                            const requested = Number(request.quantity || 0);
                                            const approved = Number(request.approved_quantity || 0);
                                            const available = Number(request.available_quantity || 0);

                                            const remaining = Math.max(requested - approved, 0);
                                            const maxApproval = Math.min(remaining, available);

                                            const canClose =
                                                approved > 0 &&
                                                approved < requested &&
                                                ["PARTIALLY_APPROVED", "PARTIALLY_ISSUED"].includes(
                                                    request.status
                                                );

                                            return (
                                                <article
                                                    className="hod-request-card"
                                                    key={request.id}
                                                >
                                                    <div className="hod-request-top">
                                                        <div className="hod-request-title">
                                                            <div className="hod-request-avatar">S</div>
                                                            <div>
                                                                <h3>{request.item_name || "Stock Issuance Request"}</h3>
                                                                <p>Request ID: #{request.id}</p>
                                                            </div>
                                                        </div>

                                                        <span className="hod-pending-badge">
                                                            <span></span>
                                                            {(request.status || "PENDING").replaceAll("_", " ")}
                                                        </span>
                                                    </div>

                                                    <div className="hod-details-grid">
                                                        <div className="hod-detail">
                                                            <span>Item Code</span>
                                                            <strong>{request.item_code || "-"}</strong>
                                                        </div>
                                                        <div className="hod-detail">
                                                            <span>Requested Quantity</span>
                                                            <strong>{requested} {request.unit || ""}</strong>
                                                        </div>
                                                        <div className="hod-detail">
                                                            <span>Previously Approved</span>
                                                            <strong>{approved}</strong>
                                                        </div>
                                                        <div className="hod-detail">
                                                            <span>Remaining Approval</span>
                                                            <strong>{remaining}</strong>
                                                        </div>
                                                        <div className="hod-detail">
                                                            <span>Available Stock</span>
                                                            <strong>{available}</strong>
                                                        </div>
                                                        <div className="hod-detail">
                                                            <span>Location</span>
                                                            <strong>{request.location_name || "-"}</strong>
                                                        </div>
                                                        <div className="hod-detail">
                                                            <span>Requested By</span>
                                                            <strong>{request.requested_by || "-"}</strong>
                                                        </div>
                                                    </div>

                                                    <div className="hod-issuance-approval">
                                                        <label htmlFor={`approval-qty-${request.id}`}>
                                                            Approval Quantity
                                                        </label>

                                                        <div className="hod-quantity-row">
                                                            <input
                                                                id={`approval-qty-${request.id}`}
                                                                type="number"
                                                                min="0.01"
                                                                max={maxApproval}
                                                                step="any"
                                                                placeholder="Enter quantity"
                                                                value={approvalQuantities[request.id] ?? ""}
                                                                disabled={maxApproval <= 0 || processingId !== null}
                                                                onChange={(e) =>
                                                                    setApprovalQuantities((previous) => ({
                                                                        ...previous,
                                                                        [request.id]: e.target.value
                                                                    }))
                                                                }
                                                            />

                                                            <span>
                                                                Maximum approvable: <strong>{maxApproval}</strong>
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {canClose && (
                                                        <div className="hod-close-section">
                                                            <label htmlFor={`closing-remarks-${request.id}`}>
                                                                Mandatory Closing Comment
                                                            </label>

                                                            <textarea
                                                                id={`closing-remarks-${request.id}`}
                                                                rows="3"
                                                                placeholder="Explain why the remaining quantity is being closed..."
                                                                value={closingRemarks[request.id] ?? ""}
                                                                disabled={processingId !== null}
                                                                onChange={(e) =>
                                                                    setClosingRemarks((previous) => ({
                                                                        ...previous,
                                                                        [request.id]: e.target.value
                                                                    }))
                                                                }
                                                            />

                                                            <button
                                                                type="button"
                                                                className="hod-close-btn"
                                                                disabled={
                                                                    processingId !== null ||
                                                                    !(closingRemarks[request.id] || "").trim()
                                                                }
                                                                onClick={() =>
                                                                    closeIssuanceRequest(request.id)
                                                                }
                                                            >
                                                                {processingId === request.id
                                                                    ? "Processing..."
                                                                    : "Close Remaining Request"}
                                                            </button>
                                                        </div>
                                                    )}

                                                    <div className="hod-card-actions">
                                                        <button
                                                            type="button"
                                                            className="hod-approve-btn"
                                                            disabled={
                                                                processingId !== null ||
                                                                maxApproval <= 0
                                                            }
                                                            onClick={() =>
                                                                processIssuanceRequest(request.id, "APPROVED")
                                                            }
                                                        >
                                                            {processingId === request.id
                                                                ? "Processing..."
                                                                : "✓ Approve Quantity"}
                                                        </button>

                                                        {approved === 0 && request.status === "PENDING" && (
                                                            <button
                                                                type="button"
                                                                className="hod-reject-btn"
                                                                disabled={processingId !== null}
                                                                onClick={() =>
                                                                    processIssuanceRequest(request.id, "REJECTED")
                                                                }
                                                            >
                                                                ✕ Reject Request
                                                            </button>
                                                        )}
                                                    </div>
                                                </article>
                                            );
                                        })}
                                    </div>
                                )
                            )}
                        </>
                    )}
                </div>
            </section>
        </div>
    );
}

export default HODApprovals;
