
// ==========================================
// EPHESUS HOTEL - ADMIN ROUTES
// ==========================================

const { Readable } = require("stream");
const { get } = require("@vercel/blob");
const bcrypt = require("bcrypt");
const express = require("express");
const path = require("path");
const fs = require("fs");

const router = express.Router();

const { db } = require("../config/db");
const { requireAdmin } = require("../middleware/authMiddleware");

// PRIVATE PAYMENT UPLOAD DIRECTORY
// Used only for older local screenshots.
const paymentUploadDirectory = path.resolve(
    __dirname,
    "../uploads/payment-proofs"
);


// ==========================================
// 1. ADMIN DASHBOARD STATISTICS
// ==========================================

router.get("/stats", requireAdmin, async (req, res) => {
    try {
        const [[reservationStats]] = await db.query(`
            SELECT COUNT(*) AS totalReservations
            FROM reservations
        `);

        const [[roomStats]] = await db.query(`
            SELECT COUNT(*) AS totalRooms
            FROM rooms
        `);

        const [[customerStats]] = await db.query(`
            SELECT COUNT(*) AS totalCustomers
            FROM users
            WHERE role = 'customer'
        `);

        const [[revenueStats]] = await db.query(`
            SELECT COALESCE(SUM(total_price), 0) AS totalRevenue
            FROM reservations
            WHERE status IN ('confirmed', 'checked_in', 'checked_out')
        `);

        res.json({
            success: true,
            totalReservations: reservationStats.totalReservations,
            totalRooms: roomStats.totalRooms,
            totalCustomers: customerStats.totalCustomers,
            totalRevenue: revenueStats.totalRevenue
        });

    } catch (error) {
        console.error("Admin statistics error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to load dashboard statistics."
        });
    }
});


// ==========================================
// 2. VIEW ALL RESERVATIONS
// INCLUDING SELECTED PAYMENT ACCOUNT DETAILS
// ==========================================

router.get("/reservations", requireAdmin, async (req, res) => {
    try {
        const [reservations] = await db.query(`
            SELECT
                reservations.id,
                reservations.user_id,
                reservations.room_id,
                reservations.check_in,
                reservations.check_out,
                reservations.guests,
                reservations.total_price,
                reservations.status,
                reservations.special_requests,
                reservations.created_at,

                -- PAYMENT INFORMATION
                reservations.payment_reference,
                reservations.payment_status,
                reservations.payment_rejection_reason,
                reservations.payment_account_id,

                -- SELECTED BANK OR WALLET DETAILS
                payment_accounts.account_type AS payment_account_type,
                payment_accounts.provider_name AS payment_provider_name,
                payment_accounts.account_holder AS payment_account_holder,
                payment_accounts.account_number AS payment_account_number,
                payment_accounts.branch_name AS payment_branch_name,

                CASE
                    WHEN reservations.payment_screenshot IS NOT NULL
                    AND reservations.payment_screenshot != ''
                    THEN 1
                    ELSE 0
                END AS has_payment_screenshot,

                -- CUSTOMER INFORMATION
                users.full_name,
                users.email,
                users.phone,

                -- ROOM INFORMATION
                rooms.room_number,
                rooms.room_type

            FROM reservations

            INNER JOIN users
                ON reservations.user_id = users.id

            INNER JOIN rooms
                ON reservations.room_id = rooms.id

            LEFT JOIN payment_accounts
                ON reservations.payment_account_id = payment_accounts.id

            ORDER BY reservations.created_at DESC
        `);

        res.json({
            success: true,
            reservations
        });

    } catch (error) {
        console.error("Admin reservations error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to load reservations."
        });
    }
});


// ==========================================
// 3. SECURE PAYMENT SCREENSHOT VIEWING
// PRIVATE VERCEL BLOB + LEGACY LOCAL FILES
// ==========================================

