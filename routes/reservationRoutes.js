
// ==========================================
// EPHESUS HOTEL - RESERVATION BACKEND
// ==========================================

const express = require("express");
const router = express.Router();

const { db } = require("../config/db");

const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const { put, del } = require("@vercel/blob");

// ==========================================
// 1. PAYMENT SCREENSHOT UPLOAD CONFIGURATION
// ==========================================

const uploadDirectory = path.join(
    __dirname,
    "../uploads/payment-proofs"
);

const storage = multer.memoryStorage();

const fileFilter = (req, file, callback) => {

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.mimetype)) {
        return callback(
            new Error("Only JPG, PNG and WEBP images are allowed.")
        );
    }

    callback(null, true);
};

const upload = multer({

    storage: storage,

    fileFilter: fileFilter,

    limits: {
        fileSize: 4 * 1024 * 1024
    }

});

// ==========================================
// 2. CUSTOMER AUTHENTICATION
// ==========================================

function requireCustomer(req, res, next) {

    if (!req.session || !req.session.user) {
        return res.status(401).json({
            success: false,
            message: "Please log in before making a reservation."
        });
    }

    next();
}

// ==========================================
// 3. DELETE UPLOADED FILE WHEN NECESSARY
// ==========================================

async function removeUploadedFile(file) {

    if (!file || !file.path) {
        return;
    }

    try {

        await fs.promises.unlink(file.path);

    } catch (error) {

        if (error.code !== "ENOENT") {
            console.error(
                "Unable to remove uploaded screenshot:",
                error.message
            );
        }

    }

}

// ==========================================
// 4. GET THE LOGGED-IN CUSTOMER'S RESERVATIONS
// ==========================================

router.get("/my", async (req, res) => {

    try {

        if (!req.session || !req.session.user) {
            return res.status(401).json({
                success: false,
                message: "Please log in to view your reservations."
            });
        }

        const [reservations] = await db.execute(

            `SELECT
                r.id,
                r.room_id,
                rm.room_number,
                rm.room_type,
                r.check_in,
                r.check_out,
                r.guests,
                r.total_price,
                r.status,
                r.special_requests,
                r.payment_reference,
                r.payment_account_id,
                pa.account_type AS payment_account_type,
                pa.provider_name AS payment_provider_name,
                pa.account_holder AS payment_account_holder,
                pa.account_number AS payment_account_number,
                pa.branch_name AS payment_branch_name,
                r.payment_status,
                r.payment_rejection_reason,
                r.created_at
             FROM reservations r
             INNER JOIN rooms rm
                ON r.room_id = rm.id
             LEFT JOIN payment_accounts pa
                ON r.payment_account_id = pa.id
             WHERE r.user_id = ?
             ORDER BY r.created_at DESC`,

            [req.session.user.id]

        );

        return res.status(200).json({

            success: true,

            count: reservations.length,

            reservations: reservations

        });

    } catch (error) {

        console.error(
            "Customer reservations error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Unable to retrieve your reservations."

        });

    }

});

// ==========================================
// 5. CREATE A RESERVATION WITH PAYMENT PROOF
// ==========================================

