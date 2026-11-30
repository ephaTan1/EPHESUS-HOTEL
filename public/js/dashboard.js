
/* ==========================================
   EPHESUS HOTEL - CUSTOMER DASHBOARD
========================================== */

document.addEventListener("DOMContentLoaded", async () => {

    // ======================================
    // 1. GET CUSTOMER INFORMATION
    // ======================================

    const customerName = document.getElementById("customerName");
    const profileName = document.getElementById("profileName");
    const profileEmail = document.getElementById("profileEmail");
    const userAvatar = document.querySelector(".user-avatar");

    try {
        const response = await fetch("/api/auth/me", {
            method: "GET",
            credentials: "same-origin"
        });

        if (response.status === 401) {
            window.location.href = "/login.html";
            return;
        }

        const result = await response.json();

        if (!result.success) {
            throw new Error(result.message || "Unable to load customer information.");
        }

        const user = result.user;

        // Display the customer's real information
        if (customerName) {
            customerName.textContent = user.fullName;
        }

        if (profileName) {
            profileName.textContent = user.fullName;
        }

        if (profileEmail) {
            profileEmail.textContent = user.email;
        }

        // Generate customer initials
        if (userAvatar && user.fullName) {
            const initials = user.fullName
                .trim()
                .split(/\s+/)
                .map(word => word[0])
                .slice(0, 2)
                .join("")
                .toUpperCase();

            userAvatar.textContent = initials;
        }

    } catch (error) {
        console.error("Dashboard error:", error);
    }


    // ======================================
    // 2. CUSTOMER LOGOUT
    // ======================================

    const logoutButton = document.getElementById("logoutButton");

    if (logoutButton) {

        logoutButton.addEventListener("click", async () => {

            const confirmLogout = confirm(
                "Are you sure you want to log out?"
            );

            if (!confirmLogout) {
                return;
            }

            try {
                const response = await fetch("/api/auth/logout", {
                    method: "POST",
                    credentials: "same-origin"
                });

                const result = await response.json();

                if (result.success) {
                    window.location.href = "/login.html";
                } else {
                    alert(result.message || "Logout failed.");
                }

            } catch (error) {
                console.error("Logout error:", error);
                alert("Unable to log out. Please try again.");
            }

        });

    }

});