router.get(
    "/reservations/:id/payment-screenshot",
    requireAdmin,
    async (req, res) => {
        try {
            const reservationId = req.params.id;

            if (!/^\d+$/.test(reservationId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid reservation ID."
                });
            }

            const [reservations] = await db.query(`
                SELECT payment_screenshot
                FROM reservations
                WHERE id = ?
                LIMIT 1
            `, [reservationId]);

            if (reservations.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Reservation not found."
                });
            }

            const storedPath =
                reservations[0].payment_screenshot;

            if (!storedPath) {
                return res.status(404).json({
                    success: false,
                    message: "No payment screenshot was uploaded."
                });
            }

            // Only allow safe image filenames.
            const filename = path.basename(storedPath);

            const allowedFilename =
                /^[a-f0-9-]+\.(jpg|jpeg|png|webp)$/i;

            if (!allowedFilename.test(filename)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid payment screenshot file."
                });
            }

            const extension =
                path.extname(filename).toLowerCase();

            const contentTypes = {
                ".jpg": "image/jpeg",
                ".jpeg": "image/jpeg",
                ".png": "image/png",
                ".webp": "image/webp"
            };

            // Prevent browsers and proxies from caching
            // private customer payment screenshots.
            res.setHeader(
                "Cache-Control",
                "private, no-store, max-age=0"
            );

            res.setHeader("Pragma", "no-cache");

            res.setHeader(
                "X-Content-Type-Options",
                "nosniff"
            );

            // --------------------------------------
            // NEW PRIVATE VERCEL BLOB SCREENSHOTS
            // Expected path:
            // payment-proofs/<UUID>.<extension>
            // --------------------------------------

            const isBlobPath =
                storedPath === `payment-proofs/${filename}`;

            if (isBlobPath) {
                const blobResult = await get(storedPath, {
                    access: "private"
                });

                if (
                    !blobResult ||
                    blobResult.statusCode !== 200 ||
                    !blobResult.stream
                ) {
                    return res.status(404).json({
                        success: false,
                        message: "Payment screenshot file not found."
                    });
                }

                res.setHeader(
                    "Content-Type",
                    contentTypes[extension]
                );

                const nodeStream = Readable.fromWeb(
                    blobResult.stream
                );

                nodeStream.on("error", (streamError) => {
                    console.error(
                        "Payment screenshot stream error:",
                        streamError.message
                    );

                    if (!res.headersSent) {
                        res.status(500).end();
                    } else {
                        res.destroy(streamError);
                    }
                });

                return nodeStream.pipe(res);
            }

            // --------------------------------------
            // LEGACY LOCAL SCREENSHOTS
            // Expected path:
            // uploads/payment-proofs/<UUID>.<extension>
            // --------------------------------------

            const isLegacyLocalPath =
                storedPath === path.posix.join(
                    "uploads",
                    "payment-proofs",
                    filename
                );

            if (!isLegacyLocalPath) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid payment screenshot path."
                });
            }

            const screenshotPath = path.resolve(
                paymentUploadDirectory,
                filename
            );

            if (
                path.dirname(screenshotPath) !==
                paymentUploadDirectory
            ) {
                return res.status(403).json({
                    success: false,
                    message: "Access denied."
                });
            }

            let fileStats;

            try {
                fileStats = await fs.promises.stat(
                    screenshotPath
                );

            } catch (fileError) {
                if (fileError.code === "ENOENT") {
                    return res.status(404).json({
                        success: false,
                        message: "Payment screenshot file not found."
                    });
                }

                throw fileError;
            }

            if (!fileStats.isFile()) {
                return res.status(404).json({
                    success: false,
                    message: "Payment screenshot file not found."
                });
            }

            res.setHeader(
                "Content-Type",
                contentTypes[extension]
            );

            return res.sendFile(screenshotPath);

        } catch (error) {
            console.error(
                "Payment screenshot error:",
                error.message
            );

            if (!res.headersSent) {
                res.status(500).json({
                    success: false,
                    message: "Unable to open payment screenshot."
                });
            } else {
                res.destroy(error);
            }
        }
    }
);


// ==========================================
// 4. VERIFY CUSTOMER PAYMENT
// ==========================================

