
import express from "express";
import pool from "../db.js";
import {
    verifyToken,
    allowRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// GET ALL EMPLOYEES
router.get(
    "/",
    verifyToken,
    allowRoles("ADMIN", "HOD", "HSE_TEAM"),
    async (req, res) => {
        try {
            const result = await pool.query(`
                SELECT
                    e.*,
                    d.name AS department_name
                FROM employees e
                LEFT JOIN departments d
                    ON e.department_id = d.id
                ORDER BY e.id DESC
            `);

            res.json({
                success: true,
                totalItems: result.rows.length,
                employees: result.rows
            });
        } catch (error) {
            console.error("Get employees error:", error);
            res.status(500).json({
                success: false,
                message: "Unable to fetch employees"
            });
        }
    }
);

// GET SINGLE EMPLOYEE
router.get(
    "/:id",
    verifyToken,
    allowRoles("ADMIN", "HOD", "HSE_TEAM"),
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT * FROM employees WHERE id = $1`,
                [req.params.id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Employee not found"
                });
            }

            res.json({
                success: true,
                employee: result.rows[0]
            });
        } catch (error) {
            console.error("Get employee error:", error);
            res.status(500).json({
                success: false,
                message: "Unable to fetch employee"
            });
        }
    }
);

// CREATE EMPLOYEE
router.post(
    "/",
    verifyToken,
    allowRoles("ADMIN", "HOD", "HSE_TEAM"),
    async (req, res) => {
        try {
            const {
                employee_code,
                full_name,
                cnic,
                mobile,
                designation,
                department_id,
                shift,
                joining_date
            } = req.body;

            if (!employee_code || !full_name || !designation) {
                return res.status(400).json({
                    success: false,
                    message: "Employee code, name and designation are required"
                });
            }

            const result = await pool.query(
                `INSERT INTO employees (
                    employee_code,
                    full_name,
                    cnic,
                    mobile,
                    designation,
                    department_id,
                    shift,
                    joining_date
                )
                VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
                RETURNING *`,
                [
                    employee_code.trim(),
                    full_name.trim(),
                    cnic || null,
                    mobile || null,
                    designation.trim(),
                    department_id || null,
                    shift || "General",
                    joining_date || null
                ]
            );

            res.status(201).json({
                success: true,
                message: "Employee created successfully",
                employee: result.rows[0]
            });
        } catch (error) {
            console.error("Create employee error:", error);

            if (error.code === "23505") {
                return res.status(409).json({
                    success: false,
                    message: "Employee code or CNIC already exists"
                });
            }

            res.status(500).json({
                success: false,
                message: "Unable to create employee"
            });
        }
    }
);

// UPDATE EMPLOYEE - GM AND HOD ONLY
router.put(
    "/:id",
    verifyToken,
    allowRoles("ADMIN", "HOD"),
    async (req, res) => {
        try {
            const {
                employee_code,
                full_name,
                cnic,
                mobile,
                designation,
                department_id,
                shift,
                joining_date
            } = req.body;

            if (!employee_code || !full_name || !designation) {
                return res.status(400).json({
                    success: false,
                    message: "Employee code, name and designation are required"
                });
            }

            const result = await pool.query(
                `UPDATE employees SET
                    employee_code = $1,
                    full_name = $2,
                    cnic = $3,
                    mobile = $4,
                    designation = $5,
                    department_id = $6,
                    shift = $7,
                    joining_date = $8,
                    updated_at = NOW()
                WHERE id = $9
                RETURNING *`,
                [
                    employee_code.trim(),
                    full_name.trim(),
                    cnic || null,
                    mobile || null,
                    designation.trim(),
                    department_id || null,
                    shift || "General",
                    joining_date || null,
                    req.params.id
                ]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Employee not found"
                });
            }

            res.json({
                success: true,
                message: "Employee updated successfully",
                employee: result.rows[0]
            });
        } catch (error) {
            console.error("Update employee error:", error);

            if (error.code === "23505") {
                return res.status(409).json({
                    success: false,
                    message: "Employee code or CNIC already exists"
                });
            }

            res.status(500).json({
                success: false,
                message: "Unable to update employee"
            });
        }
    }
);

// DELETE EMPLOYEE - GM AND HOD ONLY
router.delete(
    "/:id",
    verifyToken,
    allowRoles("ADMIN", "HOD"),
    async (req, res) => {
        try {
            const result = await pool.query(
                `DELETE FROM employees
                 WHERE id = $1
                 RETURNING id, employee_code, full_name`,
                [req.params.id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Employee not found"
                });
            }

            res.json({
                success: true,
                message: "Employee deleted successfully",
                employee: result.rows[0]
            });
        } catch (error) {
            console.error("Delete employee error:", error);

            if (error.code === "23503") {
                return res.status(409).json({
                    success: false,
                    message: "Employee cannot be deleted because related records exist."
                });
            }

            res.status(500).json({
                success: false,
                message: "Unable to delete employee"
            });
        }
    }
);

// UPDATE EMPLOYEE STATUS - GM AND HOD ONLY
router.patch(
    "/:id/status",
    verifyToken,
    allowRoles("ADMIN", "HOD"),
    async (req, res) => {
        try {
            const { employment_status } = req.body;

            if (!["ACTIVE", "INACTIVE"].includes(employment_status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid employment status"
                });
            }

            const result = await pool.query(
                `UPDATE employees
                 SET employment_status = $1,
                     updated_at = NOW()
                 WHERE id = $2
                 RETURNING *`,
                [employment_status, req.params.id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Employee not found"
                });
            }

            res.json({
                success: true,
                message: "Employee status updated",
                employee: result.rows[0]
            });
        } catch (error) {
            console.error("Employee status error:", error);

            res.status(500).json({
                success: false,
                message: "Unable to update employee status"
            });
        }
    }
);

export default router;
