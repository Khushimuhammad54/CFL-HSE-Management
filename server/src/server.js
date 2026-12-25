
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import pool from "./db.js";

// =====================================
// IMPORT ROUTES
// =====================================

import authRoutes from "./routes/auth.js";
import usersRoutes from "./routes/users.js";
import employeesRoutes from "./routes/employees.js";
import itemsRoutes from "./routes/items.js";
import locationsRoutes from "./routes/locations.js";
import itemRegistrationsRoutes from "./routes/itemRegistrations.js";
import itemApprovalsRoutes from "./routes/itemApprovals.js";
import stockReceivingRoutes from "./routes/stockReceiving.js";
import stockBalanceRoutes from "./routes/stockBalance.js";
import stockIssuanceRoutes from "./routes/stockIssuance.js";
import stockReportsRoutes from "./routes/stockReports.js";
import departmentsRoutes from "./routes/departments.js";
import trainingRoutes from "./routes/training.js";

// =====================================
// AUTHENTICATION MIDDLEWARE
// =====================================

import {
    verifyToken,
    allowRoles
} from "./middleware/authMiddleware.js";

// =====================================
// ENVIRONMENT CONFIGURATION
// =====================================

dotenv.config();

// =====================================
// EXPRESS APP
// =====================================

const app = express();
const PORT = process.env.PORT || 5001;

// =====================================
// GLOBAL MIDDLEWARE
// =====================================

app.use(cors());
app.use(express.json());

// =====================================
// AUTHENTICATION
// =====================================

app.use("/api/auth", authRoutes);

// =====================================
// USER MANAGEMENT
// =====================================

app.use("/api/users", usersRoutes);

// =====================================
// EMPLOYEE MANAGEMENT
// =====================================

app.use("/api/employees", employeesRoutes);

// HSE TRAINING RECORDS
app.use("/api/training", trainingRoutes);

// =====================================
// DEPARTMENT MANAGEMENT
// =====================================

app.use("/api/departments", departmentsRoutes);

// =====================================
// ITEM MASTER
// =====================================

app.use("/api/items", itemsRoutes);

// =====================================
// LOCATION MANAGEMENT
// =====================================

app.use("/api/locations", locationsRoutes);

// =====================================
// ITEM REGISTRATION
// =====================================

app.use("/api/item-registrations", itemRegistrationsRoutes);

// =====================================
// ITEM APPROVAL
// =====================================

app.use("/api/item-approvals", itemApprovalsRoutes);

// =====================================
// STOCK RECEIVING
// =====================================

app.use("/api/stock-receiving", stockReceivingRoutes);

// =====================================
// STOCK BALANCE
// =====================================

app.use("/api/stock-balance", stockBalanceRoutes);

// =====================================
// STOCK ISSUANCE
// =====================================

app.use("/api/stock-issuance", stockIssuanceRoutes);

// =====================================
// STOCK REPORTS
// =====================================

app.use(
    "/api/stock-reports",
    verifyToken,
    allowRoles("ADMIN", "HOD", "HSE_TEAM"),
    stockReportsRoutes
);

// =====================================
// HOME ROUTE
// =====================================

app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "CFL HSE Management Backend is running!"
    });
});

// =====================================
// HEALTH CHECK
// =====================================

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        status: "OK",
        application: "CFL HSE Management System"
    });
});

// =====================================
// ADMIN DASHBOARD
// =====================================

app.get(
    "/api/admin/dashboard",
    verifyToken,
    allowRoles("ADMIN"),
    (req, res) => {
        res.json({
            success: true,
            message: "Welcome to CFL HSE Admin Dashboard!",
            user: req.user
        });
    }
);

// =====================================
// DATABASE CONNECTION TEST
// =====================================

app.get("/api/db-test", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW()");

        res.json({
            success: true,
            status: "Connected",
            database: "cfl_hse_db",
            time: result.rows[0].now
        });

    } catch (error) {
        console.error("Database connection error:", error);

        res.status(500).json({
            success: false,
            status: "Database connection failed",
            message: error.message
        });
    }
});

// =====================================
// SERVER START
// =====================================

app.listen(PORT, () => {

    console.log("--------------------------------------");
    console.log("CFL HSE MANAGEMENT SYSTEM");
    console.log("--------------------------------------");

    console.log(`Backend running on port ${PORT}`);
    console.log(`Server URL: http://localhost:${PORT}`);

    console.log("--------------------------------------");
    console.log("AVAILABLE API ROUTES");
    console.log("--------------------------------------");

    console.log(`Health API: http://localhost:${PORT}/api/health`);
    console.log(`Database API: http://localhost:${PORT}/api/db-test`);

    console.log(`Auth API: http://localhost:${PORT}/api/auth`);
    console.log(`Users API: http://localhost:${PORT}/api/users`);
    console.log(`Employees API: http://localhost:${PORT}/api/employees`);
    console.log(`Training API: http://localhost:${PORT}/api/training`);
    console.log(`Departments API: http://localhost:${PORT}/api/departments`);


    console.log(`Items API: http://localhost:${PORT}/api/items`);
    console.log(`Locations API: http://localhost:${PORT}/api/locations`);

    console.log(`Registration API: http://localhost:${PORT}/api/item-registrations`);
    console.log(`Approval API: http://localhost:${PORT}/api/item-approvals`);

    console.log(`Stock Receiving API: http://localhost:${PORT}/api/stock-receiving`);
    console.log(`Stock Balance API: http://localhost:${PORT}/api/stock-balance`);
    console.log(`Stock Issuance API: http://localhost:${PORT}/api/stock-issuance`);
    console.log(`Stock Reports API: http://localhost:${PORT}/api/stock-reports`);

    console.log("--------------------------------------");
    console.log("CFL HSE BACKEND STARTED SUCCESSFULLY");
    console.log("--------------------------------------");
});