router.patch(
    "/reservations/:id/verify-payment",
    requireAdmin,
    async (req, res) => {

        let connection;

        try {
            const reservationId = req.params.id;

            if (!/^\d+$/.test(reservationId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid reservation ID."
                });
            }

            connection = await db.getConnection();

            await connection.beginTransaction();

            // Lock the reservation.
            const [reservations] = await connection.query(`
                SELECT
                    id,
                    room_id,
                    check_in,
                    check_out,
                    status,
                    payment_status,
                    payment_screenshot,
                    payment_reference
                FROM reservations
                WHERE id = ?
                FOR UPDATE
            `, [reservationId]);

            if (reservations.length === 0) {
                await connection.rollback();

                return res.status(404).json({
                    success: false,
                    message: "Reservation not found."
                });
            }

            const reservation = reservations[0];

            if (reservation.status !== "pending") {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "Only pending reservations can be verified."
                });
            }

            if (reservation.payment_status !== "submitted") {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "This payment is not awaiting verification."
                });
            }

            if (
                !reservation.payment_screenshot ||
                !reservation.payment_reference
            ) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "Payment reference or screenshot is missing."
                });
            }

            // Check that the room still exists and is available.
            const [rooms] = await connection.query(`
                SELECT id, status
                FROM rooms
                WHERE id = ?
                FOR UPDATE
            `, [reservation.room_id]);

            if (
                rooms.length === 0 ||
                rooms[0].status !== "available"
            ) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "The room is no longer available."
                });
            }

            // Check for overlapping active reservations.
            const [conflicts] = await connection.query(`
                SELECT id
                FROM reservations
                WHERE room_id = ?
                AND id != ?
                AND status IN (
                    'pending',
                    'confirmed',
                    'checked_in'
                )
                AND check_in < ?
                AND check_out > ?
                LIMIT 1
            `, [
                reservation.room_id,
                reservationId,
                reservation.check_out,
                reservation.check_in
            ]);

            if (conflicts.length > 0) {
                await connection.rollback();

                return res.status(409).json({
                    success: false,
                    message: "Another active reservation overlaps these dates. Payment cannot be verified for this booking."
                });
            }

            // Record verification and confirm the reservation.
            await connection.query(`
                UPDATE reservations
                SET
                    payment_status = 'verified',
                    payment_verified_by = ?,
                    payment_verified_at = NOW(),
                    payment_rejection_reason = NULL,
                    status = 'confirmed'
                WHERE id = ?
            `, [
                req.session.user.id,
                reservationId
            ]);

            await connection.commit();

            res.json({
                success: true,
                message: "Payment verified and reservation confirmed successfully."
            });

        } catch (error) {
            if (connection) {
                await connection.rollback();
            }

            console.error(
                "Payment verification error:",
                error.message
            );

            res.status(500).json({
                success: false,
                message: "Unable to verify payment."
            });

        } finally {
            if (connection) {
                connection.release();
            }
        }
    }
);


// ==========================================
// 5. REJECT CUSTOMER PAYMENT
// ==========================================

router.patch(
    "/reservations/:id/reject-payment",
    requireAdmin,
    async (req, res) => {

        let connection;

        try {
            const reservationId = req.params.id;

            const reason = String(
                req.body.reason || ""
            ).trim();

            if (!/^\d+$/.test(reservationId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid reservation ID."
                });
            }

            if (reason.length < 5 || reason.length > 1000) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a rejection reason between 5 and 1000 characters."
                });
            }

            connection = await db.getConnection();

            await connection.beginTransaction();

            const [reservations] = await connection.query(`
                SELECT id, status, payment_status
                FROM reservations
                WHERE id = ?
                FOR UPDATE
            `, [reservationId]);

            if (reservations.length === 0) {
                await connection.rollback();

                return res.status(404).json({
                    success: false,
                    message: "Reservation not found."
                });
            }

            const reservation = reservations[0];

            if (
                reservation.status !== "pending" ||
                reservation.payment_status !== "submitted"
            ) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "This payment cannot be rejected because it is not awaiting verification."
                });
            }

            await connection.query(`
                UPDATE reservations
                SET
                    payment_status = 'rejected',
                    payment_rejection_reason = ?,
                    status = 'cancelled'
                WHERE id = ?
            `, [
                reason,
                reservationId
            ]);

            await connection.commit();

            res.json({
                success: true,
                message: "Payment rejected and reservation cancelled."
            });

        } catch (error) {
            if (connection) {
                await connection.rollback();
            }

            console.error(
                "Payment rejection error:",
                error.message
            );

            res.status(500).json({
                success: false,
                message: "Unable to reject payment."
            });

        } finally {
            if (connection) {
                connection.release();
            }
        }
    }
);


// ==========================================
// 6. CONFIRM RESERVATION
// ==========================================

router.patch(
    "/reservations/:id/confirm",
    requireAdmin,
    async (req, res) => {
        try {
            const reservationId = req.params.id;

            const [reservations] = await db.query(`
                SELECT status, payment_status
                FROM reservations
                WHERE id = ?
            `, [reservationId]);

            if (reservations.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Reservation not found."
                });
            }

            if (reservations[0].payment_status !== "verified") {
                return res.status(400).json({
                    success: false,
                    message: "Please verify the customer's payment before confirming this reservation."
                });
            }

            if (reservations[0].status !== "pending") {
                return res.status(400).json({
                    success: false,
                    message: "This reservation cannot be confirmed."
                });
            }

            res.json({
                success: true,
                message: "Payment has already been verified and the reservation is confirmed."
            });

        } catch (error) {
            console.error("Confirm reservation error:", error.message);

            res.status(500).json({
                success: false,
                message: "Unable to confirm reservation."
            });
        }
    }
);


