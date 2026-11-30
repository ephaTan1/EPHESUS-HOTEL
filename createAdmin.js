
// ==========================================
// EPHESUS HOTEL - CREATE ADMIN ACCOUNT
// ==========================================

const bcrypt = require("bcrypt");
const readline = require("readline");
const { db } = require("./config/db");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

// Ask questions in the terminal
function ask(question) {
    return new Promise(resolve => {
        rl.question(question, answer => {
            resolve(answer.trim());
        });
    });
}

// ==========================================
// CREATE ADMIN ACCOUNT
// ==========================================

async function createAdmin() {

    try {

        console.log("\n================================");
        console.log(" EPHESUS HOTEL - CREATE ADMIN");
        console.log("================================\n");

        const fullName = await ask("Administrator full name: ");

        const email = (
            await ask("Administrator email: ")
        ).toLowerCase();

        const phone = await ask("Phone number: ");

        const password = await ask("Administrator password: ");

        // Validate required fields
        if (!fullName || !email || !phone || !password) {
            throw new Error("All fields are required.");
        }

        if (password.length < 8) {
            throw new Error(
                "Password must contain at least 8 characters."
            );
        }

        // Check whether email already exists
        const [existingUsers] = await db.execute(
            "SELECT id FROM users WHERE email = ?",
            [email]
        );

        if (existingUsers.length > 0) {
            throw new Error(
                "This email is already registered."
            );
        }

        // Hash administrator password
        const passwordHash = await bcrypt.hash(password, 12);

        // Insert administrator into MySQL
        const [result] = await db.execute(
            `INSERT INTO users
            (
                full_name,
                email,
                phone,
                password_hash,
                role,
                is_over_18,
                accepted_terms
            )
            VALUES (?, ?, ?, ?, 'admin', 1, 1)`,
            [
                fullName,
                email,
                phone,
                passwordHash
            ]
        );

        // Display success message
        console.log("\n================================");
        console.log(" ADMIN ACCOUNT CREATED!");
        console.log("================================");

        console.log("Admin ID:", result.insertId);
        console.log("Admin Name:", fullName);
        console.log("Admin Email:", email);
        console.log("Admin Role: admin");

        console.log("\nAdministrator account created successfully!");

    } catch (error) {

        console.error("\nError:", error.message);

    } finally {

        rl.close();

        await db.end();

    }

}

// Run the function
createAdmin();
