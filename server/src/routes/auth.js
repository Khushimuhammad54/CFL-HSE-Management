
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../db.js";

const router = express.Router();

// User Login API
router.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                message: "Username and password are required."
            });
        }

        const result = await pool.query(
            `SELECT 
                u.id,
                u.full_name,
                u.username,
                u.password_hash,
                u.is_active,
                r.role_name,
                u.department_id
             FROM app_users u
             JOIN user_roles r ON u.role_id = r.id
             WHERE u.username = $1`,
            [username]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: "Invalid username or password."
            });
        }

        const user = result.rows[0];

        if (!user.is_active) {
            return res.status(403).json({
                message: "Your account is inactive."
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid username or password."
            });
        }

        const token = jwt.sign(
            {
                userId: user.id,
                username: user.username,
                role: user.role_name,
                departmentId: user.department_id
            },
            process.env.JWT_SECRET,
            { expiresIn: "8h" }
        );

        await pool.query(
            `INSERT INTO user_login_logs (user_id, login_status)
             VALUES ($1, 'SUCCESS')`,
            [user.id]
        );

        return res.json({
            message: "Login successful.",
            token,
            user: {
                id: user.id,
                fullName: user.full_name,
                username: user.username,
                role: user.role_name,
                departmentId: user.department_id
            }
        });

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
});

export default router;