// ==========================================
// 7. CANCEL RESERVATION
// ==========================================

router.patch("/reservations/:id/cancel", requireAdmin, async (req, res) => {
    try {
        const reservationId = req.params.id;

        const [result] = await db.query(`
            UPDATE reservations
            SET status = 'cancelled'
            WHERE id = ?
            AND status IN ('pending', 'confirmed')
        `, [reservationId]);

        if (result.affectedRows === 0) {
            return res.status(400).json({
                success: false,
                message: "Reservation not found or cannot be cancelled."
            });
        }

        res.json({
            success: true,
            message: "Reservation cancelled successfully."
        });

    } catch (error) {
        console.error("Cancel reservation error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to cancel reservation."
        });
    }
});


// ==========================================
// 8. ADMIN CUSTOMER MANAGEMENT
// ==========================================

router.get("/customers", requireAdmin, async (req, res) => {
    try {
        const [customers] = await db.query(`
            SELECT
                id,
                full_name,
                email,
                phone,
                created_at
            FROM users
            WHERE role = 'customer'
            ORDER BY created_at DESC
        `);

        res.json({
            success: true,
            customers
        });

    } catch (error) {
        console.error("Admin customers error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to load customer records."
        });
    }
});


// ==========================================
// 9. VIEW ALL ROOMS
// ==========================================

router.get("/rooms", requireAdmin, async (req, res) => {
    try {
        const [rooms] = await db.query(`
            SELECT
                id,
                room_number,
                room_type,
                price_per_night,
                image_url,
                description,
                capacity,
                status,
                created_at
            FROM rooms
            ORDER BY room_number ASC
        `);

        res.json({
            success: true,
            rooms
        });

    } catch (error) {
        console.error("Admin rooms error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to load rooms."
        });
    }
});


// ==========================================
// 10. ADD NEW ROOM
// ==========================================

router.post("/rooms", requireAdmin, async (req, res) => {
    try {
        const {
            room_number,
            room_type,
            price_per_night,
            capacity,
            image_url,
            description
        } = req.body;

        if (
            !room_number ||
            !room_type ||
            price_per_night === undefined ||
            price_per_night === "" ||
            capacity === undefined ||
            capacity === ""
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required room information."
            });
        }

        const price = Number(price_per_night);
        const roomCapacity = Number(capacity);

        if (!Number.isFinite(price) || price <= 0) {
            return res.status(400).json({
                success: false,
                message: "Room price must be greater than zero."
            });
        }

        if (!Number.isInteger(roomCapacity) || roomCapacity < 1) {
            return res.status(400).json({
                success: false,
                message: "Room capacity must be at least one."
            });
        }

        const [result] = await db.query(`
            INSERT INTO rooms (
                room_number,
                room_type,
                price_per_night,
                capacity,
                image_url,
                description,
                status
            )
            VALUES (?, ?, ?, ?, ?, ?, 'available')
        `, [
            room_number.trim(),
            room_type.trim(),
            price,
            roomCapacity,
            image_url || null,
            description || null
        ]);

        res.status(201).json({
            success: true,
            message: "Room added successfully.",
            roomId: result.insertId
        });

    } catch (error) {
        console.error("Add room error:", error.message);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "This room number already exists."
            });
        }

        res.status(500).json({
            success: false,
            message: "Unable to add room."
        });
    }
});


// ==========================================
// 11. UPDATE ROOM INFORMATION
// ==========================================

