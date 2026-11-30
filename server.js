// ======================================
// EPHESUS HOTEL - BACKEND SERVER
// ======================================

require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const session = require("express-session");
const path = require("path");

const { db, testDatabaseConnection } = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const roomRoutes = require("./routes/roomRoutes");
const reservationRoutes = require("./routes/reservationRoutes");
const adminRoutes = require("./routes/adminRoutes");

const {
    requireAuth,
    requireAdmin
} = require("./middleware/authMiddleware");

const app = express();

const isProduction = process.env.NODE_ENV === "production";

if (isProduction) {
    app.set("trust proxy", 1);
}


// ======================================
// 1. SECURITY CONFIGURATION
// ======================================

app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {

                defaultSrc: ["'self'"],

                imgSrc: [
                    "'self'",
                    "data:",
                    "blob:",
                    "https://images.unsplash.com"
                ],

                styleSrc: [
                    "'self'",
                    "'unsafe-inline'",
                    "https://fonts.googleapis.com",
                    "https://cdnjs.cloudflare.com"
                ],

                fontSrc: [
                    "'self'",
                    "https://fonts.gstatic.com",
                    "https://cdnjs.cloudflare.com"
                ],

                scriptSrc: [
                    "'self'",
                    "https://cdn.jsdelivr.net"
                ],

                connectSrc: ["'self'"]
            }
        }
    })
);


// ======================================
// 2. READ INCOMING DATA
// ======================================

app.use(express.json());
app.use(express.urlencoded({ extended: true }));


// ======================================
// 3. SESSION CONFIGURATION
// ======================================

app.use(
    session({
        secret: process.env.SESSION_SECRET || "ephesus-hotel-fallback-secret-change-in-env",
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            secure: isProduction,
            sameSite: "lax",
            maxAge: 1000 * 60 * 60 * 24
        }
    })
);


// ======================================
// 4. API ROUTES
// ======================================

app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/reservations", reservationRoutes);
app.use("/api/admin", adminRoutes);


// ======================================
// 5. CUSTOMER PAYMENT ACCOUNTS API
// ======================================

// GET ACTIVE BANK AND WALLET ACCOUNTS
// This endpoint is public because customers
// need to see payment instructions before paying.

app.get("/api/payment-accounts", async (req, res) => {

    try {

        const [accounts] = await db.query(`
            SELECT
                id,
                account_type,
                provider_name,
                account_holder,
                account_number,
                branch_name
            FROM payment_accounts
            WHERE is_active = TRUE
            ORDER BY account_type ASC, created_at DESC
        `);

        res.json({
            success: true,
            accounts
        });

    } catch (error) {

        console.error(
            "Customer payment accounts error:",
            error.message
        );

        res.status(500).json({
            success: false,
            message: "Unable to load payment accounts."
        });

    }

});


// ======================================
// 6. PROTECTED CUSTOMER DASHBOARD
// ======================================

app.get("/dashboard.html", requireAuth, (req, res) => {

    res.sendFile(
        path.join(__dirname, "public", "dashboard.html")
    );

});


// ======================================
// 7. PROTECTED ADMIN DASHBOARD
// ======================================

app.get("/admin.html", requireAdmin, (req, res) => {

    res.sendFile(
        path.join(__dirname, "public", "admin.html")
    );

});


// ======================================
// 8. SERVE FRONTEND FILES
// ======================================

app.use(express.static(path.join(__dirname, "public")));


// ======================================
// 9. HOMEPAGE ROUTE
// ======================================

app.get("/", (req, res) => {

    res.sendFile(
        path.join(__dirname, "public", "index.html")
    );

});


// ======================================
// 10. TEST API ROUTE
// ======================================

app.get("/api/status", (req, res) => {

    res.json({
        success: true,
        message: "EPHESUS HOTEL backend is running!"
    });

});


// ======================================
// 11. GLOBAL ERROR HANDLER
// ======================================

app.use((err, req, res, next) => {

    console.error("Unhandled server error:", err.message);

    res.status(500).json({
        success: false,
        message: "Internal server error."
    });

});


// ======================================
// 12. START SERVER
// ======================================

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", async () => {

    console.log("------------------------------------");
    console.log("       EPHESUS HOTEL SERVER");
    console.log("------------------------------------");

    console.log(`Server running on port ${PORT}`);
    console.log("Backend is ready!");

    await testDatabaseConnection();

});