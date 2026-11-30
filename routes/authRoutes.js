
const express = require("express");
const bcrypt = require("bcrypt");
const { db } = require("../config/db");

const router = express.Router();


// ==========================================
// 1. CUSTOMER REGISTRATION
// ==========================================

router.post("/register", async (req, res) => {

    try {

        const {
            fullName,
            email,
            phone,
            password,
            confirmPassword,
            isOver18,
            acceptedTerms
        } = req.body;

        // Check required fields
        if (!fullName || !email || !password || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all required fields."
            });
        }

        // Check password confirmation
        if (password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Passwords do not match."
            });
        }

        // Validate password length
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        // Check age and terms acceptance
        if (isOver18 !== true || acceptedTerms !== true) {
            return res.status(400).json({
                success: false,
                message: "You must confirm your age and accept the terms."
            });
        }

        // Check whether email already exists
        const [existingUsers] = await db.execute(
            "SELECT id FROM users WHERE email = ?",
            [email.trim().toLowerCase()]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                success: false,
                message: "This email is already registered."
            });
        }

        // Securely hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Save customer in MySQL
        await db.execute(
            `INSERT INTO users
            (full_name, email, phone, password_hash, role, is_over_18, accepted_terms)
            VALUES (?, ?, ?, ?, 'customer', ?, ?)`,
            [
                fullName.trim(),
                email.trim().toLowerCase(),
                phone || null,
                passwordHash,
                true,
                true
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Your EPHESUS HOTEL account has been created successfully!"
        });

    } catch (error) {

        console.error("Registration error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Registration failed. Please try again."
        });

    }

});


// ==========================================
// 2. CUSTOMER AND ADMINISTRATOR LOGIN
// ==========================================

router.post("/login", async (req, res) => {

    try {

        const { email, password } = req.body;

        // Check required fields
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please enter your email and password."
            });
        }

        // Find user in MySQL
        const [users] = await db.execute(
            `SELECT id, full_name, email, password_hash, role
             FROM users
             WHERE email = ?`,
            [email.trim().toLowerCase()]
        );

        // Check whether account exists
        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const user = users[0];

        // Compare entered password with hashed password
        const passwordMatches = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        // Regenerate session after successful authentication
        req.session.regenerate((error) => {

            if (error) {

                console.error("Session error:", error);

                return res.status(500).json({
                    success: false,
                    message: "Unable to create login session."
                });

            }

            // Store safe user information in session
            req.session.user = {
                id: user.id,
                fullName: user.full_name,
                email: user.email,
                role: user.role
            };

            // Save session
            req.session.save((saveError) => {

                if (saveError) {

                    console.error("Session save error:", saveError);

                    return res.status(500).json({
                        success: false,
                        message: "Unable to save login session."
                    });

                }

                // Redirect according to account role
                const redirectPage = user.role === "admin"
                    ? "/admin.html"
                    : "/dashboard.html";

                return res.status(200).json({
                    success: true,
                    message: "Login successful!",
                    redirect: redirectPage
                });

            });

        });

    } catch (error) {

        console.error("Login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Login failed. Please try again."
        });

    }

});


// ==========================================
// 3. GET LOGGED-IN USER INFORMATION
// ==========================================

router.get("/me", (req, res) => {

    if (!req.session || !req.session.user) {
        return res.status(401).json({
            success: false,
            message: "You are not logged in."
        });
    }

    return res.status(200).json({
        success: true,
        user: req.session.user
    });

});


// ==========================================
// 4. USER LOGOUT
// ==========================================

router.post("/logout", (req, res) => {

    if (!req.session) {
        return res.status(200).json({
            success: true,
            message: "Logged out successfully."
        });
    }

    req.session.destroy((error) => {

        if (error) {

            console.error("Logout error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to log out."
            });

        }

        res.clearCookie("connect.sid", {
            path: "/"
        });

        return res.status(200).json({
            success: true,
            message: "Logged out successfully."
        });

    });

});


module.exports = router;