router.put("/rooms/:id", requireAdmin, async (req, res) => {
    try {
        const roomId = req.params.id;

        const {
            room_number,
            room_type,
            price_per_night,
            capacity,
            image_url,
            description
        } = req.body;

        if (
            !room_number ||
            !room_type ||
            price_per_night === undefined ||
            price_per_night === "" ||
            capacity === undefined ||
            capacity === ""
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required room information."
            });
        }

        const price = Number(price_per_night);
        const roomCapacity = Number(capacity);

        if (!Number.isFinite(price) || price <= 0) {
            return res.status(400).json({
                success: false,
                message: "Room price must be greater than zero."
            });
        }

        if (!Number.isInteger(roomCapacity) || roomCapacity < 1) {
            return res.status(400).json({
                success: false,
                message: "Room capacity must be at least one."
            });
        }

        const [result] = await db.query(`
            UPDATE rooms
            SET
                room_number = ?,
                room_type = ?,
                price_per_night = ?,
                capacity = ?,
                image_url = ?,
                description = ?
            WHERE id = ?
        `, [
            room_number.trim(),
            room_type.trim(),
            price,
            roomCapacity,
            image_url || null,
            description || null,
            roomId
        ]);

        if (result.affectedRows === 0) {
            const [existingRoom] = await db.query(
                "SELECT id FROM rooms WHERE id = ?",
                [roomId]
            );

            if (existingRoom.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Room not found."
                });
            }
        }

        res.json({
            success: true,
            message: "Room updated successfully."
        });

    } catch (error) {
        console.error("Update room error:", error.message);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "That room number is already being used."
            });
        }

        res.status(500).json({
            success: false,
            message: "Unable to update room."
        });
    }
});


// ==========================================
// 12. CHANGE ROOM AVAILABILITY
// ==========================================

router.patch("/rooms/:id/status", requireAdmin, async (req, res) => {
    try {
        const roomId = req.params.id;
        const { status } = req.body;

        if (!["available", "maintenance"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid room status."
            });
        }

        const [result] = await db.query(`
            UPDATE rooms
            SET status = ?
            WHERE id = ?
        `, [status, roomId]);

        if (result.affectedRows === 0) {
            const [existingRoom] = await db.query(
                "SELECT id FROM rooms WHERE id = ?",
                [roomId]
            );

            if (existingRoom.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Room not found."
                });
            }
        }

        res.json({
            success: true,
            message: "Room status updated successfully."
        });

    } catch (error) {
        console.error("Room status error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to update room status."
        });
    }
});


// ==========================================
// 13. DELETE ROOM
// ==========================================

router.delete("/rooms/:id", requireAdmin, async (req, res) => {
    try {
        const roomId = req.params.id;

        const [existingRoom] = await db.query(
            "SELECT id FROM rooms WHERE id = ?",
            [roomId]
        );

        if (existingRoom.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Room not found."
            });
        }

        const [[reservationCount]] = await db.query(`
            SELECT COUNT(*) AS total
            FROM reservations
            WHERE room_id = ?
        `, [roomId]);

        if (reservationCount.total > 0) {
            return res.status(400).json({
                success: false,
                message: "This room has reservation history and cannot be deleted. You can set it to maintenance instead."
            });
        }

        await db.query(
            "DELETE FROM rooms WHERE id = ?",
            [roomId]
        );

        res.json({
            success: true,
            message: "Room deleted successfully."
        });

    } catch (error) {
        console.error("Delete room error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to delete room."
        });
    }
});


// ==========================================
// 14. ADMIN REPORTS
// ==========================================

router.get("/reports", requireAdmin, async (req, res) => {
    try {
        const [[summary]] = await db.query(`
            SELECT
                COUNT(*) AS totalReservations,

                COALESCE(SUM(status = 'confirmed'), 0)
                    AS confirmedReservations,

                COALESCE(SUM(status = 'pending'), 0)
                    AS pendingReservations,

                COALESCE(SUM(status = 'cancelled'), 0)
                    AS cancelledReservations,

                COALESCE(SUM(status = 'checked_in'), 0)
                    AS checkedInReservations,

                COALESCE(SUM(status = 'checked_out'), 0)
                    AS checkedOutReservations,

                COALESCE(
                    SUM(
                        CASE
                            WHEN status IN (
                                'confirmed',
                                'checked_in',
                                'checked_out'
                            )
                            THEN total_price
                            ELSE 0
                        END
                    ), 0
                ) AS totalRevenue

            FROM reservations
        `);

        const [monthlyBookings] = await db.query(`
            SELECT
                DATE_FORMAT(created_at, '%Y-%m') AS month,
                COUNT(*) AS totalBookings,

                COALESCE(
                    SUM(
                        CASE
                            WHEN status IN (
                                'confirmed',
                                'checked_in',
                                'checked_out'
                            )
                            THEN total_price
                            ELSE 0
                        END
                    ), 0
                ) AS revenue

            FROM reservations

            WHERE created_at >= DATE_SUB(
                CURDATE(),
                INTERVAL 5 MONTH
            )

            GROUP BY DATE_FORMAT(created_at, '%Y-%m')

            ORDER BY month ASC
        `);

        const [popularRooms] = await db.query(`
            SELECT
                rooms.id,
                rooms.room_number,
                rooms.room_type,
                COUNT(reservations.id) AS totalBookings,

                COALESCE(
                    SUM(
                        CASE
                            WHEN reservations.status IN (
                                'confirmed',
                                'checked_in',
                                'checked_out'
                            )
                            THEN reservations.total_price
                            ELSE 0
                        END
                    ), 0
                ) AS totalRevenue

            FROM rooms

            INNER JOIN reservations
                ON rooms.id = reservations.room_id

            GROUP BY
                rooms.id,
                rooms.room_number,
                rooms.room_type

            ORDER BY totalBookings DESC

            LIMIT 5
        `);

        const [reservationStatuses] = await db.query(`
            SELECT status, COUNT(*) AS total
            FROM reservations
            GROUP BY status
            ORDER BY total DESC
        `);

        res.json({
            success: true,
            summary,
            monthlyBookings,
            popularRooms,
            reservationStatuses
        });

    } catch (error) {
        console.error("Admin reports error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to generate reports."
        });
    }
});


