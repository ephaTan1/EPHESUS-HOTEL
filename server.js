
// ======================================
// EPHESUS HOTEL - BACKEND SERVER
// LOCAL + VERCEL DEPLOYMENT
// ======================================

require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const session = require("express-session");
const MySQLStore = require("express-mysql-session")(session);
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
const sessionSecret =
    process.env.SESSION_SECRET ||
    "ephesus-hotel-local-development-secret";

const SESSION_DURATION = 1000 * 60 * 60 * 24;

// ======================================
// 1. PRODUCTION CONFIGURATION
// ======================================

if (isProduction) {
    app.set("trust proxy", 1);

    if (!process.env.SESSION_SECRET) {
        throw new Error(
            "SESSION_SECRET must be configured in production."
        );
    }
}

// ======================================
// 2. SECURITY CONFIGURATION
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
// 3. READ INCOMING DATA
// ======================================

app.use(express.json());

app.use(
    express.urlencoded({
        extended: true
    })
);

// ======================================
// 4. PERSISTENT SESSION STORAGE
// ======================================

// Reuse the existing mysql2/promise TiDB pool.
// The session package creates a "sessions" table
// automatically if it does not already exist.

const sessionStore = new MySQLStore(
    {
        clearExpired: true,
        checkExpirationInterval: 15 * 60 * 1000,
        expiration: SESSION_DURATION
    },
    db
);

// Wait until the sessions table is ready before
// allowing requests to use the session middleware.

const sessionStoreReady = sessionStore.onReady();

sessionStoreReady
    .then(() => {
        console.log("Persistent session store is ready.");
    })
    .catch((error) => {
        console.error(
            "Persistent session store initialization failed:",
            error.message
        );
    });

const sessionMiddleware = session({
    name: "ephesus.sid",

    secret: sessionSecret,

    store: sessionStore,

    resave: false,

    saveUninitialized: false,

    rolling: true,

    cookie: {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        maxAge: SESSION_DURATION
    }
});

// Do not use Express MemoryStore.

app.use((req, res, next) => {
    sessionStoreReady
        .then(() => {
            sessionMiddleware(req, res, next);
        })
        .catch((error) => {
            next(error);
        });
});

// ======================================
// 5. API ROUTES
// ======================================

app.use("/api/auth", authRoutes);

app.use("/api/rooms", roomRoutes);

app.use("/api/reservations", reservationRoutes);

app.use("/api/admin", adminRoutes);

// ======================================
// 6. CUSTOMER PAYMENT ACCOUNTS API
// ======================================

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
// 7. PROTECTED CUSTOMER DASHBOARD
// ======================================

app.get("/dashboard.html", requireAuth, (req, res) => {
    res.sendFile(
        path.join(
            __dirname,
            "private-pages",
            "dashboard.html"
        )
    );
});

// ======================================
// 8. PROTECTED ADMIN DASHBOARD
// ======================================

app.get("/admin.html", requireAdmin, (req, res) => {
    res.sendFile(
        path.join(
            __dirname,
            "private-pages",
            "admin.html"
        )
    );
});

// ======================================
// 9. SERVE FRONTEND FILES LOCALLY
// ======================================

// Vercel serves public files through its CDN.
// This middleware remains useful locally.

app.use(
    express.static(
        path.join(__dirname, "public")
    )
);

// ======================================
// 10. HOMEPAGE ROUTE
// ======================================

app.get("/", (req, res) => {
    res.sendFile(
        path.join(
            __dirname,
            "public",
            "index.html"
        )
    );
});

// ======================================
// 11. BACKEND STATUS
// ======================================

app.get("/api/status", (req, res) => {
    res.json({
        success: true,
        message: "EPHESUS HOTEL backend is running!"
    });
});

// ======================================
// 12. GLOBAL ERROR HANDLER
// ======================================

app.use((err, req, res, next) => {
    console.error(
        "Unhandled server error:",
        err.message
    );

    if (res.headersSent) {
        return next(err);
    }

    res.status(500).json({
        success: false,
        message: "Internal server error."
    });
});

// ======================================
// 13. LOCAL DEVELOPMENT SERVER
// ======================================

if (require.main === module) {
    const PORT = process.env.PORT || 3000;

    app.listen(PORT, "0.0.0.0", async () => {
        console.log("------------------------------------");
        console.log("       EPHESUS HOTEL SERVER");
        console.log("------------------------------------");

        console.log(`Server running on port ${PORT}`);
        console.log("Backend is ready!");

        await testDatabaseConnection();
    });
}

// ======================================
// 14. EXPORT EXPRESS APPLICATION
// ======================================

module.exports = app;
