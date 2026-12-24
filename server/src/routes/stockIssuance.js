
import express from "express";
import pool from "../db.js";
import {
    verifyToken,
    allowRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// =====================================
// POST: HSE TEAM SUBMITS STOCK REQUEST
// =====================================

router.post(
    "/",
    verifyToken,
    allowRoles("HSE_TEAM"),
    async (req, res) => {
        const {
            itemId,
            quantity,
            locationId,
            referenceNumber,
            reason
        } = req.body;

        const parsedItemId = Number(itemId);
        const parsedQuantity = Number(quantity);
        const parsedLocationId = Number(locationId);

        if (
            !Number.isSafeInteger(parsedItemId) ||
            parsedItemId <= 0 ||
            !Number.isFinite(parsedQuantity) ||
            parsedQuantity <= 0 ||
            !Number.isSafeInteger(parsedLocationId) ||
            parsedLocationId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid item, quantity and location are required."
            });
        }

        try {
            const item = await pool.query(
                `SELECT id
                 FROM hse_items
                 WHERE id = $1 AND is_active = true`,
                [parsedItemId]
            );

            if (!item.rows.length) {
                return res.status(404).json({
                    success: false,
                    message: "Active item not found."
                });
            }

            const location = await pool.query(
                `SELECT id
                 FROM locations
                 WHERE id = $1 AND is_active = true`,
                [parsedLocationId]
            );

            if (!location.rows.length) {
                return res.status(404).json({
                    success: false,
                    message: "Active location not found."
                });
            }

            const result = await pool.query(
                `INSERT INTO stock_issuance_requests (
                    item_id,
                    quantity,
                    approved_quantity,
                    issued_quantity,
                    location_id,
                    reference_number,
                    reason,
                    requested_by,
                    status
                )
                VALUES ($1, $2, 0, 0, $3, $4, $5, $6, 'PENDING')
                RETURNING *`,
                [
                    parsedItemId,
                    parsedQuantity,
                    parsedLocationId,
                    referenceNumber || null,
                    reason || null,
                    req.user.username
                ]
            );

            return res.status(201).json({
                success: true,
                message: "Stock issuance request submitted for HOD approval.",
                request: result.rows[0]
            });

        } catch (error) {
            console.error("Issuance request error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to submit issuance request."
            });
        }
    }
);

// =====================================
// GET: HOD PENDING / PARTIAL REQUESTS
// =====================================

router.get(
    "/pending",
    verifyToken,
    allowRoles("HOD"),
    async (req, res) => {
        if (!req.user.departmentId) {
            return res.status(403).json({
                success: false,
                message: "HOD department information is missing."
            });
        }

        try {
            const result = await pool.query(
                `SELECT
                    r.*,
                    i.item_code,
                    i.item_name,
                    i.unit,
                    l.name AS location_name,
                    l.department_id,
                    COALESCE(sb.available_quantity, 0) AS available_quantity,
                    GREATEST(r.quantity - r.approved_quantity, 0)
                        AS pending_approval_quantity,
                    GREATEST(r.approved_quantity - r.issued_quantity, 0)
                        AS pending_issue_quantity
                 FROM stock_issuance_requests r
                 INNER JOIN hse_items i ON i.id = r.item_id
                 INNER JOIN locations l ON l.id = r.location_id
                 LEFT JOIN stock_balances sb ON sb.item_id = r.item_id
                 WHERE l.department_id = $1
                   AND r.status IN (
                       'PENDING',
                       'PARTIALLY_APPROVED',
                       'PARTIALLY_ISSUED'
                   )
                   AND r.approved_quantity < r.quantity
                 ORDER BY r.created_at DESC`,
                [req.user.departmentId]
            );

            return res.json({
                success: true,
                totalRequests: result.rows.length,
                requests: result.rows
            });

        } catch (error) {
            console.error("Pending issuance requests error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to fetch pending requests."
            });
        }
    }
);

// =====================================
// PATCH: HOD FULL / PARTIAL APPROVAL
// =====================================