// ==========================================
// 15. GET ADMINISTRATOR PROFILE
// ==========================================

router.get("/profile", requireAdmin, async (req, res) => {
    try {
        const adminId = req.session.user.id;

        const [admins] = await db.query(`
            SELECT id, full_name, email
            FROM users
            WHERE id = ? AND role = 'admin'
            LIMIT 1
        `, [adminId]);

        if (admins.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Administrator account not found."
            });
        }

        res.json({
            success: true,
            admin: admins[0]
        });

    } catch (error) {
        console.error("Get admin profile error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to load administrator profile."
        });
    }
});


// ==========================================
// 16. UPDATE ADMINISTRATOR PROFILE
// ==========================================

router.put("/profile", requireAdmin, async (req, res) => {
    try {
        const adminId = req.session.user.id;

        const fullName = String(
            req.body.full_name || ""
        ).trim();

        const email = String(
            req.body.email || ""
        ).trim().toLowerCase();

        if (!fullName || !email) {
            return res.status(400).json({
                success: false,
                message: "Full name and email are required."
            });
        }

        if (fullName.length < 2 || fullName.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Full name must contain between 2 and 100 characters."
            });
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address."
            });
        }

        const [existingUsers] = await db.query(`
            SELECT id
            FROM users
            WHERE email = ? AND id != ?
            LIMIT 1
        `, [email, adminId]);

        if (existingUsers.length > 0) {
            return res.status(409).json({
                success: false,
                message: "This email address is already being used."
            });
        }

        const [result] = await db.query(`
            UPDATE users
            SET full_name = ?, email = ?
            WHERE id = ? AND role = 'admin'
        `, [fullName, email, adminId]);

        if (result.affectedRows === 0) {
            const [admins] = await db.query(
                "SELECT id FROM users WHERE id = ? AND role = 'admin'",
                [adminId]
            );

            if (admins.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Administrator account not found."
                });
            }
        }

        req.session.user.fullName = fullName;
        req.session.user.email = email;

        res.json({
            success: true,
            message: "Administrator profile updated successfully.",
            admin: {
                id: adminId,
                full_name: fullName,
                email
            }
        });

    } catch (error) {
        console.error("Update admin profile error:", error.message);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "This email address is already being used."
            });
        }

        res.status(500).json({
            success: false,
            message: "Unable to update administrator profile."
        });
    }
});


// ==========================================
// 17. ADMIN - CHANGE PASSWORD
// ==========================================

router.put("/change-password", requireAdmin, async (req, res) => {
    try {
        const adminId = req.session.user.id;

        const {
            current_password,
            new_password
        } = req.body;

        if (!current_password || !new_password) {
            return res.status(400).json({
                success: false,
                message: "Please provide your current and new passwords."
            });
        }

        if (new_password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Your new password must contain at least 8 characters."
            });
        }

        const [admins] = await db.execute(`
            SELECT password_hash
            FROM users
            WHERE id = ? AND role = 'admin'
            LIMIT 1
        `, [adminId]);

        if (admins.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Administrator account not found."
            });
        }

        const passwordMatches = await bcrypt.compare(
            current_password,
            admins[0].password_hash
        );

        if (!passwordMatches) {
            return res.status(400).json({
                success: false,
                message: "Your current password is incorrect."
            });
        }

        const hashedPassword = await bcrypt.hash(
            new_password,
            12
        );

        await db.execute(`
            UPDATE users
            SET password_hash = ?
            WHERE id = ? AND role = 'admin'
        `, [hashedPassword, adminId]);

        res.json({
            success: true,
            message: "Your password has been changed successfully!"
        });

    } catch (error) {
        console.error("Admin password change error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to change your password. Please try again."
        });
    }
});


