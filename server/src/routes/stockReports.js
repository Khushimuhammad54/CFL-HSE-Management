
import express from "express";
import pool from "../db.js";

const router = express.Router();

// GET MONTHLY STOCK REPORT
router.get("/monthly", async (req, res) => {
    try {
        const { month, year } = req.query;

        const selectedMonth = Number(month);
        const selectedYear = Number(year);

        if (
            !Number.isInteger(selectedMonth) ||
            selectedMonth < 1 ||
            selectedMonth > 12
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid month is required (1-12)."
            });
        }

        if (
            !Number.isInteger(selectedYear) ||
            selectedYear < 2000 ||
            selectedYear > 2100
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid year is required."
            });
        }

        const startDate = new Date(
            Date.UTC(selectedYear, selectedMonth - 1, 1)
        );

        const endDate = new Date(
            Date.UTC(selectedYear, selectedMonth, 1)
        );

        const result = await pool.query(
            `
            WITH transaction_summary AS (
                SELECT
                    item_id,

                    SUM(
                        CASE
                            WHEN created_at >= $1
                             AND transaction_type IN (
                                'RECEIVED',
                                'RETURNED',
                                'OPENING'
                             )
                            THEN quantity

                            WHEN created_at >= $1
                             AND transaction_type IN (
                                'ISSUED',
                                'DAMAGED'
                             )
                            THEN -quantity

                            ELSE 0
                        END
                    ) AS known_net_since_start,

                    SUM(
                        CASE
                            WHEN created_at >= $1
                             AND transaction_type = 'ADJUSTMENT'
                            THEN 1
                            ELSE 0
                        END
                    ) AS adjustments_since_start,

                    SUM(
                        CASE
                            WHEN created_at >= $1
                             AND created_at < $2
                             AND transaction_type = 'RECEIVED'
                            THEN quantity
                            ELSE 0
                        END
                    ) AS monthly_received,

                    SUM(
                        CASE
                            WHEN created_at >= $1
                             AND created_at < $2
                             AND transaction_type = 'ISSUED'
                            THEN quantity
                            ELSE 0
                        END
                    ) AS monthly_issued,

                    SUM(
                        CASE
                            WHEN created_at >= $1
                             AND created_at < $2
                             AND transaction_type = 'RETURNED'
                            THEN quantity
                            ELSE 0
                        END
                    ) AS monthly_returned,

                    SUM(
                        CASE
                            WHEN created_at >= $1
                             AND created_at < $2
                             AND transaction_type = 'DAMAGED'
                            THEN quantity
                            ELSE 0
                        END
                    ) AS monthly_damaged,

                    SUM(
                        CASE
                            WHEN created_at >= $1
                             AND created_at < $2
                             AND transaction_type = 'OPENING'
                            THEN quantity
                            ELSE 0
                        END
                    ) AS monthly_opening,

                    SUM(
                        CASE
                            WHEN created_at >= $1
                             AND created_at < $2
                             AND transaction_type = 'ADJUSTMENT'
                            THEN quantity
                            ELSE 0
                        END
                    ) AS monthly_adjustment_quantity

                FROM stock_transactions
                WHERE created_at >= $1
                GROUP BY item_id
            )

            SELECT
                i.id AS item_id,
                i.item_code,
                i.item_name,
                i.category,
                i.unit,

                COALESCE(sb.available_quantity, 0)
                    AS current_available_stock,

                COALESCE(ts.known_net_since_start, 0)
                    AS known_net_since_start,

                (
                    COALESCE(sb.available_quantity, 0)
                    -
                    COALESCE(ts.known_net_since_start, 0)
                ) AS opening_stock,

                COALESCE(ts.monthly_received, 0)
                    AS received_quantity,

                COALESCE(ts.monthly_issued, 0)
                    AS issued_quantity,

                COALESCE(ts.monthly_returned, 0)
                    AS returned_quantity,

                COALESCE(ts.monthly_damaged, 0)
                    AS damaged_quantity,

                COALESCE(ts.monthly_opening, 0)
                    AS opening_transactions,

                COALESCE(ts.monthly_adjustment_quantity, 0)
                    AS adjustment_quantity,

                (
                    COALESCE(sb.available_quantity, 0)
                    -
                    COALESCE(ts.known_net_since_start, 0)
                    +
                    COALESCE(ts.monthly_received, 0)
                    +
                    COALESCE(ts.monthly_returned, 0)
                    +
                    COALESCE(ts.monthly_opening, 0)
                    -
                    COALESCE(ts.monthly_issued, 0)
                    -
                    COALESCE(ts.monthly_damaged, 0)
                ) AS closing_stock,

                COALESCE(ts.adjustments_since_start, 0)
                    AS adjustments_since_start,

                CASE
                    WHEN COALESCE(ts.adjustments_since_start, 0) > 0
                    THEN 'REVIEW_REQUIRED'
                    ELSE 'CALCULATED'
                END AS calculation_status

            FROM hse_items i

            LEFT JOIN stock_balances sb
                ON sb.item_id = i.id

            LEFT JOIN transaction_summary ts
                ON ts.item_id = i.id

            WHERE i.is_active = true

            ORDER BY i.item_name ASC
            `,
            [startDate, endDate]
        );

        const totals = result.rows.reduce(
            (summary, item) => {
                summary.openingStock += Number(item.opening_stock);
                summary.received += Number(item.received_quantity);
                summary.issued += Number(item.issued_quantity);
                summary.returned += Number(item.returned_quantity);
                summary.damaged += Number(item.damaged_quantity);
                summary.closingStock += Number(item.closing_stock);

                if (item.calculation_status === "REVIEW_REQUIRED") {
                    summary.itemsRequiringReview += 1;
                }

                return summary;
            },
            {
                openingStock: 0,
                received: 0,
                issued: 0,
                returned: 0,
                damaged: 0,
                closingStock: 0,
                itemsRequiringReview: 0
            }
        );

        res.json({
            success: true,
            reportType: "MONTHLY_STOCK_REPORT",
            month: selectedMonth,
            year: selectedYear,
            period: {
                startDate: startDate.toISOString(),
                endDate: endDate.toISOString()
            },
            totalItems: result.rows.length,
            totals,
            items: result.rows
        });

    } catch (error) {
        console.error("Monthly stock report error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to generate monthly stock report."
        });
    }
});

export default router;
