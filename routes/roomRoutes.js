
const express = require("express");
const router = express.Router();

const { db } = require("../config/db");

// ==========================================
// EPHESUS HOTEL - ROOM MANAGEMENT
// ==========================================

// GET ALL AVAILABLE HOTEL ROOMS

router.get("/", async (req, res) => {

    try {

        const [rooms] = await db.execute(`
            SELECT
                id,
                room_number,
                room_type,
                description,
                price_per_night,
                capacity,
                image_url,
                status
            FROM rooms
            WHERE status = 'available'
            ORDER BY price_per_night ASC
        `);

        res.status(200).json({
            success: true,
            count: rooms.length,
            rooms: rooms
        });

    } catch (error) {

        console.error("Room retrieval error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to retrieve hotel rooms."
        });

    }

});

module.exports = router;
