
import express from "express";
import pool from "../db.js";
import {
    verifyToken,
    allowRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// GET ALL HSE ITEMS
router.get(
    "/",
    verifyToken,
    allowRoles("ADMIN", "HOD", "HSE_TEAM"),
    async (req, res) => {
        try {
            const activeOnly = req.query.active === "true";

            let query = `
                SELECT
                    id,
                    item_code,
                    item_name,
                    category,
                    unit,
                    description,
                    minimum_stock,
                    is_active,
                    created_at
                FROM hse_items
            `;

            if (activeOnly) {
                query += ` WHERE is_active = true`;
            }

            query += ` ORDER BY item_name ASC`;

            const result = await pool.query(query);

            res.status(200).json({
                success: true,
                totalItems: result.rows.length,
                items: result.rows
            });

        } catch (error) {
            console.error("Get Items Error:", error);

            res.status(500).json({
                success: false,
                message: "Unable to retrieve HSE items."
            });
        }
    }
);

// GET SINGLE HSE ITEM
router.get(
    "/:id",
    verifyToken,
    allowRoles("ADMIN", "HOD", "HSE_TEAM"),
    async (req, res) => {
        try {
            const { id } = req.params;

            const result = await pool.query(
                `SELECT * FROM hse_items WHERE id = $1`,
                [id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Item not found."
                });
            }

            res.status(200).json({
                success: true,
                item: result.rows[0]
            });

        } catch (error) {
            console.error("Get Single Item Error:", error);

            res.status(500).json({
                success: false,
                message: "Unable to retrieve item."
            });
        }
    }
);

export default router;
