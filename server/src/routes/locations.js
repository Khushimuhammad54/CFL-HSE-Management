
import express from "express";
import pool from "../db.js";

import {
    verifyToken,
    allowRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// GET ACTIVE LOCATIONS
router.get(
    "/",
    verifyToken,
    allowRoles("ADMIN", "HOD", "HSE_TEAM"),
    async (req, res) => {
        try {
            let query = `
                SELECT
                    id,
                    name,
                    department_id,
                    is_active
                FROM locations
                WHERE is_active = true
            `;

            const values = [];

            // HOD CAN ONLY VIEW OWN DEPARTMENT LOCATIONS
            if (req.user.role === "HOD") {

                if (!req.user.departmentId) {
                    return res.status(403).json({
                        success: false,
                        message: "HOD department is not assigned."
                    });
                }

                query += ` AND department_id = $1`;
                values.push(req.user.departmentId);
            }

            query += ` ORDER BY name ASC`;

            const result = await pool.query(query, values);

            res.status(200).json({
                success: true,
                totalLocations: result.rows.length,
                locations: result.rows
            });

        } catch (error) {
            console.error("Get Locations Error:", error);

            res.status(500).json({
                success: false,
                message: "Unable to retrieve locations."
            });
        }
    }
);

export default router;
