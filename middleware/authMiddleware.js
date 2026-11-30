
// ==========================================
// EPHESUS HOTEL - AUTHENTICATION MIDDLEWARE
// ==========================================

// Check whether a user is logged in
function requireAuth(req, res, next) {

    if (!req.session || !req.session.user) {
        return res.redirect("/login.html");
    }

    next();
}


// ==========================================
// ADMINISTRATOR ACCESS PROTECTION
// ==========================================

function requireAdmin(req, res, next) {

    // Check whether the user is logged in
    if (!req.session || !req.session.user) {
        return res.redirect("/login.html");
    }

    // Check whether the logged-in user is an administrator
    if (req.session.user.role !== "admin") {
        return res.status(403).send(`
            <h1>403 - Access Denied</h1>
            <p>You are not authorized to access this page.</p>
            <a href="/dashboard.html">Return to Customer Dashboard</a>
        `);
    }

    // Administrator is authorized
    next();
}


// Export middleware functions
module.exports = {
    requireAuth,
    requireAdmin
};
