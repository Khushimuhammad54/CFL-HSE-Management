
import express from "express";
import pool from "../db.js";

const router = express.Router();

// GET ALL STOCK BALANCES
router.get("/", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                i.id AS item_id,
                i.item_code,
                i.item_name,
                i.category,
                i.unit,
                i.minimum_stock,
                COALESCE(sb.total_received, 0) AS total_received,
                COALESCE(sb.total_issued, 0) AS total_issued,
                COALESCE(sb.available_quantity, 0) AS available_quantity,
                CASE
                    WHEN COALESCE(sb.available_quantity, 0) <= 0
                        THEN 'OUT_OF_STOCK'
                    WHEN COALESCE(sb.available_quantity, 0) <= i.minimum_stock
                         AND i.minimum_stock > 0
                        THEN 'LOW_STOCK'
                    ELSE 'IN_STOCK'
                END AS status,
                sb.updated_at
            FROM hse_items i
            LEFT JOIN stock_balances sb
                ON sb.item_id = i.id
            WHERE i.is_active = true
            ORDER BY i.item_name ASC
        `);

        res.json({
            success: true,
            totalItems: result.rows.length,
            items: result.rows
        });

    } catch (error) {
        console.error("Stock balance error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch stock balances."
        });
    }
});

// GET SINGLE ITEM STOCK
router.get("/:itemId", async (req, res) => {
    try {
        const { itemId } = req.params;

        if (!/^\d+$/.test(itemId) || Number(itemId) <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid item ID is required."
            });
        }

        const result = await pool.query(`
            SELECT
                i.id AS item_id,
                i.item_code,
                i.item_name,
                i.category,
                i.unit,
                i.minimum_stock,
                COALESCE(sb.total_received, 0) AS total_received,
                COALESCE(sb.total_issued, 0) AS total_issued,
                COALESCE(sb.available_quantity, 0) AS available_quantity,
                CASE
                    WHEN COALESCE(sb.available_quantity, 0) <= 0
                        THEN 'OUT_OF_STOCK'
                    WHEN COALESCE(sb.available_quantity, 0) <= i.minimum_stock
                         AND i.minimum_stock > 0
                        THEN 'LOW_STOCK'
                    ELSE 'IN_STOCK'
                END AS status,
                sb.updated_at
            FROM hse_items i
            LEFT JOIN stock_balances sb
                ON sb.item_id = i.id
            WHERE i.id = $1 AND i.is_active = true
        `, [itemId]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Active item not found."
            });
        }

        res.json({
            success: true,
            item: result.rows[0]
        });

    } catch (error) {
        console.error("Single stock balance error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch item stock balance."
        });
    }
});

export default router;