// ==========================================
// 18. HOTEL INFORMATION SETTINGS
// ==========================================

// GET HOTEL INFORMATION

router.get("/hotel-settings", requireAdmin, async (req, res) => {
    try {
        const [settings] = await db.execute(`
            SELECT *
            FROM hotel_settings
            ORDER BY id ASC
            LIMIT 1
        `);

        if (settings.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Hotel settings not found."
            });
        }

        res.json({
            success: true,
            settings: settings[0]
        });

    } catch (error) {
        console.error("Get hotel settings error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load hotel information."
        });
    }
});


// UPDATE HOTEL INFORMATION

router.put("/hotel-settings", requireAdmin, async (req, res) => {
    try {
        const {
            hotel_name,
            hotel_email,
            hotel_phone,
            hotel_location
        } = req.body;

        if (!hotel_name || !hotel_name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Hotel name is required."
            });
        }

        const [settings] = await db.execute(`
            SELECT id
            FROM hotel_settings
            ORDER BY id ASC
            LIMIT 1
        `);

        if (settings.length === 0) {
            await db.execute(`
                INSERT INTO hotel_settings (
                    hotel_name,
                    hotel_email,
                    hotel_phone,
                    hotel_location
                )
                VALUES (?, ?, ?, ?)
            `, [
                hotel_name.trim(),
                hotel_email || "",
                hotel_phone || "",
                hotel_location || ""
            ]);

        } else {
            await db.execute(`
                UPDATE hotel_settings
                SET
                    hotel_name = ?,
                    hotel_email = ?,
                    hotel_phone = ?,
                    hotel_location = ?
                WHERE id = ?
            `, [
                hotel_name.trim(),
                hotel_email || "",
                hotel_phone || "",
                hotel_location || "",
                settings[0].id
            ]);
        }

        res.json({
            success: true,
            message: "Hotel information updated successfully!"
        });

    } catch (error) {
        console.error("Update hotel settings error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update hotel information."
        });
    }
});


// ==========================================
// 19. PUBLIC HOTEL INFORMATION
// ==========================================

router.get("/public-hotel-settings", async (req, res) => {
    try {
        const [settings] = await db.execute(`
            SELECT
                hotel_name,
                hotel_email,
                hotel_phone,
                hotel_location
            FROM hotel_settings
            ORDER BY id ASC
            LIMIT 1
        `);

        if (settings.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Hotel information not found."
            });
        }

        res.json({
            success: true,
            settings: settings[0]
        });

    } catch (error) {
        console.error("Public hotel information error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load hotel information."
        });
    }
});


// ==========================================
// 20. ADMIN PAYMENT ACCOUNT MANAGEMENT
// ==========================================


// GET ALL PAYMENT ACCOUNTS

router.get("/payment-accounts", requireAdmin, async (req, res) => {
    try {
        const [accounts] = await db.query(`
            SELECT
                id,
                account_type,
                provider_name,
                account_holder,
                account_number,
                branch_name,
                is_active,
                created_at,
                updated_at
            FROM payment_accounts
            ORDER BY account_type ASC, created_at DESC
        `);

        res.json({
            success: true,
            accounts
        });

    } catch (error) {
        console.error("Get payment accounts error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to load payment accounts."
        });
    }
});


// ADD NEW BANK OR WALLET ACCOUNT

router.post("/payment-accounts", requireAdmin, async (req, res) => {
    try {
        const {
            account_type,
            provider_name,
            account_holder,
            account_number,
            branch_name
        } = req.body;

        const type = String(account_type || "").trim().toLowerCase();
        const provider = String(provider_name || "").trim();
        const holder = String(account_holder || "").trim();
        const number = String(account_number || "").trim();
        const branch = String(branch_name || "").trim();

        if (!["bank", "wallet"].includes(type)) {
            return res.status(400).json({
                success: false,
                message: "Account type must be bank or wallet."
            });
        }

        if (!provider || !holder || !number) {
            return res.status(400).json({
                success: false,
                message: "Provider, account holder, and account number are required."
            });
        }

        if (
            provider.length > 100 ||
            holder.length > 150 ||
            number.length > 100 ||
            branch.length > 150
        ) {
            return res.status(400).json({
                success: false,
                message: "One or more account details are too long."
            });
        }

        const [result] = await db.query(`
            INSERT INTO payment_accounts (
                account_type,
                provider_name,
                account_holder,
                account_number,
                branch_name,
                is_active
            )
            VALUES (?, ?, ?, ?, ?, TRUE)
        `, [
            type,
            provider,
            holder,
            number,
            branch || null
        ]);

        res.status(201).json({
            success: true,
            message: "Payment account added successfully.",
            accountId: result.insertId
        });

    } catch (error) {
        console.error("Add payment account error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to add payment account."
        });
    }
});


