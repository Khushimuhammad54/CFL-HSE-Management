
import React, { useEffect, useState } from "react";

const API = "http://localhost:5001/api";

const EMPTY_FILTER = {
    month: "",
    fromDate: "",
    toDate: "",
};

function Inventory({ currentUser }) {
    const [activeTab, setActiveTab] = useState("balance");

    const [stock, setStock] = useState([]);
    const [items, setItems] = useState([]);
    const [locations, setLocations] = useState([]);

    const [issuanceRequests, setIssuanceRequests] = useState([]);
    const [issuanceTransactions, setIssuanceTransactions] = useState([]);
    const [receivingHistoryRequests, setReceivingHistoryRequests] = useState([]);
    const [receivingTransactions, setReceivingTransactions] = useState([]);

    const [receivingRequests, setReceivingRequests] = useState([]);
    const [approvedRequests, setApprovedRequests] = useState([]);

    const [loading, setLoading] = useState(false);
    const [reportLoading, setReportLoading] = useState(false);
    const [processingId, setProcessingId] = useState(null);

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const [issueQuantities, setIssueQuantities] = useState({});

    const today = new Date();

    const [reportMonth, setReportMonth] = useState(
        String(today.getMonth() + 1).padStart(2, "0")
    );

    const [reportYear, setReportYear] = useState(
        String(today.getFullYear())
    );

    const [monthlyReport, setMonthlyReport] = useState(null);

    const [historyFilters, setHistoryFilters] = useState({
        issuanceRequests: { ...EMPTY_FILTER },
        issuanceTransactions: { ...EMPTY_FILTER },
        receivingRequests: { ...EMPTY_FILTER },
        receivingTransactions: { ...EMPTY_FILTER },
    });

    const [appliedHistoryFilters, setAppliedHistoryFilters] = useState({
        issuanceRequests: { ...EMPTY_FILTER },
        issuanceTransactions: { ...EMPTY_FILTER },
        receivingRequests: { ...EMPTY_FILTER },
        receivingTransactions: { ...EMPTY_FILTER },
    });

    const [issueForm, setIssueForm] = useState({
        itemId: "",
        quantity: "",
        locationId: "",
        referenceNumber: "",
        reason: "",
    });

    const [receiveForm, setReceiveForm] = useState({
        itemId: "",
        quantity: "",
        locationId: "",
        referenceNumber: "",
        reason: "",
    });

    const storedUser = JSON.parse(
        localStorage.getItem("user") || "{}"
    );

    const role = String(
        currentUser?.role ||
        currentUser?.role_name ||
        storedUser?.role ||
        ""
    ).toUpperCase().replaceAll("-", "_").replaceAll(" ", "_");

    const canViewHistory = ["ADMIN", "HOD", "HSE_TEAM"].includes(role);
    const canReceive = role === "HSE_TEAM";
    const canRequestIssuance = role === "HSE_TEAM";
    const canPhysicallyIssue = role === "HSE_TEAM";

    const token = localStorage.getItem("token");

    const authHeaders = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
    };

    // COMMON HELPERS

    const formatDate = (date) => {
        return date ? new Date(date).toLocaleString() : "-";
    };

    const formatNumber = (value) => {
        return Number(value ?? 0).toLocaleString();
    };

    const getDateKey = (date) => {
        if (!date) return "";

        const parsed = new Date(date);

        if (Number.isNaN(parsed.getTime())) return "";

        const year = parsed.getFullYear();
        const month = String(parsed.getMonth() + 1).padStart(2, "0");
        const day = String(parsed.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    // HISTORY FILTERS

    const getFilteredHistory = (data, filter) => {
        return data.filter((item) => {
            const dateKey = getDateKey(item.created_at);

            if (!dateKey) return false;

            if (
                filter.month &&
                !dateKey.startsWith(filter.month)
            ) return false;

            if (
                filter.fromDate &&
                dateKey < filter.fromDate
            ) return false;

            if (
                filter.toDate &&
                dateKey > filter.toDate
            ) return false;

            return true;
        });
    };

    const updateHistoryFilter = (key, field, value) => {
        setHistoryFilters((previous) => ({
            ...previous,
            [key]: {
                ...previous[key],
                [field]: value,
            },
        }));
    };

    const applyHistoryFilter = (key) => {
        const filter = historyFilters[key];

        if (
            filter.fromDate &&
            filter.toDate &&
            filter.fromDate > filter.toDate
        ) {
            setError("From Date cannot be greater than To Date.");
            return;
        }

        setError("");

        setAppliedHistoryFilters((previous) => ({
            ...previous,
            [key]: { ...filter },
        }));
    };

    const resetHistoryFilter = (key) => {
        setHistoryFilters((previous) => ({
            ...previous,
            [key]: { ...EMPTY_FILTER },
        }));

        setAppliedHistoryFilters((previous) => ({
            ...previous,
            [key]: { ...EMPTY_FILTER },
        }));

        setError("");
    };

    const renderHistoryFilter = (key, total, filtered) => {
        const filter = historyFilters[key];

        return (
            <div style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "end",
                gap: "12px",
                padding: "15px",
                margin: "15px 0",
                background: "#f8fafc",
                border: "1px solid #ddd",
                borderRadius: "8px",
            }}>
                <div>
                    <label>Month / Year</label>
                    <br />
                    <input
                        type="month"
                        value={filter.month}
                        onChange={(e) =>
                            updateHistoryFilter(key, "month", e.target.value)
                        }
                    />
                </div>

                <div>
                    <label>From Date</label>
                    <br />
                    <input
                        type="date"
                        value={filter.fromDate}
                        onChange={(e) =>
                            updateHistoryFilter(key, "fromDate", e.target.value)
                        }
                    />
                </div>

                <div>
                    <label>To Date</label>
                    <br />
                    <input
                        type="date"
                        value={filter.toDate}
                        onChange={(e) =>
                            updateHistoryFilter(key, "toDate", e.target.value)
                        }
                    />
                </div>

                <button type="button" onClick={() => applyHistoryFilter(key)}>
                    Apply Filter
                </button>

                <button type="button" onClick={() => resetHistoryFilter(key)}>
                    Reset Filter
                </button>

                <strong>Showing {filtered} of {total} records</strong>
            </div>
        );
    };

    const filteredIssuanceRequests = getFilteredHistory(
        issuanceRequests,
        appliedHistoryFilters.issuanceRequests
    );

    const filteredIssuanceTransactions = getFilteredHistory(
        issuanceTransactions,
        appliedHistoryFilters.issuanceTransactions
    );

    const filteredReceivingRequests = getFilteredHistory(
        receivingHistoryRequests,
        appliedHistoryFilters.receivingRequests
    );

    const filteredReceivingTransactions = getFilteredHistory(
        receivingTransactions,
        appliedHistoryFilters.receivingTransactions
    );

    const getRemainingApproved = (request) => {
        const approved = Number(
            request.approved_quantity ?? request.approvedQuantity ?? 0
        );

        const issued = Number(
            request.issued_quantity ?? request.issuedQuantity ?? 0
        );

        return Math.max(0, approved - issued);
    };

    // DROPDOWN DATA

    const loadDropdownData = async () => {
        try {
            const [itemsResponse, locationsResponse] = await Promise.all([
                fetch(`${API}/items?active=true`, { headers: authHeaders }),
                fetch(`${API}/locations`, { headers: authHeaders }),
            ]);

            const itemsData = await itemsResponse.json();
            const locationsData = await locationsResponse.json();

            if (!itemsResponse.ok) {
                throw new Error(itemsData.message || "Unable to load items.");
            }

            if (!locationsResponse.ok) {
                throw new Error(locationsData.message || "Unable to load locations.");
            }

            setItems(itemsData.items || []);
            setLocations(locationsData.locations || []);

        } catch (err) {
            setError(err.message);
        }
    };

    // LOAD INVENTORY AND HISTORY

    const loadData = async () => {
        try {
            setLoading(true);
            setError("");

            const requests = [
                fetch(`${API}/stock-balance`, { headers: authHeaders }),
            ];

            if (canViewHistory) {
                requests.push(
                    fetch(`${API}/stock-issuance/history`, { headers: authHeaders }),
                    fetch(`${API}/stock-receiving/history`, { headers: authHeaders })
                );
            }

            if (canReceive) {
                requests.push(
                    fetch(`${API}/stock-receiving/pending`, { headers: authHeaders }),
                    fetch(`${API}/stock-issuance/approved`, { headers: authHeaders })
                );
            }

            const responses = await Promise.all(requests);
            let index = 0;

            const balanceResponse = responses[index++];
            const balanceData = await balanceResponse.json();

            if (!balanceResponse.ok) {
                throw new Error(balanceData.message || "Unable to load stock balance.");
            }

            setStock(balanceData.items || []);

            if (canViewHistory) {
                const issuanceResponse = responses[index++];
                const issuanceData = await issuanceResponse.json();

                if (!issuanceResponse.ok) {
                    throw new Error(issuanceData.message || "Unable to load issuance history.");
                }

                setIssuanceRequests(issuanceData.requests || []);
                setIssuanceTransactions(issuanceData.transactions || []);

                const receivingResponse = responses[index++];
                const receivingData = await receivingResponse.json();

                if (!receivingResponse.ok) {
                    throw new Error(receivingData.message || "Unable to load receiving history.");
                }

                setReceivingHistoryRequests(receivingData.requests || []);
                setReceivingTransactions(receivingData.transactions || []);
            }

            if (canReceive) {
                const receivingPendingResponse = responses[index++];
                const receivingPendingData = await receivingPendingResponse.json();

                if (!receivingPendingResponse.ok) {
                    throw new Error(receivingPendingData.message || "Unable to load receiving requests.");
                }

                setReceivingRequests(receivingPendingData.requests || []);

                const approvedResponse = responses[index++];
                const approvedData = await approvedResponse.json();

                if (!approvedResponse.ok) {
                    throw new Error(approvedData.message || "Unable to load approved requests.");
                }

                setApprovedRequests(approvedData.requests || []);
            }

        } catch (err) {
            setError(err.message || "Unable to load inventory data.");
        } finally {
            setLoading(false);
        }
    };

    // MONTHLY STOCK REPORT

    const loadMonthlyReport = async () => {
        if (
            !/^\d{2}$/.test(reportMonth) ||
            !/^\d{4}$/.test(reportYear) ||
            Number(reportMonth) < 1 ||
            Number(reportMonth) > 12
        ) {
            setError("Please select a valid month and year.");
            return;
        }

        try {
            setReportLoading(true);
            setError("");
            setMessage("");

            const response = await fetch(
                `${API}/stock-reports/monthly?month=${reportMonth}&year=${reportYear}`,
                { headers: authHeaders }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to load monthly stock report.");
            }

            setMonthlyReport(data);

        } catch (err) {
            setMonthlyReport(null);
            setError(err.message);
        } finally {
            setReportLoading(false);
        }
    };

    // CSV EXPORT FOR EXCEL

    const exportMonthlyReport = () => {
        if (!monthlyReport?.items?.length) {
            setError("No monthly report data available to export.");
            return;
        }

        const headers = [
            "Item Code",
            "Item Name",
            "Category",
            "Unit",
            "Opening Stock",
            "Received",
            "Issued",
            "Returned",
            "Damaged",
            "Closing Stock",
            "Calculation Status",
        ];

        const rows = monthlyReport.items.map((item) => [
            item.item_code,
            item.item_name,
            item.category,
            item.unit,
            item.opening_stock,
            item.received_quantity,
            item.issued_quantity,
            item.returned_quantity,
            item.damaged_quantity,
            item.closing_stock,
            item.calculation_status,
        ]);

        const csvContent = [
            headers,
            ...rows,
        ].map((row) =>
            row.map((value) =>
                `"${String(value ?? "").replaceAll('"', '""')}"`
            ).join(",")
        ).join("\n");

        const blob = new Blob(
            ["\uFEFF" + csvContent],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = `CFL_Monthly_Stock_Report_${reportMonth}_${reportYear}.csv`;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(url);
    };

    // PRINT / PDF

    const printMonthlyReport = () => {
        if (!monthlyReport?.items?.length) {
            setError("Please generate the monthly report first.");
            return;
        }

        window.print();
    };

    // FORMS

    const handleIssueRequest = async (e) => {
        e.preventDefault();

        if (!canRequestIssuance) return;

        try {
            setError("");
            setMessage("");

            const response = await fetch(`${API}/stock-issuance`, {
                method: "POST",
                headers: authHeaders,
                body: JSON.stringify({
                    itemId: Number(issueForm.itemId),
                    quantity: Number(issueForm.quantity),
                    locationId: Number(issueForm.locationId),
                    referenceNumber: issueForm.referenceNumber.trim() || null,
                    reason: issueForm.reason.trim() || null,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Issuance request failed.");
            }

            setMessage("Stock issuance request submitted. Waiting for HOD approval.");

            setIssueForm({
                itemId: "",
                quantity: "",
                locationId: "",
                referenceNumber: "",
                reason: "",
            });

            await loadData();

        } catch (err) {
            setError(err.message);
        }
    };

    const handleIssueQuantityChange = (requestId, value) => {
        setIssueQuantities((previous) => ({
            ...previous,
            [requestId]: value,
        }));
    };

    const handlePhysicalIssue = async (request) => {
        const requestId = request.id;
        const remainingApproved = getRemainingApproved(request);
        const quantity = Number(issueQuantities[requestId]);

        if (!Number.isFinite(quantity) || quantity <= 0) {
            setError("Please enter a valid issue quantity.");
            return;
        }

        if (quantity > remainingApproved) {
            setError(`Issue quantity cannot exceed remaining approved quantity (${remainingApproved}).`);
            return;
        }

        if (!window.confirm(`Confirm physical issuance of ${quantity} ${request.unit || "units"}?`)) {
            return;
        }

        try {
            setProcessingId(requestId);
            setError("");
            setMessage("");

            const response = await fetch(
                `${API}/stock-issuance/${requestId}/issue`,
                {
                    method: "PATCH",
                    headers: authHeaders,
                    body: JSON.stringify({ quantity }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to issue approved stock.");
            }

            setMessage(data.message || "Stock issued successfully.");

            setIssueQuantities((previous) => ({
                ...previous,
                [requestId]: "",
            }));

            await loadData();

        } catch (err) {
            setError(err.message);
        } finally {
            setProcessingId(null);
        }
    };

    const handleReceive = async (e) => {
        e.preventDefault();

        if (!canReceive) return;

        try {
            setError("");
            setMessage("");

            const response = await fetch(`${API}/stock-receiving`, {
                method: "POST",
                headers: authHeaders,
                body: JSON.stringify({
                    itemId: Number(receiveForm.itemId),
                    quantity: Number(receiveForm.quantity),
                    locationId: Number(receiveForm.locationId),
                    referenceNumber: receiveForm.referenceNumber.trim() || null,
                    reason: receiveForm.reason.trim() || null,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Request submission failed.");
            }

            setMessage("Receiving request submitted successfully. Waiting for HOD approval.");

            setReceiveForm({
                itemId: "",
                quantity: "",
                locationId: "",
                referenceNumber: "",
                reason: "",
            });

            await loadData();

        } catch (err) {
            setError(err.message);
        }
    };

    // DROPDOWNS

    const renderItemOptions = () => (
        <>
            <option value="">Select Item</option>
            {items.map((item) => (
                <option key={item.id} value={item.id}>
                    {item.item_name} ({item.item_code})
                </option>
            ))}
        </>
    );

    const renderLocationOptions = () => (
        <>
            <option value="">Select Location</option>
            {locations.map((location) => (
                <option key={location.id} value={location.id}>
                    {location.name}
                </option>
            ))}
        </>
    );

    useEffect(() => {
        loadDropdownData();
        loadData();
    }, []);

    // RENDER

    return (
        <div className="page-container">

            <h2>Inventory Management</h2>

            <div className="inventory-tabs">

                <button onClick={() => setActiveTab("balance")}>
                    Stock Balance
                </button>

                {canViewHistory && (
                    <>
                        <button onClick={() => setActiveTab("monthlyReport")}>
                            Monthly Stock Report
                        </button>

                        <button onClick={() => setActiveTab("issuanceRequests")}>
                            Issuance Request History ({issuanceRequests.length})
                        </button>

                        <button onClick={() => setActiveTab("issuanceTransactions")}>
                            Physical Issuance History ({issuanceTransactions.length})
                        </button>

                        <button onClick={() => setActiveTab("receivingRequests")}>
                            Receiving Request History ({receivingHistoryRequests.length})
                        </button>

                        <button onClick={() => setActiveTab("receivingTransactions")}>
                            Physical Receiving History ({receivingTransactions.length})
                        </button>
                    </>
                )}

                {canRequestIssuance && (
                    <button onClick={() => setActiveTab("issue")}>
                        Request Stock Issuance
                    </button>
                )}

                {canPhysicallyIssue && (
                    <button onClick={() => setActiveTab("approved")}>
                        Approved Requests ({approvedRequests.length})
                    </button>
                )}

                {canReceive && (
                    <>
                        <button onClick={() => setActiveTab("receive")}>
                            Submit Receiving Request
                        </button>

                        <button onClick={() => setActiveTab("requests")}>
                            My Pending Requests ({receivingRequests.length})
                        </button>
                    </>
                )}
            </div>

            {loading && <p>Loading inventory data...</p>}

            {error && (
                <p style={{ color: "red", margin: "10px 0" }}>
                    {error}
                </p>
            )}

            {message && (
                <p style={{ color: "green", margin: "10px 0" }}>
                    {message}
                </p>
            )}

            {/* MONTHLY STOCK REPORT */}

            {activeTab === "monthlyReport" && canViewHistory && (
                <section className="monthly-stock-report">

                    <h3>Monthly Stock Report</h3>

                    <div style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "12px",
                        alignItems: "end",
                        padding: "15px",
                        margin: "15px 0",
                        background: "#f8fafc",
                        border: "1px solid #ddd",
                        borderRadius: "8px",
                    }}>
                        <div>
                            <label>Month</label>
                            <br />
                            <select
                                value={reportMonth}
                                onChange={(e) => setReportMonth(e.target.value)}
                            >
                                {[
                                    ["01", "January"],
                                    ["02", "February"],
                                    ["03", "March"],
                                    ["04", "April"],
                                    ["05", "May"],
                                    ["06", "June"],
                                    ["07", "July"],
                                    ["08", "August"],
                                    ["09", "September"],
                                    ["10", "October"],
                                    ["11", "November"],
                                    ["12", "December"],
                                ].map(([value, label]) => (
                                    <option key={value} value={value}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label>Year</label>
                            <br />
                            <input
                                type="number"
                                min="2000"
                                max="2100"
                                value={reportYear}
                                onChange={(e) => setReportYear(e.target.value)}
                            />
                        </div>

                        <button
                            type="button"
                            onClick={loadMonthlyReport}
                            disabled={reportLoading}
                        >
                            {reportLoading ? "Loading..." : "Generate Report"}
                        </button>

                        <button
                            type="button"
                            onClick={exportMonthlyReport}
                            disabled={!monthlyReport}
                        >
                            Export Excel (CSV)
                        </button>

                        <button
                            type="button"
                            onClick={printMonthlyReport}
                            disabled={!monthlyReport}
                        >
                            Print / Save PDF
                        </button>
                    </div>

                    {monthlyReport && (
                        <>
                            <div id="monthly-report-print-area">

                                <h3>
                                    CFL — Monthly Stock Report
                                </h3>

                                <h4>
                                    Period: {monthlyReport.month}/{monthlyReport.year}
                                </h4>

                                <p>
                                    Total Active Items: {monthlyReport.totalItems}
                                </p>

                                <div style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
                                    gap: "12px",
                                    margin: "20px 0",
                                }}>
                                    {[
                                        ["Opening Stock", monthlyReport.totals?.openingStock],
                                        ["Total Received", monthlyReport.totals?.received],
                                        ["Total Issued", monthlyReport.totals?.issued],
                                        ["Total Returned", monthlyReport.totals?.returned],
                                        ["Total Damaged", monthlyReport.totals?.damaged],
                                        ["Closing Stock", monthlyReport.totals?.closingStock],
                                    ].map(([label, value]) => (
                                        <div key={label} style={{
                                            padding: "15px",
                                            border: "1px solid #ddd",
                                            borderRadius: "8px",
                                        }}>
                                            <strong>{label}</strong>
                                            <h3>{formatNumber(value)}</h3>
                                        </div>
                                    ))}
                                </div>

                                <div style={{ overflowX: "auto" }}>
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>Item Code</th>
                                                <th>Item Name</th>
                                                <th>Category</th>
                                                <th>Unit</th>
                                                <th>Opening</th>
                                                <th>Received</th>
                                                <th>Issued</th>
                                                <th>Returned</th>
                                                <th>Damaged</th>
                                                <th>Closing</th>
                                                <th>Calculation Status</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {monthlyReport.items?.length ? (
                                                monthlyReport.items.map((item) => (
                                                    <tr key={item.item_id}>
                                                        <td>{item.item_code}</td>
                                                        <td>{item.item_name}</td>
                                                        <td>{item.category}</td>
                                                        <td>{item.unit}</td>
                                                        <td>{item.opening_stock}</td>
                                                        <td>{item.received_quantity}</td>
                                                        <td>{item.issued_quantity}</td>
                                                        <td>{item.returned_quantity}</td>
                                                        <td>{item.damaged_quantity}</td>
                                                        <td>{item.closing_stock}</td>
                                                        <td>{item.calculation_status}</td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan="11">
                                                        No monthly stock records found.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {monthlyReport.items?.some(
                                (item) => item.calculation_status !== "CALCULATED"
                            ) && (
                                <p style={{ color: "#b45309", marginTop: "15px" }}>
                                    Warning: Some stock calculations require review.
                                    Verify adjustment and opening transactions before
                                    treating this report as final.
                                </p>
                            )}
                        </>
                    )}
                </section>
            )}

            {/* STOCK BALANCE */}

            {activeTab === "balance" && (
                <section>
                    <h3>Current Stock Balance</h3>

                    <button type="button" onClick={loadData}>
                        Refresh Stock
                    </button>

                    <div style={{ overflowX: "auto" }}>
                        <table>
                            <thead>
                                <tr>
                                    <th>Item Code</th>
                                    <th>Item Name</th>
                                    <th>Total Received</th>
                                    <th>Total Issued</th>
                                    <th>Available Stock</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {stock.length === 0 ? (
                                    <tr>
                                        <td colSpan="6">No stock records found.</td>
                                    </tr>
                                ) : (
                                    stock.map((item, index) => (
                                        <tr key={item.item_id || item.id || index}>
                                            <td>{item.item_code || "-"}</td>
                                            <td>{item.item_name || "-"}</td>
                                            <td>{item.total_received ?? 0}</td>
                                            <td>{item.total_issued ?? 0}</td>
                                            <td>{item.available_quantity ?? 0}</td>
                                            <td>{item.status || "-"}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {/* ISSUANCE REQUEST HISTORY */}

            {activeTab === "issuanceRequests" && canViewHistory && (
                <section>
                    <h3>Stock Issuance Request History</h3>

                    {renderHistoryFilter(
                        "issuanceRequests",
                        issuanceRequests.length,
                        filteredIssuanceRequests.length
                    )}

                    <button type="button" onClick={loadData}>
                        Refresh History
                    </button>

                    <div style={{ overflowX: "auto" }}>
                        <table>
                            <thead>
                                <tr>
                                    <th>Request ID</th>
                                    <th>Item Code</th>
                                    <th>Item Name</th>
                                    <th>Requested</th>
                                    <th>Approved</th>
                                    <th>Issued</th>
                                    <th>Status</th>
                                    <th>Location</th>
                                    <th>Requested By</th>
                                    <th>Approved By</th>
                                    <th>Approval Remarks</th>
                                    <th>Closing Remarks</th>
                                    <th>Request Date</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredIssuanceRequests.length === 0 ? (
                                    <tr>
                                        <td colSpan="13">No issuance request history found.</td>
                                    </tr>
                                ) : (
                                    filteredIssuanceRequests.map((request) => (
                                        <tr key={request.request_id || request.id}>
                                            <td>{request.request_id || request.id}</td>
                                            <td>{request.item_code || "-"}</td>
                                            <td>{request.item_name || "-"}</td>
                                            <td>{request.quantity ?? 0} {request.unit || ""}</td>
                                            <td>{request.approved_quantity ?? 0}</td>
                                            <td>{request.issued_quantity ?? 0}</td>
                                            <td>{request.status || "-"}</td>
                                            <td>{request.location_name || "-"}</td>
                                            <td>{request.requested_by || "-"}</td>
                                            <td>{request.approved_by || "-"}</td>
                                            <td>{request.approval_remarks || "-"}</td>
                                            <td>{request.closing_remarks || "-"}</td>
                                            <td>{formatDate(request.created_at)}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {/* PHYSICAL ISSUANCE HISTORY */}

            {activeTab === "issuanceTransactions" && canViewHistory && (
                <section>
                    <h3>Physical Stock Issuance History</h3>

                    {renderHistoryFilter(
                        "issuanceTransactions",
                        issuanceTransactions.length,
                        filteredIssuanceTransactions.length
                    )}

                    <button type="button" onClick={loadData}>
                        Refresh History
                    </button>

                    <div style={{ overflowX: "auto" }}>
                        <table>
                            <thead>
                                <tr>
                                    <th>Transaction ID</th>
                                    <th>Item Code</th>
                                    <th>Item Name</th>
                                    <th>Quantity</th>
                                    <th>Location</th>
                                    <th>Issued By</th>
                                    <th>Reason</th>
                                    <th>Date</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredIssuanceTransactions.length === 0 ? (
                                    <tr>
                                        <td colSpan="8">No physical issuance history found.</td>
                                    </tr>
                                ) : (
                                    filteredIssuanceTransactions.map((item, index) => (
                                        <tr key={item.transaction_id || item.id || index}>
                                            <td>{item.transaction_id || item.id || "-"}</td>
                                            <td>{item.item_code || "-"}</td>
                                            <td>{item.item_name || "-"}</td>
                                            <td>{item.quantity ?? 0} {item.unit || ""}</td>
                                            <td>{item.location_name || "-"}</td>
                                            <td>{item.performed_by || "-"}</td>
                                            <td>{item.reason || "-"}</td>
                                            <td>{formatDate(item.created_at)}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {/* RECEIVING REQUEST HISTORY */}

            {activeTab === "receivingRequests" && canViewHistory && (
                <section>
                    <h3>Stock Receiving Request History</h3>

                    {renderHistoryFilter(
                        "receivingRequests",
                        receivingHistoryRequests.length,
                        filteredReceivingRequests.length
                    )}

                    <button type="button" onClick={loadData}>
                        Refresh History
                    </button>

                    <div style={{ overflowX: "auto" }}>
                        <table>
                            <thead>
                                <tr>
                                    <th>Request ID</th>
                                    <th>Item Code</th>
                                    <th>Item Name</th>
                                    <th>Quantity</th>
                                    <th>Location</th>
                                    <th>Reference</th>
                                    <th>Status</th>
                                    <th>Requested By</th>
                                    <th>Approved By</th>
                                    <th>Approval Remarks</th>
                                    <th>Request Date</th>
                                    <th>Approval Date</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredReceivingRequests.length === 0 ? (
                                    <tr>
                                        <td colSpan="12">No receiving request history found.</td>
                                    </tr>
                                ) : (
                                    filteredReceivingRequests.map((request) => (
                                        <tr key={request.id}>
                                            <td>{request.id}</td>
                                            <td>{request.item_code || "-"}</td>
                                            <td>{request.item_name || "-"}</td>
                                            <td>{request.quantity ?? 0} {request.unit || ""}</td>
                                            <td>{request.location_name || "-"}</td>
                                            <td>{request.reference_number || "-"}</td>
                                            <td>{request.status || "-"}</td>
                                            <td>{request.requested_by || "-"}</td>
                                            <td>{request.approved_by || "-"}</td>
                                            <td>{request.approval_remarks || "-"}</td>
                                            <td>{formatDate(request.created_at)}</td>
                                            <td>{formatDate(request.approved_at)}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {/* PHYSICAL RECEIVING HISTORY */}

            {activeTab === "receivingTransactions" && canViewHistory && (
                <section>
                    <h3>Physical Stock Receiving History</h3>

                    {renderHistoryFilter(
                        "receivingTransactions",
                        receivingTransactions.length,
                        filteredReceivingTransactions.length
                    )}

                    <button type="button" onClick={loadData}>
                        Refresh History
                    </button>

                    <div style={{ overflowX: "auto" }}>
                        <table>
                            <thead>
                                <tr>
                                    <th>Transaction ID</th>
                                    <th>Request ID</th>
                                    <th>Item Code</th>
                                    <th>Item Name</th>
                                    <th>Received Quantity</th>
                                    <th>Location</th>
                                    <th>Requested By</th>
                                    <th>Received / Approved By</th>
                                    <th>Reference</th>
                                    <th>Reason</th>
                                    <th>Date</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredReceivingTransactions.length === 0 ? (
                                    <tr>
                                        <td colSpan="11">No physical receiving history found.</td>
                                    </tr>
                                ) : (
                                    filteredReceivingTransactions.map((item, index) => (
                                        <tr key={item.transaction_id || item.id || index}>
                                            <td>{item.transaction_id || "-"}</td>
                                            <td>{item.receiving_request_id || "-"}</td>
                                            <td>{item.item_code || "-"}</td>
                                            <td>{item.item_name || "-"}</td>
                                            <td>{item.quantity ?? 0} {item.unit || ""}</td>
                                            <td>{item.location_name || "-"}</td>
                                            <td>{item.requested_by || "-"}</td>
                                            <td>{item.performed_by || "-"}</td>
                                            <td>{item.reference_number || "-"}</td>
                                            <td>{item.reason || "-"}</td>
                                            <td>{formatDate(item.created_at)}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {/* REQUEST STOCK ISSUANCE */}

            {activeTab === "issue" && canRequestIssuance && (
                <section>
                    <h3>Submit Stock Issuance Request</h3>

                    <p>
                        Stock will not be deducted when you submit this request.
                        HOD approval is required.
                    </p>

                    <form onSubmit={handleIssueRequest}>
                        <select
                            required
                            value={issueForm.itemId}
                            onChange={(e) => setIssueForm({
                                ...issueForm,
                                itemId: e.target.value,
                            })}
                        >
                            {renderItemOptions()}
                        </select>

                        <input
                            type="number"
                            placeholder="Quantity"
                            min="0.01"
                            step="any"
                            required
                            value={issueForm.quantity}
                            onChange={(e) => setIssueForm({
                                ...issueForm,
                                quantity: e.target.value,
                            })}
                        />

                        <select
                            required
                            value={issueForm.locationId}
                            onChange={(e) => setIssueForm({
                                ...issueForm,
                                locationId: e.target.value,
                            })}
                        >
                            {renderLocationOptions()}
                        </select>

                        <input
                            type="text"
                            placeholder="Reference Number (optional)"
                            value={issueForm.referenceNumber}
                            onChange={(e) => setIssueForm({
                                ...issueForm,
                                referenceNumber: e.target.value,
                            })}
                        />

                        <textarea
                            placeholder="Reason / Remarks (optional)"
                            value={issueForm.reason}
                            onChange={(e) => setIssueForm({
                                ...issueForm,
                                reason: e.target.value,
                            })}
                        />

                        <button type="submit">
                            Submit for HOD Approval
                        </button>
                    </form>
                </section>
            )}

            {/* APPROVED ISSUANCE REQUESTS */}

            {activeTab === "approved" && canPhysicallyIssue && (
                <section>
                    <h3>HOD-Approved Stock Issuance Requests</h3>

                    <p>
                        Enter the quantity physically issued. You can issue
                        the remaining approved quantity later.
                    </p>

                    <button type="button" onClick={loadData}>
                        Refresh Approved Requests
                    </button>

                    <div style={{ overflowX: "auto" }}>
                        <table>
                            <thead>
                                <tr>
                                    <th>Request ID</th>
                                    <th>Item Code</th>
                                    <th>Item Name</th>
                                    <th>Requested</th>
                                    <th>Approved</th>
                                    <th>Already Issued</th>
                                    <th>Remaining Approved</th>
                                    <th>Location</th>
                                    <th>Reference</th>
                                    <th>Approved By</th>
                                    <th>Approval Date</th>
                                    <th>Issue Quantity</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {approvedRequests.length === 0 ? (
                                    <tr>
                                        <td colSpan="13">
                                            No HOD-approved requests available.
                                        </td>
                                    </tr>
                                ) : (
                                    approvedRequests.map((request) => {
                                        const remainingApproved = getRemainingApproved(request);

                                        return (
                                            <tr key={request.id}>
                                                <td>{request.id}</td>
                                                <td>{request.item_code || "-"}</td>
                                                <td>{request.item_name || "-"}</td>
                                                <td>{request.quantity} {request.unit || ""}</td>
                                                <td>{request.approved_quantity ?? 0}</td>
                                                <td>{request.issued_quantity ?? 0}</td>
                                                <td>{remainingApproved} {request.unit || ""}</td>
                                                <td>{request.location_name || "-"}</td>
                                                <td>{request.reference_number || "-"}</td>
                                                <td>{request.approved_by || "-"}</td>
                                                <td>{formatDate(request.approved_at)}</td>

                                                <td>
                                                    <input
                                                        type="number"
                                                        min="0.01"
                                                        max={remainingApproved}
                                                        step="any"
                                                        value={issueQuantities[request.id] ?? ""}
                                                        disabled={
                                                            processingId === request.id ||
                                                            remainingApproved <= 0
                                                        }
                                                        placeholder="Enter qty"
                                                        onChange={(e) => handleIssueQuantityChange(
                                                            request.id,
                                                            e.target.value
                                                        )}
                                                        style={{ width: "100px" }}
                                                    />
                                                </td>

                                                <td>
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            processingId === request.id ||
                                                            remainingApproved <= 0
                                                        }
                                                        onClick={() => handlePhysicalIssue(request)}
                                                    >
                                                        {processingId === request.id
                                                            ? "Processing..."
                                                            : "Issue Stock"}
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {/* SUBMIT RECEIVING REQUEST */}

            {activeTab === "receive" && canReceive && (
                <section>
                    <h3>Submit Stock Receiving Request</h3>

                    <p>Stock balance will only update after HOD approval.</p>

                    <form onSubmit={handleReceive}>
                        <select
                            required
                            value={receiveForm.itemId}
                            onChange={(e) => setReceiveForm({
                                ...receiveForm,
                                itemId: e.target.value,
                            })}
                        >
                            {renderItemOptions()}
                        </select>

                        <input
                            type="number"
                            placeholder="Quantity"
                            min="0.01"
                            step="any"
                            required
                            value={receiveForm.quantity}
                            onChange={(e) => setReceiveForm({
                                ...receiveForm,
                                quantity: e.target.value,
                            })}
                        />

                        <select
                            required
                            value={receiveForm.locationId}
                            onChange={(e) => setReceiveForm({
                                ...receiveForm,
                                locationId: e.target.value,
                            })}
                        >
                            {renderLocationOptions()}
                        </select>

                        <input
                            type="text"
                            placeholder="Reference Number (optional)"
                            value={receiveForm.referenceNumber}
                            onChange={(e) => setReceiveForm({
                                ...receiveForm,
                                referenceNumber: e.target.value,
                            })}
                        />

                        <textarea
                            placeholder="Reason / Remarks (optional)"
                            value={receiveForm.reason}
                            onChange={(e) => setReceiveForm({
                                ...receiveForm,
                                reason: e.target.value,
                            })}
                        />

                        <button type="submit">
                            Submit for HOD Approval
                        </button>
                    </form>
                </section>
            )}

            {/* MY PENDING RECEIVING REQUESTS */}

            {activeTab === "requests" && canReceive && (
                <section>
                    <h3>My Pending Receiving Requests</h3>

                    <button type="button" onClick={loadData}>
                        Refresh Requests
                    </button>

                    <div style={{ overflowX: "auto" }}>
                        <table>
                            <thead>
                                <tr>
                                    <th>Request ID</th>
                                    <th>Item</th>
                                    <th>Quantity</th>
                                    <th>Location</th>
                                    <th>Reference</th>
                                    <th>Status</th>
                                    <th>Request Date</th>
                                </tr>
                            </thead>

                            <tbody>
                                {receivingRequests.length === 0 ? (
                                    <tr>
                                        <td colSpan="7">
                                            No pending receiving requests found.
                                        </td>
                                    </tr>
                                ) : (
                                    receivingRequests.map((request) => (
                                        <tr key={request.id}>
                                            <td>{request.id}</td>
                                            <td>{request.item_name || "-"}</td>
                                            <td>{request.quantity} {request.unit || ""}</td>
                                            <td>{request.location_name || "-"}</td>
                                            <td>{request.reference_number || "-"}</td>
                                            <td>{request.status}</td>
                                            <td>{formatDate(request.created_at)}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

        </div>
    );
}

export default Inventory;
