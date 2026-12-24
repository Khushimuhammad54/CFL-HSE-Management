
import express from "express";
import pool from "../db.js";

import {
    verifyToken,
    allowRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// =====================================
// HOD - VIEW OWN DEPARTMENT PENDING REQUESTS
// =====================================

router.get(
    "/pending",
    verifyToken,
    allowRoles("HOD"),
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT
                    r.*,
                    d.name AS department_name
                 FROM item_registration_requests r
                 JOIN departments d
                    ON d.id = r.department_id
                 JOIN department_hods dh
                    ON dh.department_id = r.department_id
                 WHERE r.status = 'PENDING'
                   AND dh.user_id = $1
                 ORDER BY r.created_at DESC`,
                [req.user.userId]
            );

            res.status(200).json({
                success: true,
                totalRequests: result.rows.length,
                requests: result.rows
            });

        } catch (error) {
            console.error("HOD Pending Requests Error:", error);

            res.status(500).json({
                success: false,
                message: "Unable to retrieve pending requests."
            });
        }
    }
);

// =====================================
// HOD - APPROVE OWN DEPARTMENT REQUEST
// =====================================

router.post(
    "/:id/approve",
    verifyToken,
    allowRoles("HOD"),
    async (req, res) => {
        const { id } = req.params;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid request ID."
            });
        }

        const client = await pool.connect();

        try {
            await client.query("BEGIN");

            const request = await client.query(
                `SELECT r.*
                 FROM item_registration_requests r
                 JOIN department_hods dh
                    ON dh.department_id = r.department_id
                 WHERE r.id = $1
                   AND dh.user_id = $2
                 FOR UPDATE OF r`,
                [id, req.user.userId]
            );

            if (request.rows.length === 0) {
                await client.query("ROLLBACK");

                return res.status(404).json({
                    success: false,
                    message: "Request not found or not assigned to your department."
                });
            }

            if (request.rows[0].status !== "PENDING") {
                await client.query("ROLLBACK");

                return res.status(409).json({
                    success: false,
                    message: "This request is no longer pending."
                });
            }

            const result = await client.query(
                `SELECT approve_item_registration($1, $2) AS item_id`,
                [id, req.user.username]
            );

            await client.query("COMMIT");

            res.status(200).json({
                success: true,
                message: "Item approved successfully by HOD.",
                itemId: result.rows[0].item_id
            });

        } catch (error) {
            await client.query("ROLLBACK");

            console.error("Approve Request Error:", error);

            res.status(500).json({
                success: false,
                message: error.message ||
                    "Unable to approve registration request."
            });

        } finally {
            client.release();
        }
    }
);

// =====================================
// HOD - REJECT OWN DEPARTMENT REQUEST
// =====================================

router.post(
    "/:id/reject",
    verifyToken,
    allowRoles("HOD"),
    async (req, res) => {
        const { id } = req.params;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid request ID."
            });
        }

        const client = await pool.connect();

        try {
            await client.query("BEGIN");

            const request = await client.query(
                `SELECT r.*
                 FROM item_registration_requests r
                 JOIN department_hods dh
                    ON dh.department_id = r.department_id
                 WHERE r.id = $1
                   AND dh.user_id = $2
                 FOR UPDATE OF r`,
                [id, req.user.userId]
            );

            if (request.rows.length === 0) {
                await client.query("ROLLBACK");

                return res.status(404).json({
                    success: false,
                    message: "Request not found or not assigned to your department."
                });
            }

            if (request.rows[0].status !== "PENDING") {
                await client.query("ROLLBACK");

                return res.status(409).json({
                    success: false,
                    message: "This request is no longer pending."
                });
            }

            await client.query(
                `SELECT reject_item_registration($1, $2)`,
                [id, req.user.username]
            );

            await client.query("COMMIT");

            res.status(200).json({
                success: true,
                message: "Item request rejected successfully by HOD."
            });

        } catch (error) {
            await client.query("ROLLBACK");

            console.error("Reject Request Error:", error);

            res.status(500).json({
                success: false,
                message: error.message ||
                    "Unable to reject registration request."
            });

        } finally {
            client.release();
        }
    }
);

export default router;
