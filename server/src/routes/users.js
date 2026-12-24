
import express from "express";
import bcrypt from "bcryptjs";
import pool from "../db.js";
import {
    verifyToken,
    allowRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Create HOD or HSE Team User
router.post(
    "/",
    verifyToken,
    allowRoles("ADMIN"),
    async (req, res) => {
        try {
            const {
                fullName,
                username,
                password,
                role,
                departmentId
            } = req.body;

            if (
                !fullName ||
                !username ||
                !password ||
                !role ||
                !departmentId
            ) {
                return res.status(400).json({
                    message: "All fields are required."
                });
            }

            if (!["HOD", "HSE_TEAM"].includes(role)) {
                return res.status(400).json({
                    message: "Only HOD or HSE_TEAM roles are allowed."
                });
            }

            if (password.length < 8) {
                return res.status(400).json({
                    message: "Password must be at least 8 characters."
                });
            }

            const department = await pool.query(
                `SELECT id FROM departments
                 WHERE id = $1 AND is_active = TRUE`,
                [departmentId]
            );

            if (department.rows.length === 0) {
                return res.status(404).json({
                    message: "Department not found."
                });
            }

            const existingUser = await pool.query(
                `SELECT id FROM app_users WHERE username = $1`,
                [username]
            );

            if (existingUser.rows.length > 0) {
                return res.status(409).json({
                    message: "Username already exists."
                });
            }

            const passwordHash = await bcrypt.hash(password, 12);

            const client = await pool.connect();

            try {
                await client.query("BEGIN");

                const roleResult = await client.query(
                    `SELECT id FROM user_roles WHERE role_name = $1`,
                    [role]
                );

                if (roleResult.rows.length === 0) {
                    throw new Error("User role not found.");
                }

                const userResult = await client.query(
                    `INSERT INTO app_users (
                        full_name,
                        username,
                        password_hash,
                        role_id,
                        department_id
                    )
                    VALUES ($1, $2, $3, $4, $5)
                    RETURNING id, full_name, username, department_id`,
                    [
                        fullName,
                        username,
                        passwordHash,
                        roleResult.rows[0].id,
                        departmentId
                    ]
                );

                const newUser = userResult.rows[0];

                if (role === "HOD") {
                    await client.query(
                        `INSERT INTO department_hods (
                            department_id,
                            user_id
                        )
                        VALUES ($1, $2)`,
                        [departmentId, newUser.id]
                    );
                }

                await client.query(
                    `INSERT INTO user_activity_logs (
                        user_id,
                        activity,
                        details
                    )
                    VALUES ($1, $2, $3)`,
                    [
                        req.user.userId,
                        "CREATE_USER",
                        JSON.stringify({
                            createdUserId: newUser.id,
                            username: newUser.username,
                            role,
                            departmentId
                        })
                    ]
                );

                await client.query("COMMIT");

                return res.status(201).json({
                    message: "User created successfully.",
                    user: {
                        id: newUser.id,
                        fullName: newUser.full_name,
                        username: newUser.username,
                        role,
                        departmentId: newUser.department_id
                    }
                });

            } catch (error) {
                await client.query("ROLLBACK");
                throw error;

            } finally {
                client.release();
            }

        } catch (error) {
            console.error("Create user error:", error);

            if (error.code === "23505") {
                return res.status(409).json({
                    message: "Username or department HOD already exists."
                });
            }

            return res.status(500).json({
                message: "Unable to create user."
            });
        }
    }
);

// Get All Users - Admin Only
router.get(
    "/",
    verifyToken,
    allowRoles("ADMIN"),
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT
                    u.id,
                    u.full_name,
                    u.username,
                    r.role_name,
                    u.department_id,
                    d.name AS department_name,
                    u.is_active,
                    u.created_at
                 FROM app_users u
                 JOIN user_roles r ON u.role_id = r.id
                 LEFT JOIN departments d ON u.department_id = d.id
                 ORDER BY u.id`
            );

            return res.json({
                users: result.rows
            });

        } catch (error) {
            console.error("Get users error:", error);

            return res.status(500).json({
                message: "Unable to fetch users."
            });
        }
    }
);

export default router;