router.patch(
    "/:id/decision",
    verifyToken,
    allowRoles("HOD"),
    async (req, res) => {
        const requestId = Number(req.params.id);
        const decision = String(
            req.body.decision || ""
        ).toUpperCase();

        const remarks = req.body.remarks || null;
        const approvedQuantity = Number(req.body.approvedQuantity);

        if (!Number.isSafeInteger(requestId) || requestId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid request ID."
            });
        }

        if (!["APPROVED", "REJECTED"].includes(decision)) {
            return res.status(400).json({
                success: false,
                message: "Decision must be APPROVED or REJECTED."
            });
        }

        if (!req.user.departmentId) {
            return res.status(403).json({
                success: false,
                message: "HOD department information is missing."
            });
        }

        if (
            decision === "APPROVED" &&
            (!Number.isFinite(approvedQuantity) || approvedQuantity <= 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid quantity to approve."
            });
        }

        const client = await pool.connect();

        try {
            await client.query("BEGIN");

            const requestResult = await client.query(
                `SELECT r.*, l.department_id
                 FROM stock_issuance_requests r
                 INNER JOIN locations l ON l.id = r.location_id
                 WHERE r.id = $1
                 FOR UPDATE OF r`,
                [requestId]
            );

            if (!requestResult.rows.length) {
                await client.query("ROLLBACK");

                return res.status(404).json({
                    success: false,
                    message: "Issuance request not found."
                });
            }

            const request = requestResult.rows[0];

            if (
                Number(request.department_id) !==
                Number(req.user.departmentId)
            ) {
                await client.query("ROLLBACK");

                return res.status(403).json({
                    success: false,
                    message: "You can only decide requests for your own department."
                });
            }

            if (
                ![
                    "PENDING",
                    "PARTIALLY_APPROVED",
                    "PARTIALLY_ISSUED"
                ].includes(request.status)
            ) {
                await client.query("ROLLBACK");

                return res.status(409).json({
                    success: false,
                    message: "This request cannot be approved in its current status."
                });
            }

            if (decision === "REJECTED") {
                if (
                    Number(request.approved_quantity) > 0 ||
                    Number(request.issued_quantity) > 0
                ) {
                    await client.query("ROLLBACK");

                    return res.status(409).json({
                        success: false,
                        message: "A partially approved request cannot be rejected. Use Close Remaining Request instead."
                    });
                }

                const rejected = await client.query(
                    `UPDATE stock_issuance_requests
                     SET status = 'REJECTED',
                         approved_by = $2,
                         approval_remarks = $3,
                         approved_at = NOW()
                     WHERE id = $1
                     RETURNING *`,
                    [
                        requestId,
                        req.user.username,
                        remarks
                    ]
                );

                await client.query("COMMIT");

                return res.json({
                    success: true,
                    message: "Request rejected successfully.",
                    request: rejected.rows[0]
                });
            }

            const remainingToApprove =
                Number(request.quantity) -
                Number(request.approved_quantity);

            if (approvedQuantity > remainingToApprove) {
                await client.query("ROLLBACK");

                return res.status(400).json({
                    success: false,
                    message: "Approval quantity cannot exceed remaining requested quantity.",
                    remainingQuantity: remainingToApprove
                });
            }

            const balanceResult = await client.query(
                `SELECT available_quantity
                 FROM stock_balances
                 WHERE item_id = $1
                 FOR UPDATE`,
                [request.item_id]
            );

            const available = balanceResult.rows.length
                ? Number(balanceResult.rows[0].available_quantity || 0)
                : 0;

            const committedResult = await client.query(
                `SELECT COALESCE(
                    SUM(approved_quantity - issued_quantity), 0
                 ) AS committed_quantity
                 FROM stock_issuance_requests
                 WHERE item_id = $1
                   AND id <> $2
                   AND status <> 'REJECTED'`,
                [
                    request.item_id,
                    requestId
                ]
            );

            const committed = Number(
                committedResult.rows[0].committed_quantity || 0
            );

            const freeStock = Math.max(
                available - committed,
                0
            );

            if (approvedQuantity > freeStock) {
                await client.query("ROLLBACK");

                return res.status(409).json({
                    success: false,
                    message: "Approval quantity exceeds available stock after existing approved requests.",
                    availableQuantity: available,
                    alreadyCommitted: committed,
                    availableForApproval: freeStock
                });
            }

            const newApprovedQuantity =
                Number(request.approved_quantity) +
                approvedQuantity;

            const newIssuedQuantity =
                Number(request.issued_quantity);

            let newStatus;

            if (newApprovedQuantity >= Number(request.quantity)) {
                newStatus = "APPROVED";
            } else if (newIssuedQuantity > 0) {
                newStatus = "PARTIALLY_ISSUED";
            } else {
                newStatus = "PARTIALLY_APPROVED";
            }

            const updated = await client.query(
                `UPDATE stock_issuance_requests
                 SET approved_quantity = $2,
                     status = $3,
                     approved_by = $4,
                     approval_remarks = $5,
                     approved_at = NOW()
                 WHERE id = $1
                 RETURNING *`,
                [
                    requestId,
                    newApprovedQuantity,
                    newStatus,
                    req.user.username,
                    remarks
                ]
            );

            await client.query("COMMIT");

            return res.json({
                success: true,
                message: `${approvedQuantity} units approved successfully. Remaining quantity: ${Number(request.quantity) - newApprovedQuantity}.`,
                request: updated.rows[0]
            });

        } catch (error) {
            await client.query("ROLLBACK");

            console.error("Issuance decision error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to process approval."
            });

        } finally {
            client.release();
        }
    }
);

