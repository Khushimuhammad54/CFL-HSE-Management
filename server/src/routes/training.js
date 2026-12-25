import express from "express";
import pool from "../db.js";
import { verifyToken, allowRoles } from "../middleware/authMiddleware.js";

const router = express.Router();
const readableRoles = ["ADMIN", "HOD", "HSE_TEAM"];
const writableRoles = ["HSE_TEAM"];

function validTraining(body) {
    return Boolean(
        String(body.employeeName ?? "").trim() &&
        String(body.department ?? "").trim() &&
        String(body.trainingTitle ?? "").trim() &&
        String(body.trainer ?? "").trim() &&
        /^\d{4}-\d{2}-\d{2}$/.test(String(body.trainingDate ?? "")) &&
        ["Scheduled", "Completed", "Absent"].includes(body.status)
    );
}

router.get("/", verifyToken, allowRoles(...readableRoles), async (req, res) => {
    try {
        const params = [];
        let filter = "";
        if (req.user.role === "HOD") {
            if (!req.user.departmentId) {
                return res.status(403).json({ success: false, message: "HOD department information is missing." });
            }
            params.push(req.user.departmentId);
            filter = `WHERE department_id = $1
                OR LOWER(BTRIM(department_name)) = (
                    SELECT LOWER(BTRIM(name)) FROM departments WHERE id = $1
                )`;
        }
        const result = await pool.query(
            `SELECT id, employee_id AS "employeeId", employee_name AS "employeeName",
                    department_id AS "departmentId", department_name AS department,
                    training_title AS "trainingTitle", trainer, training_date AS "trainingDate",
                    duration, status, created_by AS "createdBy", created_at AS "createdAt",
                    updated_at AS "updatedAt"
             FROM hse_training_records ${filter}
             ORDER BY training_date DESC, id DESC`,
            params
        );
        return res.json({ success: true, totalRecords: result.rows.length, records: result.rows });
    } catch (error) {
        console.error("Get HSE training records error:", error);
        return res.status(500).json({ success: false, message: "Unable to load training records." });
    }
});

router.post("/", verifyToken, allowRoles(...writableRoles), async (req, res) => {
    if (!validTraining(req.body)) {
        return res.status(400).json({ success: false, message: "Employee, department, training title, trainer, valid date and status are required." });
    }
    try {
        const b = req.body;
        const departmentResult = await pool.query(
            "SELECT id FROM departments WHERE LOWER(BTRIM(name)) = LOWER(BTRIM($1)) AND is_active = true LIMIT 1",
            [b.department.trim()]
        );
        if (!departmentResult.rows.length) {
            return res.status(400).json({ success: false, message: "Department must match an active department in Department Management." });
        }
        const result = await pool.query(
            `INSERT INTO hse_training_records
                (employee_name, department_name, department_id, training_title, trainer, training_date, duration, status, created_by)
             VALUES (
                $1, $2,
                $3,
                $4,$5,$6,$7,$8,$9
             )
             RETURNING id, employee_name AS "employeeName", department_name AS department,
                       training_title AS "trainingTitle", trainer, training_date AS "trainingDate",
                       duration, status, created_at AS "createdAt"`,
            [
                b.employeeName.trim(), b.department.trim(), departmentResult.rows[0].id,
                b.trainingTitle.trim(), b.trainer.trim(), b.trainingDate,
                String(b.duration ?? "").trim() || null, b.status, req.user.username
            ]
        );
        return res.status(201).json({ success: true, message: "Training record saved.", record: result.rows[0] });
    } catch (error) {
        console.error("Create HSE training record error:", error);
        return res.status(500).json({ success: false, message: "Unable to save training record." });
    }
});

router.put("/:id", verifyToken, allowRoles(...writableRoles), async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0 || !validTraining(req.body)) {
        return res.status(400).json({ success: false, message: "Valid record ID and complete training details are required." });
    }
    try {
        const b = req.body;
        const departmentResult = await pool.query(
            "SELECT id FROM departments WHERE LOWER(BTRIM(name)) = LOWER(BTRIM($1)) AND is_active = true LIMIT 1",
            [b.department.trim()]
        );
        if (!departmentResult.rows.length) {
            return res.status(400).json({ success: false, message: "Department must match an active department in Department Management." });
        }
        const result = await pool.query(
            `UPDATE hse_training_records
             SET employee_name=$1, department_name=$2, department_id=$3,
                 training_title=$4, trainer=$5, training_date=$6,
                 duration=$7, status=$8, updated_at=NOW()
             WHERE id=$9
             RETURNING id, employee_name AS "employeeName", department_name AS department,
                       training_title AS "trainingTitle", trainer, training_date AS "trainingDate",
                       duration, status, updated_at AS "updatedAt"`,
            [
                b.employeeName.trim(), b.department.trim(), departmentResult.rows[0].id,
                b.trainingTitle.trim(), b.trainer.trim(), b.trainingDate,
                String(b.duration ?? "").trim() || null, b.status, id
            ]
        );
        if (!result.rowCount) return res.status(404).json({ success: false, message: "Training record not found." });
        return res.json({ success: true, message: "Training record updated.", record: result.rows[0] });
    } catch (error) {
        console.error("Update HSE training record error:", error);
        return res.status(500).json({ success: false, message: "Unable to update training record." });
    }
});

router.delete("/:id", verifyToken, allowRoles(...writableRoles), async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({ success: false, message: "Valid record ID is required." });
    }
    try {
        const result = await pool.query(
            "DELETE FROM hse_training_records WHERE id=$1 RETURNING id",
            [id]
        );
        if (!result.rowCount) return res.status(404).json({ success: false, message: "Training record not found." });
        return res.json({ success: true, message: "Training record deleted." });
    } catch (error) {
        console.error("Delete HSE training record error:", error);
        return res.status(500).json({ success: false, message: "Unable to delete training record." });
    }
});

export default router;