router.post(

    "/",

    requireCustomer,

    (req, res, next) => {

        upload.single("paymentScreenshot")(
            req,
            res,
            (error) => {

                if (error) {

                    if (error instanceof multer.MulterError) {

                        if (error.code === "LIMIT_FILE_SIZE") {

                            return res.status(400).json({
                                success: false,
                                message: "Payment screenshot must not exceed 4 MB."
                            });

                        }

                        return res.status(400).json({
                            success: false,
                            message: error.message
                        });

                    }

                    return res.status(400).json({
                        success: false,
                        message: error.message
                    });

                }

                next();

            }
        );

    },

    async (req, res) => {

        let connection;
        let uploadedBlobPathname = null;

        try {

            // ======================================
            // 1. GET FORM INFORMATION
            // ======================================

            const {
                roomId,
                checkIn,
                checkOut,
                guests,
                specialRequests,
                paymentReference,
                paymentAccountId
            } = req.body;

            // ======================================
            // 2. CHECK REQUIRED FIELDS
            // ======================================

            if (
                !roomId ||
                !checkIn ||
                !checkOut ||
                !guests ||
                !paymentReference ||
                !paymentAccountId
            ) {

                await removeUploadedFile(req.file);

                return res.status(400).json({
                    success: false,
                    message: "Please complete all required reservation and payment fields, including your selected payment account."
                });

            }

            if (!req.file) {

                return res.status(400).json({
                    success: false,
                    message: "Please upload your payment screenshot."
                });

            }

            // ======================================
            // 3. VALIDATE ROOM, GUEST AND ACCOUNT IDs
            // ======================================

            const parsedRoomId = Number(roomId);
            const parsedGuests = Number(guests);
            const parsedPaymentAccountId = Number(paymentAccountId);

            if (
                !Number.isSafeInteger(parsedRoomId) ||
                parsedRoomId < 1 ||
                !Number.isSafeInteger(parsedGuests) ||
                parsedGuests < 1
            ) {

                await removeUploadedFile(req.file);

                return res.status(400).json({
                    success: false,
                    message: "Invalid room or guest information."
                });

            }

            if (
                !Number.isSafeInteger(parsedPaymentAccountId) ||
                parsedPaymentAccountId < 1
            ) {

                await removeUploadedFile(req.file);

                return res.status(400).json({
                    success: false,
                    message: "Please select a valid hotel payment account."
                });

            }

            // ======================================
            // 4. VALIDATE PAYMENT REFERENCE
            // ======================================

            const cleanPaymentReference =
                typeof paymentReference === "string"
                    ? paymentReference.trim()
                    : "";

            if (
                cleanPaymentReference.length < 4 ||
                cleanPaymentReference.length > 100
            ) {

                await removeUploadedFile(req.file);

                return res.status(400).json({
                    success: false,
                    message: "Transaction reference must contain between 4 and 100 characters."
                });

            }

            // ======================================
            // 5. VALIDATE DATES
            // ======================================

            const isValidDate = (date) =>

                typeof date === "string" &&
                /^\d{4}-\d{2}-\d{2}$/.test(date) &&
                !Number.isNaN(Date.parse(date)) &&
                new Date(date).toISOString().slice(0, 10) === date;

            if (
                !isValidDate(checkIn) ||
                !isValidDate(checkOut)
            ) {

                await removeUploadedFile(req.file);

                return res.status(400).json({
                    success: false,
                    message: "Please provide valid check-in and check-out dates."
                });

            }

            const today = new Date().toLocaleDateString(
                "en-CA",
                {
                    timeZone: "Africa/Addis_Ababa"
                }
            );

            if (checkIn < today) {

                await removeUploadedFile(req.file);

                return res.status(400).json({
                    success: false,
                    message: "Check-in date cannot be in the past."
                });

            }

            if (checkOut <= checkIn) {

                await removeUploadedFile(req.file);

                return res.status(400).json({
                    success: false,
                    message: "Check-out must be after check-in."
                });

            }

            // ======================================
            // 6. VALIDATE SPECIAL REQUESTS
            // ======================================

            if (
                specialRequests !== undefined &&
                (
                    typeof specialRequests !== "string" ||
                    specialRequests.length > 1000
                )
            ) {

                await removeUploadedFile(req.file);

                return res.status(400).json({
                    success: false,
                    message: "Special requests must not exceed 1000 characters."
                });

            }

            // ======================================
            // 7. START DATABASE TRANSACTION
            // ======================================

            connection = await db.getConnection();

            await connection.beginTransaction();

            // ======================================
            // 8. VALIDATE AND LOCK PAYMENT ACCOUNT
            // ======================================

            const [paymentAccounts] = await connection.execute(

                `SELECT
                    id,
                    account_type,
                    provider_name,
                    account_holder,
                    account_number,
                    branch_name,
                    is_active
                 FROM payment_accounts
                 WHERE id = ?
                 AND is_active = TRUE
                 FOR UPDATE`,

                [parsedPaymentAccountId]

            );

            if (paymentAccounts.length === 0) {

                await connection.rollback();

                await removeUploadedFile(req.file);

                return res.status(400).json({
                    success: false,
                    message: "The selected payment account is no longer available. Please choose an active account."
                });

            }

            const selectedPaymentAccount = paymentAccounts[0];

            // ======================================
            // 9. GET AND LOCK THE SELECTED ROOM
            // ======================================

            const [rooms] = await connection.execute(

                `SELECT
                    id,
                    room_number,
                    room_type,
                    price_per_night,
                    capacity,
                    status
                 FROM rooms
                 WHERE id = ?
                 FOR UPDATE`,

                [parsedRoomId]

            );

            if (rooms.length === 0) {

                await connection.rollback();

                await removeUploadedFile(req.file);

                return res.status(404).json({
                    success: false,
                    message: "The selected room does not exist."
                });

            }

            const room = rooms[0];

            // ======================================
            // 10. CHECK ROOM STATUS
            // ======================================

            if (room.status !== "available") {

                await connection.rollback();

                await removeUploadedFile(req.file);

                return res.status(400).json({
                    success: false,
                    message: "This room is currently unavailable."
                });

            }

            // ======================================
            // 11. CHECK ROOM CAPACITY
            // ======================================

            if (parsedGuests > room.capacity) {

                await connection.rollback();

                await removeUploadedFile(req.file);

                return res.status(400).json({
                    success: false,
                    message: `This room allows a maximum of ${room.capacity} guests.`
                });

            }

            // ======================================
            // 12. CHECK OVERLAPPING RESERVATIONS
            // ======================================

            const [conflicts] = await connection.execute(

                `SELECT id
                 FROM reservations
                 WHERE room_id = ?
                 AND status IN (
                    'pending',
                    'confirmed',
                    'checked_in'
                 )
                 AND check_in < ?
                 AND check_out > ?
                 LIMIT 1`,

                [
                    parsedRoomId,
                    checkOut,
                    checkIn
                ]

            );

            if (conflicts.length > 0) {

                await connection.rollback();

                await removeUploadedFile(req.file);

                return res.status(409).json({
                    success: false,
                    message: "This room is already reserved for some or all of those dates."
                });

            }

            // ======================================
            // 13. CALCULATE TOTAL PRICE
            // ======================================

            const startDate = new Date(
                `${checkIn}T00:00:00Z`
            );

            const endDate = new Date(
                `${checkOut}T00:00:00Z`
            );

            const millisecondsPerDay =
                24 * 60 * 60 * 1000;

            const numberOfNights = Math.round(
                (endDate - startDate) / millisecondsPerDay
            );

            if (
                numberOfNights < 1 ||
                numberOfNights > 365
            ) {

                await connection.rollback();

                await removeUploadedFile(req.file);

                return res.status(400).json({
                    success: false,
                    message: "Reservations must be between 1 and 365 nights."
                });

            }

            const pricePerNight = Number(
                room.price_per_night
            );

            const totalPrice = Number(
                (pricePerNight * numberOfNights).toFixed(2)
            );

            // ======================================
            // 14. UPLOAD PAYMENT SCREENSHOT TO PRIVATE VERCEL BLOB
            // ======================================

            const extensionMap = {
                "image/jpeg": ".jpg",
                "image/png": ".png",
                "image/webp": ".webp"
            };

            const fileExtension = extensionMap[req.file.mimetype];

            if (!fileExtension || !req.file.buffer) {
                throw new Error("The uploaded payment screenshot is invalid.");
            }

            const blobFilename =
                `payment-proofs/${crypto.randomUUID()}${fileExtension}`;

            const uploadedBlob = await put(
                blobFilename,
                req.file.buffer,
                {
                    access: "private",
                    contentType: req.file.mimetype,
                    addRandomSuffix: false
                }
            );

            uploadedBlobPathname = uploadedBlob.pathname;

            const screenshotPath = uploadedBlobPathname;

            // ======================================
            // 15. INSERT RESERVATION AND PAYMENT DATA
            // ======================================

            const [reservation] = await connection.execute(

                `INSERT INTO reservations
                (
                    user_id,
                    room_id,
                    check_in,
                    check_out,
                    guests,
                    total_price,
                    special_requests,
                    payment_reference,
                    payment_account_id,
                    payment_screenshot,
                    payment_status
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,

                [
                    req.session.user.id,
                    parsedRoomId,
                    checkIn,
                    checkOut,
                    parsedGuests,
                    totalPrice,
                    specialRequests?.trim() || null,
                    cleanPaymentReference,
                    parsedPaymentAccountId,
                    screenshotPath,
                    "submitted"
                ]

            );

            // ======================================
            // 16. COMMIT DATABASE TRANSACTION
            // ======================================

            await connection.commit();

            uploadedBlobPathname = null;

            // ======================================
            // 17. SEND SUCCESS RESPONSE
            // ======================================

            return res.status(201).json({

                success: true,

                message: "Your reservation and payment proof have been submitted. Please wait for administrator verification.",

                reservation: {

                    id: reservation.insertId,

                    roomNumber: room.room_number,

                    roomType: room.room_type,

                    checkIn,

                    checkOut,

                    guests: parsedGuests,

                    numberOfNights,

                    pricePerNight,

                    totalPrice,

                    status: "pending",

                    paymentReference: cleanPaymentReference,

                    paymentAccountId: parsedPaymentAccountId,

                    paymentAccount: {
                        type: selectedPaymentAccount.account_type,
                        provider: selectedPaymentAccount.provider_name,
                        accountHolder: selectedPaymentAccount.account_holder,
                        accountNumber: selectedPaymentAccount.account_number,
                        branchName: selectedPaymentAccount.branch_name
                    },

                    paymentStatus: "submitted"

                }

            });

        } catch (error) {

            if (connection) {

                try {
                    await connection.rollback();
                } catch (rollbackError) {
                    console.error(
                        "Rollback error:",
                        rollbackError.message
                    );
                }

            }

            await removeUploadedFile(req.file);

            if (uploadedBlobPathname) {
                try {
                    await del(uploadedBlobPathname, {
                        access: "private"
                    });
                } catch (blobDeleteError) {
                    console.error(
                        "Unable to clean up payment screenshot Blob:",
                        blobDeleteError.message
                    );
                }
            }

            // ======================================
            // DETAILED RESERVATION ERROR LOGGING
            // ======================================

            console.error("========== RESERVATION ERROR ==========");
            console.error("Message:", error.message);
            console.error("Code:", error.code);
            console.error("Errno:", error.errno);
            console.error("SQL State:", error.sqlState);
            console.error("SQL Message:", error.sqlMessage);
            console.error("Stack:", error.stack);
            console.error("========================================");

            return res.status(500).json({

                success: false,

                message: "Unable to complete your reservation. Please try again."

            });

        } finally {

            if (connection) {
                connection.release();
            }

        }

    }

);

// ==========================================
// 6. CANCEL CUSTOMER RESERVATION
// ==========================================

router.patch("/:id/cancel", async (req, res) => {

    try {

        if (!req.session || !req.session.user) {

            return res.status(401).json({
                success: false,
                message: "Please log in first."
            });

        }

        const reservationId = Number(req.params.id);

        if (
            !Number.isInteger(reservationId) ||
            reservationId < 1
        ) {

            return res.status(400).json({
                success: false,
                message: "Invalid reservation ID."
            });

        }

        const [result] = await db.execute(

            `UPDATE reservations
             SET status = 'cancelled'
             WHERE id = ?
             AND user_id = ?
             AND status = 'pending'`,

            [
                reservationId,
                req.session.user.id
            ]

        );

        if (result.affectedRows === 0) {

            return res.status(400).json({
                success: false,
                message: "Reservation not found or cannot be cancelled."
            });

        }

        return res.status(200).json({

            success: true,

            message: "Reservation cancelled successfully."

        });

    } catch (error) {

        console.error(
            "Reservation cancellation error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Unable to cancel reservation."

        });

    }

});

// ==========================================
// 7. PERMANENTLY DELETE ELIGIBLE HISTORY RECORD
// ==========================================

router.delete("/:id", async (req, res) => {

    let connection;
    let screenshotPath = null;

    try {

        if (!req.session || !req.session.user) {
            return res.status(401).json({
                success: false,
                message: "Please log in first."
            });
        }

        const reservationId = Number(req.params.id);

        if (
            !Number.isSafeInteger(reservationId) ||
            reservationId < 1
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid reservation ID."
            });
        }

        connection = await db.getConnection();

        await connection.beginTransaction();

        const [reservations] = await connection.execute(

            `SELECT
                id,
                status,
                payment_status,
                payment_screenshot
             FROM reservations
             WHERE id = ?
             AND user_id = ?
             FOR UPDATE`,

            [
                reservationId,
                req.session.user.id
            ]

        );

        if (reservations.length === 0) {

            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Reservation not found."
            });

        }

        const reservation = reservations[0];

        const eligiblePaymentStatuses = [
            "rejected",
            "not_submitted"
        ];

        if (
            reservation.status !== "cancelled" ||
            !eligiblePaymentStatuses.includes(
                reservation.payment_status
            )
        ) {

            await connection.rollback();

            return res.status(400).json({
                success: false,
                message:
                    "Only cancelled reservations with rejected or unsubmitted payments can be permanently deleted."
            });

        }

        screenshotPath = reservation.payment_screenshot;

        await connection.execute(

            `DELETE FROM reservations
             WHERE id = ?
             AND user_id = ?`,

            [
                reservationId,
                req.session.user.id
            ]

        );

        await connection.commit();

        // ======================================
        // DELETE PAYMENT SCREENSHOT SAFELY
        // ======================================

        if (screenshotPath) {

            try {

                const filename = path.basename(screenshotPath);

                const validFilename =
                    /^[a-f0-9-]+\.(jpg|jpeg|png|webp)$/i.test(filename);

                const isBlobPath =
                    screenshotPath === `payment-proofs/${filename}`;

                const isLegacyLocalPath =
                    screenshotPath ===
                    path.posix.join(
                        "uploads",
                        "payment-proofs",
                        filename
                    );

                if (validFilename && isBlobPath) {

                    await del(screenshotPath, {
                        access: "private"
                    });

                } else if (validFilename && isLegacyLocalPath) {

                    const absoluteFilePath = path.resolve(
                        __dirname,
                        "..",
                        screenshotPath
                    );

                    if (
                        path.dirname(absoluteFilePath) ===
                        path.resolve(uploadDirectory)
                    ) {
                        await fs.promises.unlink(absoluteFilePath);
                    }

                }

            } catch (fileError) {

                if (fileError.code !== "ENOENT") {
                    console.error(
                        "Payment screenshot deletion error:",
                        fileError.message
                    );
                }

            }

        }

        return res.status(200).json({

            success: true,

            message:
                "Reservation history record deleted successfully."

        });

    } catch (error) {

        if (connection) {

            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error(
                    "Deletion rollback error:",
                    rollbackError.message
                );
            }

        }

        console.error(
            "Reservation deletion error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Unable to delete this reservation."

        });

    } finally {

        if (connection) {
            connection.release();
        }

    }

});

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = router;
