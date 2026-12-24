
import express from "express";
import pool from "../db.js";
import {
    verifyToken,
    allowRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// GET ALL DEPARTMENTS - ADMIN ONLY
router.get(
    "/",
    verifyToken,
    allowRoles("ADMIN"),
    async (req, res) => {
        try {
            const result = await pool.query(`
                SELECT id, name, is_active, created_at
                FROM departments
                ORDER BY name ASC
            `);

            res.json({
                success: true,
                departments: result.rows
            });
        } catch (error) {
            console.error("Departments error:", error);
            res.status(500).json({
                success: false,
                message: "Unable to fetch departments."
            });
        }
    }
);

// RENAME DEPARTMENT - ADMIN ONLY
router.patch(
    "/:id",
    verifyToken,
    allowRoles("ADMIN"),
    async (req, res) => {
        try {
            const { id } = req.params;
            const name = req.body.name?.trim();

            if (!/^\d+$/.test(id) || Number(id) <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Valid department ID is required."
                });
            }

            if (!name || name.length > 100) {
                return res.status(400).json({
                    success: false,
                    message: "Department name is required (maximum 100 characters)."
                });
            }

            const duplicate = await pool.query(
                `SELECT id FROM departments
                 WHERE LOWER(name) = LOWER($1)
                 AND id <> $2`,
                [name, id]
            );

            if (duplicate.rows.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: "This department name already exists."
                });
            }

            const result = await pool.query(
                `UPDATE departments
                 SET name = $1
                 WHERE id = $2
                 RETURNING id, name, is_active`,
                [name, id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Department not found."
                });
            }

            res.json({
                success: true,
                message: "Department renamed successfully.",
                department: result.rows[0]
            });

        } catch (error) {
            console.error("Department rename error:", error);
            res.status(500).json({
                success: false,
                message: "Unable to rename department."
            });
        }
    }
);

export default router;
