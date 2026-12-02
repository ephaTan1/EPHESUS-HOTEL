const mysql = require("mysql2/promise");
require("dotenv").config();

const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 4000),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    ssl: process.env.DB_SSL === "true"
        ? { minVersion: "TLSv1.2" }
        : undefined,

    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0
});

async function testDatabaseConnection() {
    let connection;

    try {
        connection = await db.getConnection();
        console.log("MySQL database connected successfully!");
        return true;
    } catch (error) {
        console.error("MySQL connection failed:", error.message);
        return false;
    } finally {
        if (connection) connection.release();
    }
}

module.exports = {
    db,
    testDatabaseConnection
};