// UPDATE PAYMENT ACCOUNT DETAILS

router.put("/payment-accounts/:id", requireAdmin, async (req, res) => {
    try {
        const accountId = req.params.id;

        if (!/^\d+$/.test(accountId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment account ID."
            });
        }

        const {
            account_type,
            provider_name,
            account_holder,
            account_number,
            branch_name
        } = req.body;

        const type = String(account_type || "").trim().toLowerCase();
        const provider = String(provider_name || "").trim();
        const holder = String(account_holder || "").trim();
        const number = String(account_number || "").trim();
        const branch = String(branch_name || "").trim();

        if (!["bank", "wallet"].includes(type)) {
            return res.status(400).json({
                success: false,
                message: "Account type must be bank or wallet."
            });
        }

        if (!provider || !holder || !number) {
            return res.status(400).json({
                success: false,
                message: "Provider, account holder, and account number are required."
            });
        }

        if (
            provider.length > 100 ||
            holder.length > 150 ||
            number.length > 100 ||
            branch.length > 150
        ) {
            return res.status(400).json({
                success: false,
                message: "One or more account details are too long."
            });
        }

        const [result] = await db.query(`
            UPDATE payment_accounts
            SET
                account_type = ?,
                provider_name = ?,
                account_holder = ?,
                account_number = ?,
                branch_name = ?
            WHERE id = ?
        `, [
            type,
            provider,
            holder,
            number,
            branch || null,
            accountId
        ]);

        if (result.affectedRows === 0) {
            const [existing] = await db.query(
                "SELECT id FROM payment_accounts WHERE id = ?",
                [accountId]
            );

            if (existing.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Payment account not found."
                });
            }
        }

        res.json({
            success: true,
            message: "Payment account updated successfully."
        });

    } catch (error) {
        console.error("Update payment account error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to update payment account."
        });
    }
});


// ACTIVATE OR DEACTIVATE PAYMENT ACCOUNT

router.patch(
    "/payment-accounts/:id/status",
    requireAdmin,
    async (req, res) => {
        try {
            const accountId = req.params.id;
            const { is_active } = req.body;

            if (!/^\d+$/.test(accountId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid payment account ID."
                });
            }

            if (typeof is_active !== "boolean") {
                return res.status(400).json({
                    success: false,
                    message: "Account status must be true or false."
                });
            }

            const [result] = await db.query(`
                UPDATE payment_accounts
                SET is_active = ?
                WHERE id = ?
            `, [is_active, accountId]);

            if (result.affectedRows === 0) {
                const [existing] = await db.query(
                    "SELECT id FROM payment_accounts WHERE id = ?",
                    [accountId]
                );

                if (existing.length === 0) {
                    return res.status(404).json({
                        success: false,
                        message: "Payment account not found."
                    });
                }
            }

            res.json({
                success: true,
                message: is_active
                    ? "Payment account activated successfully."
                    : "Payment account deactivated successfully."
            });

        } catch (error) {
            console.error("Payment account status error:", error.message);

            res.status(500).json({
                success: false,
                message: "Unable to update payment account status."
            });
        }
    }
);


// DELETE PAYMENT ACCOUNT

router.delete(
    "/payment-accounts/:id",
    requireAdmin,
    async (req, res) => {
        try {
            const accountId = req.params.id;

            if (!/^\d+$/.test(accountId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid payment account ID."
                });
            }

            const [result] = await db.query(`
                DELETE FROM payment_accounts
                WHERE id = ?
            `, [accountId]);

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Payment account not found."
                });
            }

            res.json({
                success: true,
                message: "Payment account deleted successfully."
            });

        } catch (error) {
            console.error("Delete payment account error:", error.message);

            res.status(500).json({
                success: false,
                message: "Unable to delete payment account."
            });
        }
    }
);


// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = router;