// =====================================
// PATCH: HOD CLOSE PARTIALLY APPROVED REQUEST
// =====================================

router.patch(
    "/:id/close",
    verifyToken,
    allowRoles("HOD"),
    async (req, res) => {
        const requestId = Number(req.params.id);

        const closingRemarks = String(
            req.body.closingRemarks || ""
        ).trim();

        if (!Number.isSafeInteger(requestId) || requestId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid request ID."
            });
        }

        if (!closingRemarks) {
            return res.status(400).json({
                success: false,
                message: "Closing comment is required."
            });
        }

        if (!req.user.departmentId) {
            return res.status(403).json({
                success: false,
                message: "HOD department information is missing."
            });
        }

        const client = await pool.connect();

        try {
            await client.query("BEGIN");

            const result = await client.query(
                `SELECT r.*, l.department_id
                 FROM stock_issuance_requests r
                 INNER JOIN locations l ON l.id = r.location_id
                 WHERE r.id = $1
                 FOR UPDATE OF r`,
                [requestId]
            );

            if (!result.rows.length) {
                await client.query("ROLLBACK");

                return res.status(404).json({
                    success: false,
                    message: "Stock issuance request not found."
                });
            }

            const request = result.rows[0];

            if (
                Number(request.department_id) !==
                Number(req.user.departmentId)
            ) {
                await client.query("ROLLBACK");

                return res.status(403).json({
                    success: false,
                    message: "You can only close requests for your own department."
                });
            }

            const requested = Number(request.quantity);
            const approved = Number(request.approved_quantity);
            const issued = Number(request.issued_quantity);

            if (
                approved <= 0 ||
                approved >= requested ||
                ![
                    "PARTIALLY_APPROVED",
                    "PARTIALLY_ISSUED"
                ].includes(request.status)
            ) {
                await client.query("ROLLBACK");

                return res.status(409).json({
                    success: false,
                    message: "Only partially approved requests can be closed."
                });
            }

            const closed = await client.query(
                `UPDATE stock_issuance_requests
                 SET status = 'CLOSED',
                     closed_by = $2,
                     closed_at = NOW(),
                     closing_remarks = $3
                 WHERE id = $1
                 RETURNING *`,
                [
                    requestId,
                    req.user.username,
                    closingRemarks
                ]
            );

            await client.query("COMMIT");

            return res.json({
                success: true,
                message: "Remaining request quantity closed successfully.",
                closedQuantity: requested - approved,
                approvedButUnissuedQuantity: approved - issued,
                request: closed.rows[0]
            });

        } catch (error) {
            await client.query("ROLLBACK");

            console.error("Close issuance request error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to close issuance request."
            });

        } finally {
            client.release();
        }
    }
);

// =====================================
// GET: HSE TEAM APPROVED / UNISSUED STOCK
// OWN REQUESTS ONLY
// =====================================

