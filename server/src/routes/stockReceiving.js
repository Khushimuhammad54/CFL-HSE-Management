
import express from "express";
import pool from "../db.js";
import {
    verifyToken,
    allowRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();


// =====================================
// POST: HSE_TEAM SUBMITS STOCK RECEIVING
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

            if (item.rows.length === 0) {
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

            if (location.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Active location not found."
                });
            }

            const result = await pool.query(
                `INSERT INTO stock_receiving_requests
                    (
                        item_id,
                        quantity,
                        location_id,
                        reference_number,
                        reason,
                        requested_by
                    )
                 VALUES ($1, $2, $3, $4, $5, $6)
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
                message: "Stock receiving request submitted for HOD approval.",
                request: result.rows[0]
            });

        } catch (error) {
            console.error("Stock receiving request error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to submit stock receiving request."
            });
        }
    }
);


// =====================================
// GET: PENDING RECEIVING REQUESTS
// =====================================

router.get(
    "/pending",
    verifyToken,
    allowRoles("HOD", "HSE_TEAM"),
    async (req, res) => {
        try {
            let query = `
                SELECT
                    r.*,
                    i.item_name,
                    i.item_code,
                    i.unit,
                    l.name AS location_name,
                    l.department_id
                FROM stock_receiving_requests r
                INNER JOIN hse_items i ON i.id = r.item_id
                INNER JOIN locations l ON l.id = r.location_id
                WHERE r.status = 'PENDING'
            `;

            const params = [];

            if (req.user.role === "HOD") {
                if (!req.user.departmentId) {
                    return res.status(403).json({
                        success: false,
                        message: "HOD department information is missing."
                    });
                }

                query += ` AND l.department_id = $1`;
                params.push(req.user.departmentId);

            } else {
                query += ` AND r.requested_by = $1`;
                params.push(req.user.username);
            }

            query += ` ORDER BY r.created_at DESC`;

            const result = await pool.query(query, params);

            return res.json({
                success: true,
                totalRecords: result.rows.length,
                requests: result.rows
            });

        } catch (error) {
            console.error("Pending receiving requests error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to load receiving requests."
            });
        }
    }
);


// =====================================
// GET: COMPLETE STOCK RECEIVING HISTORY
// REQUESTS + PHYSICAL TRANSACTIONS
// ADMIN: ALL
// HOD: OWN DEPARTMENT
// HSE_TEAM: OWN REQUESTS
// =====================================

router.get(
    "/history",
    verifyToken,
    allowRoles("ADMIN", "HOD", "HSE_TEAM"),
    async (req, res) => {
        try {
            const params = [];
            let requestFilter = "";
            let transactionFilter = "";

            if (req.user.role === "HOD") {
                if (!req.user.departmentId) {
                    return res.status(403).json({
                        success: false,
                        message: "HOD department information is missing."
                    });
                }

                params.push(req.user.departmentId);

                requestFilter = ` AND l.department_id = $1`;
                transactionFilter = ` AND l.department_id = $1`;
            }

            if (req.user.role === "HSE_TEAM") {
                params.push(req.user.username);

                requestFilter = ` AND r.requested_by = $1`;
                transactionFilter = ` AND r.requested_by = $1`;
            }

            // RECEIVING REQUEST HISTORY

            const requestsResult = await pool.query(
                `
                SELECT
                    r.id,
                    r.item_id,
                    i.item_code,
                    i.item_name,
                    i.unit,
                    r.quantity,
                    r.location_id,
                    l.name AS location_name,
                    l.department_id,
                    r.reference_number,
                    r.reason,
                    r.status,
                    r.requested_by,
                    r.approved_by,
                    r.approval_remarks,
                    r.created_at,
                    r.approved_at
                FROM stock_receiving_requests r
                INNER JOIN hse_items i ON i.id = r.item_id
                INNER JOIN locations l ON l.id = r.location_id
                WHERE 1 = 1
                ${requestFilter}
                ORDER BY r.created_at DESC
                `,
                params
            );

            // PHYSICAL RECEIVING TRANSACTION HISTORY

            const transactionsResult = await pool.query(
                `
                SELECT
                    st.id AS transaction_id,
                    st.item_id,
                    i.item_code,
                    i.item_name,
                    i.unit,
                    st.transaction_type,
                    st.quantity,
                    st.reference_number,
                    st.location_id,
                    l.name AS location_name,
                    l.department_id,
                    st.reason,
                    st.performed_by,
                    st.receiving_request_id,
                    r.requested_by,
                    r.approved_by,
                    r.created_at AS request_date,
                    st.created_at
                FROM stock_transactions st
                INNER JOIN hse_items i ON i.id = st.item_id
                LEFT JOIN locations l ON l.id = st.location_id
                INNER JOIN stock_receiving_requests r
                    ON r.id = st.receiving_request_id
                WHERE st.transaction_type = 'RECEIVED'
                ${transactionFilter}
                ORDER BY st.created_at DESC
                `,
                params
            );

            return res.json({
                success: true,

                totalRequests: requestsResult.rows.length,
                totalTransactions: transactionsResult.rows.length,

                requests: requestsResult.rows,
                transactions: transactionsResult.rows
            });

        } catch (error) {
            console.error("Receiving history error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to load stock receiving history."
            });
        }
    }
);


// =====================================
// PATCH: HOD APPROVES OR REJECTS REQUEST
// STOCK UPDATES ONLY AFTER APPROVAL
// =====================================

router.patch(
    "/:id/decision",
    verifyToken,
    allowRoles("HOD"),
    async (req, res) => {
        const requestId = Number(req.params.id);
        const { decision, remarks } = req.body;

        if (
            !Number.isSafeInteger(requestId) ||
            requestId <= 0 ||
            !["APPROVED", "REJECTED"].includes(decision)
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid request ID and decision are required."
            });
        }

        if (!req.user.departmentId) {
            return res.status(403).json({
                success: false,
                message: "HOD department information is missing."
            });
        }

        const client = await pool.connect();
        let transactionStarted = false;

        try {
            await client.query("BEGIN");
            transactionStarted = true;

            const requestResult = await client.query(
                `SELECT
                    r.*,
                    l.department_id
                 FROM stock_receiving_requests r
                 INNER JOIN locations l ON l.id = r.location_id
                 WHERE r.id = $1
                 FOR UPDATE OF r`,
                [requestId]
            );

            if (requestResult.rows.length === 0) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                return res.status(404).json({
                    success: false,
                    message: "Receiving request not found."
                });
            }

            const request = requestResult.rows[0];

            if (
                Number(request.department_id) !==
                Number(req.user.departmentId)
            ) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                return res.status(403).json({
                    success: false,
                    message: "You can only approve requests for your own department."
                });
            }

            if (request.status !== "PENDING") {
                await client.query("ROLLBACK");
                transactionStarted = false;

                return res.status(409).json({
                    success: false,
                    message: "This request has already been processed."
                });
            }

            if (decision === "APPROVED") {

                const itemResult = await client.query(
                    `SELECT id
                     FROM hse_items
                     WHERE id = $1 AND is_active = true
                     FOR UPDATE`,
                    [request.item_id]
                );

                if (itemResult.rows.length === 0) {
                    await client.query("ROLLBACK");
                    transactionStarted = false;

                    return res.status(409).json({
                        success: false,
                        message: "The requested item is no longer active."
                    });
                }

                // UPDATE STOCK BALANCE

                await client.query(
                    `INSERT INTO stock_balances
                        (
                            item_id,
                            total_received,
                            total_issued,
                            available_quantity
                        )
                     VALUES ($1, $2, 0, $2)
                     ON CONFLICT (item_id)
                     DO UPDATE SET
                        total_received =
                            stock_balances.total_received + EXCLUDED.total_received,
                        available_quantity =
                            stock_balances.available_quantity + EXCLUDED.available_quantity,
                        updated_at = NOW()`,
                    [request.item_id, request.quantity]
                );

                // SAVE PHYSICAL RECEIVING TRANSACTION
                // LINK TRANSACTION WITH ORIGINAL REQUEST

                await client.query(
                    `INSERT INTO stock_transactions
                        (
                            item_id,
                            transaction_type,
                            quantity,
                            reference_number,
                            location_id,
                            reason,
                            performed_by,
                            receiving_request_id
                        )
                     VALUES ($1, 'RECEIVED', $2, $3, $4, $5, $6, $7)`,
                    [
                        request.item_id,
                        request.quantity,
                        request.reference_number,
                        request.location_id,
                        request.reason,
                        req.user.username,
                        request.id
                    ]
                );
            }

            const updateResult = await client.query(
                `UPDATE stock_receiving_requests
                 SET
                    status = $2,
                    approved_by = $3,
                    approval_remarks = $4,
                    approved_at = NOW()
                 WHERE id = $1
                 RETURNING *`,
                [
                    requestId,
                    decision,
                    req.user.username,
                    remarks || null
                ]
            );

            await client.query("COMMIT");
            transactionStarted = false;

            return res.json({
                success: true,
                message:
                    decision === "APPROVED"
                        ? "Stock receiving request approved and stock balance updated."
                        : "Stock receiving request rejected.",
                request: updateResult.rows[0]
            });

        } catch (error) {
            if (transactionStarted) {
                await client.query("ROLLBACK");
            }

            console.error("Receiving approval error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to process receiving approval."
            });

        } finally {
            client.release();
        }
    }
);


export default router;
