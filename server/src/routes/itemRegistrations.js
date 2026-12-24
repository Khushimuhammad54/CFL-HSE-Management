
import express from "express";
import pool from "../db.js";

import {
    verifyToken,
    allowRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// =====================================
// HSE TEAM - REGISTER NEW ITEM
// =====================================

router.post(
    "/",
    verifyToken,
    allowRoles("HSE_TEAM"),
    async (req, res) => {
        try {
            const {
                itemName,
                category,
                unit,
                description,
                minimumStock
            } = req.body;

            const departmentId = req.user.departmentId;
            const requestedBy = req.user.username;

            if (
                !itemName?.trim() ||
                !category?.trim() ||
                !unit?.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Item name, category and unit are required."
                });
            }

            if (!departmentId) {
                return res.status(400).json({
                    success: false,
                    message: "Your account is not assigned to a department."
                });
            }

            const minStock = Number(minimumStock ?? 0);

            if (!Number.isFinite(minStock) || minStock < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Minimum stock must be zero or greater."
                });
            }

            const department = await pool.query(
                `SELECT id FROM departments WHERE id = $1`,
                [departmentId]
            );

            if (department.rows.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid department."
                });
            }

            const existingItem = await pool.query(
                `SELECT id
                 FROM hse_items
                 WHERE LOWER(TRIM(item_name)) = LOWER(TRIM($1))`,
                [itemName]
            );

            if (existingItem.rows.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: "This item already exists in Item Master."
                });
            }

            const result = await pool.query(
                `INSERT INTO item_registration_requests
                (
                    requested_by,
                    item_name,
                    category,
                    unit,
                    description,
                    department_id,
                    status
                )
                VALUES ($1, $2, $3, $4, $5, $6, 'PENDING')
                RETURNING *`,
                [
                    requestedBy,
                    itemName.trim(),
                    category.trim(),
                    unit.trim(),
                    description?.trim() || null,
                    departmentId
                ]
            );

            res.status(201).json({
                success: true,
                message: "Item registration submitted for HOD approval.",
                request: result.rows[0]
            });

        } catch (error) {
            console.error("Item Registration Error:", error);

            if (error.code === "23505") {
                return res.status(409).json({
                    success: false,
                    message: "A duplicate item registration request exists."
                });
            }

            res.status(500).json({
                success: false,
                message: "Unable to submit item registration request."
            });
        }
    }
);

// =====================================
// HSE TEAM - VIEW OWN REQUESTS
// =====================================

router.get(
    "/my-requests",
    verifyToken,
    allowRoles("HSE_TEAM"),
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT
                    r.*,
                    d.name AS department_name
                 FROM item_registration_requests r
                 JOIN departments d
                    ON d.id = r.department_id
                 WHERE r.requested_by = $1
                 AND r.department_id = $2
                 ORDER BY r.created_at DESC`,
                [
                    req.user.username,
                    req.user.departmentId
                ]
            );

            res.status(200).json({
                success: true,
                totalRequests: result.rows.length,
                requests: result.rows
            });

        } catch (error) {
            console.error("My Requests Error:", error);

            res.status(500).json({
                success: false,
                message: "Unable to retrieve your requests."
            });
        }
    }
);

export default router;