router.get(
    "/approved",
    verifyToken,
    allowRoles("HSE_TEAM"),
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT
                    r.*,
                    i.item_code,
                    i.item_name,
                    i.unit,
                    l.name AS location_name,
                    GREATEST(
                        r.approved_quantity - r.issued_quantity,
                        0
                    ) AS remaining_issue_quantity,
                    GREATEST(
                        r.quantity - r.approved_quantity,
                        0
                    ) AS remaining_approval_quantity
                 FROM stock_issuance_requests r
                 INNER JOIN hse_items i ON i.id = r.item_id
                 INNER JOIN locations l ON l.id = r.location_id
                 WHERE r.requested_by = $1
                   AND r.approved_quantity > r.issued_quantity
                   AND r.status <> 'REJECTED'
                 ORDER BY r.approved_at DESC`,
                [req.user.username]
            );

            return res.json({
                success: true,
                totalRequests: result.rows.length,
                requests: result.rows
            });

        } catch (error) {
            console.error("Approved requests error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to fetch approved requests."
            });
        }
    }
);

// =====================================
// PATCH: HSE TEAM PARTIAL / FULL STOCK ISSUE
// =====================================

router.patch(
    "/:id/issue",
    verifyToken,
    allowRoles("HSE_TEAM"),
    async (req, res) => {
        const requestId = Number(req.params.id);
        const quantity = Number(req.body.quantity);

        if (!Number.isSafeInteger(requestId) || requestId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid request ID."
            });
        }

        if (!Number.isFinite(quantity) || quantity <= 0) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid issue quantity."
            });
        }

        const client = await pool.connect();

        try {
            await client.query("BEGIN");

            const requestResult = await client.query(
                `SELECT *
                 FROM stock_issuance_requests
                 WHERE id = $1
                 FOR UPDATE`,
                [requestId]
            );

            if (!requestResult.rows.length) {
                await client.query("ROLLBACK");

                return res.status(404).json({
                    success: false,
                    message: "Issuance request not found."
                });
            }

            const request = requestResult.rows[0];

            if (request.requested_by !== req.user.username) {
                await client.query("ROLLBACK");

                return res.status(403).json({
                    success: false,
                    message: "You can only issue your own approved requests."
                });
            }

            const remainingApproved =
                Number(request.approved_quantity) -
                Number(request.issued_quantity);

            if (remainingApproved <= 0) {
                await client.query("ROLLBACK");

                return res.status(409).json({
                    success: false,
                    message: "There is no approved quantity remaining to issue."
                });
            }

            if (quantity > remainingApproved) {
                await client.query("ROLLBACK");

                return res.status(400).json({
                    success: false,
                    message: "Issue quantity cannot exceed approved but unissued quantity.",
                    remainingApprovedQuantity: remainingApproved
                });
            }

            const balanceResult = await client.query(
                `SELECT available_quantity
                 FROM stock_balances
                 WHERE item_id = $1
                 FOR UPDATE`,
                [request.item_id]
            );

            if (!balanceResult.rows.length) {
                await client.query("ROLLBACK");

                return res.status(409).json({
                    success: false,
                    message: "No stock balance found."
                });
            }

            const available = Number(
                balanceResult.rows[0].available_quantity || 0
            );

            if (quantity > available) {
                await client.query("ROLLBACK");

                return res.status(409).json({
                    success: false,
                    message: "Requested issue quantity exceeds available stock.",
                    availableQuantity: available,
                    requestedIssueQuantity: quantity
                });
            }

            const balanceUpdate = await client.query(
                `UPDATE stock_balances
                 SET total_issued = total_issued + $2,
                     available_quantity = available_quantity - $2,
                     updated_at = NOW()
                 WHERE item_id = $1
                 RETURNING
                    total_received,
                    total_issued,
                    available_quantity`,
                [
                    request.item_id,
                    quantity
                ]
            );

            const transactionResult = await client.query(
                `INSERT INTO stock_transactions (
                    item_id,
                    transaction_type,
                    quantity,
                    reference_number,
                    location_id,
                    reason,
                    performed_by
                )
                VALUES ($1, 'ISSUED', $2, $3, $4, $5, $6)
                RETURNING id, created_at`,
                [
                    request.item_id,
                    quantity,
                    request.reference_number,
                    request.location_id,
                    request.reason,
                    req.user.username
                ]
            );

            const newIssuedQuantity =
                Number(request.issued_quantity) + quantity;

            const totalRequested = Number(request.quantity);
            const totalApproved = Number(request.approved_quantity);

            let newStatus;

            if (request.status === "CLOSED") {
                newStatus = "CLOSED";
            } else if (newIssuedQuantity >= totalRequested) {
                newStatus = "ISSUED";
            } else if (newIssuedQuantity >= totalApproved) {
                newStatus = totalApproved < totalRequested
                    ? "PARTIALLY_APPROVED"
                    : "APPROVED";
            } else if (totalApproved >= totalRequested) {
                newStatus = "APPROVED";
            } else {
                newStatus = "PARTIALLY_ISSUED";
            }

            const updatedRequest = await client.query(
                `UPDATE stock_issuance_requests
                 SET status = $2,
                     issued_quantity = $3,
                     issued_by = $4,
                     issued_at = NOW()
                 WHERE id = $1
                 RETURNING *`,
                [
                    requestId,
                    newStatus,
                    newIssuedQuantity,
                    req.user.username
                ]
            );

            await client.query("COMMIT");

            return res.json({
                success: true,
                message: `${quantity} units physically issued successfully.`,
                request: updatedRequest.rows[0],
                remainingApprovedQuantity:
                    totalApproved - newIssuedQuantity,
                remainingApprovalQuantity:
                    totalRequested - totalApproved,
                stockBalance: balanceUpdate.rows[0],
                transaction: transactionResult.rows[0]
            });

        } catch (error) {
            await client.query("ROLLBACK");

            console.error("Final stock issuance error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to issue approved stock."
            });

        } finally {
            client.release();
        }
    }
);

// =====================================
// GET: COMPLETE STOCK ISSUANCE HISTORY
// REQUESTS + PHYSICAL TRANSACTIONS
// =====================================

router.get(
    "/history",
    verifyToken,
    allowRoles("ADMIN", "HOD", "HSE_TEAM"),
    async (req, res) => {
        try {
            const userRole = req.user.role;

            // -----------------------------
            // REQUEST HISTORY
            // -----------------------------

            let requestQuery = `
                SELECT
                    r.id AS request_id,
                    r.item_id,
                    i.item_code,
                    i.item_name,
                    i.category,
                    i.unit,

                    r.quantity AS requested_quantity,
                    r.approved_quantity,
                    r.issued_quantity,

                    GREATEST(
                        r.approved_quantity - r.issued_quantity,
                        0
                    ) AS remaining_approved_quantity,

                    GREATEST(
                        r.quantity - r.approved_quantity,
                        0
                    ) AS remaining_approval_quantity,

                    CASE
                        WHEN r.status = 'CLOSED'
                        THEN GREATEST(
                            r.approved_quantity - r.issued_quantity,
                            0
                        )
                        ELSE 0
                    END AS closed_remaining_quantity,

                    r.status,

                    r.location_id,
                    l.name AS location_name,
                    l.department_id,

                    r.reference_number,
                    r.reason,

                    r.requested_by,
                    r.approved_by,
                    r.issued_by,
                    r.closed_by,

                    r.approval_remarks,
                    r.closing_remarks,

                    r.created_at AS requested_at,
                    r.approved_at,
                    r.issued_at,
                    r.closed_at

                FROM stock_issuance_requests r

                INNER JOIN hse_items i
                    ON i.id = r.item_id

                INNER JOIN locations l
                    ON l.id = r.location_id

                WHERE 1 = 1
            `;

            const requestParams = [];

            if (userRole === "HOD") {
                if (!req.user.departmentId) {
                    return res.status(403).json({
                        success: false,
                        message: "HOD department information is missing."
                    });
                }

                requestQuery += " AND l.department_id = $1";
                requestParams.push(req.user.departmentId);
            }

            if (userRole === "HSE_TEAM") {
                requestQuery += " AND r.requested_by = $1";
                requestParams.push(req.user.username);
            }

            requestQuery += " ORDER BY r.created_at DESC";

            // -----------------------------
            // PHYSICAL ISSUANCE TRANSACTIONS
            // -----------------------------

            let transactionQuery = `
                SELECT
                    st.id AS transaction_id,
                    st.item_id,

                    i.item_code,
                    i.item_name,
                    i.category,
                    i.unit,

                    st.transaction_type,
                    st.quantity,

                    st.reference_number,
                    st.location_id,

                    l.name AS location_name,
                    l.department_id,

                    st.reason,
                    st.performed_by,
                    st.created_at

                FROM stock_transactions st

                INNER JOIN hse_items i
                    ON i.id = st.item_id

                LEFT JOIN locations l
                    ON l.id = st.location_id

                WHERE st.transaction_type = 'ISSUED'
            `;

            const transactionParams = [];

            if (userRole === "HOD") {
                if (!req.user.departmentId) {
                    return res.status(403).json({
                        success: false,
                        message: "HOD department information is missing."
                    });
                }

                transactionQuery += " AND l.department_id = $1";
                transactionParams.push(req.user.departmentId);
            }

            if (userRole === "HSE_TEAM") {
                transactionQuery += " AND st.performed_by = $1";
                transactionParams.push(req.user.username);
            }

            transactionQuery += " ORDER BY st.created_at DESC";

            // -----------------------------
            // EXECUTE BOTH QUERIES
            // -----------------------------

            const [
                requestResult,
                transactionResult
            ] = await Promise.all([
                pool.query(requestQuery, requestParams),
                pool.query(transactionQuery, transactionParams)
            ]);

            return res.json({
                success: true,

                totalRequests: requestResult.rows.length,
                totalTransactions: transactionResult.rows.length,

                requests: requestResult.rows,
                transactions: transactionResult.rows
            });

        } catch (error) {
            console.error("Stock issuance history error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to fetch issuance history."
            });
        }
    }
);

export default router;
