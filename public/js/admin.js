
// ==========================================
// EPHESUS HOTEL - ADMIN DASHBOARD JAVASCRIPT
// COMPLETE UPDATED VERSION
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // 1. ELEMENTS
    // ==========================================

    const reservationsTableBody =
        document.getElementById("reservationsTableBody");

    const refreshButton =
        document.getElementById("refreshReservations");

    const logoutButton =
        document.getElementById("adminLogout");

    const reservationMessage =
        document.getElementById("reservationMessage");

    const roomForm =
        document.getElementById("adminRoomForm");

    const refreshRoomsButton =
        document.getElementById("refreshRooms");

    const roomMessage =
        document.getElementById("roomMessage");

    const adminRoomsContainer =
        document.getElementById("adminRoomsContainer");

    const customersTableBody =
        document.getElementById("customersTableBody");

    const customerSearch =
        document.getElementById("customerSearch");

    const refreshCustomersButton =
        document.getElementById("refreshCustomers");

    const customerCount =
        document.getElementById("customerCount");

    const reportMessage =
        document.getElementById("reportMessage");

    const printReportButton =
        document.getElementById("printReport");

    let allAdminCustomers = [];
    let monthlyBookingsChart = null;

    // ==========================================
    // 2. PAYMENT VERIFICATION ELEMENTS
    // ==========================================

    const paymentModal =
        document.getElementById("paymentModal");

    const closePaymentModal =
        document.getElementById("closePaymentModal");

    const paymentReservationId =
        document.getElementById("paymentReservationId");

    const paymentCustomerName =
        document.getElementById("paymentCustomerName");

    const paymentRoomNumber =
        document.getElementById("paymentRoomNumber");

    const paymentTotalAmount =
        document.getElementById("paymentTotalAmount");

    const paymentTransactionReference =
        document.getElementById("paymentTransactionReference");

    const paymentCurrentStatus =
        document.getElementById("paymentCurrentStatus");

    // CUSTOMER'S SELECTED PAYMENT ACCOUNT DETAILS

    const paymentSelectedAccountType =
        document.getElementById("paymentSelectedAccountType");

    const paymentSelectedProviderName =
        document.getElementById("paymentSelectedProviderName");

    const paymentSelectedAccountHolder =
        document.getElementById("paymentSelectedAccountHolder");

    const paymentSelectedAccountNumber =
        document.getElementById("paymentSelectedAccountNumber");

    const paymentSelectedBranchName =
        document.getElementById("paymentSelectedBranchName");

    const paymentScreenshotMessage =
        document.getElementById("paymentScreenshotMessage");

    const paymentScreenshotImage =
        document.getElementById("paymentScreenshotImage");

    const openPaymentScreenshot =
        document.getElementById("openPaymentScreenshot");

    const paymentRejectionReasonContainer =
        document.getElementById("paymentRejectionReasonContainer");

    const paymentRejectionReason =
        document.getElementById("paymentRejectionReason");

    const paymentModalMessage =
        document.getElementById("paymentModalMessage");

    const verifyPaymentButton =
        document.getElementById("verifyPaymentButton");

    const showRejectPaymentButton =
        document.getElementById("showRejectPaymentButton");

    const confirmRejectPaymentButton =
        document.getElementById("confirmRejectPaymentButton");

    let currentPaymentReservationId = null;
    let currentPaymentScreenshotUrl = null;
    let paymentRequestNumber = 0;

    // ==========================================
    // 3. PAYMENT ACCOUNT MANAGEMENT ELEMENTS
    // ==========================================

    const paymentAccountForm =
        document.getElementById("paymentAccountForm");

    const paymentAccountId =
        document.getElementById("paymentAccountId");

    const paymentAccountType =
        document.getElementById("paymentAccountType");

    const paymentProviderName =
        document.getElementById("paymentProviderName");

    const paymentAccountHolder =
        document.getElementById("paymentAccountHolder");

    const paymentAccountNumber =
        document.getElementById("paymentAccountNumber");

    const paymentBranchName =
        document.getElementById("paymentBranchName");

    const savePaymentAccountButton =
        document.getElementById("savePaymentAccountButton");

    const cancelPaymentAccountEdit =
        document.getElementById("cancelPaymentAccountEdit");

    const paymentAccountFormMessage =
        document.getElementById("paymentAccountFormMessage");

    const bankAccountsContainer =
        document.getElementById("bankAccountsContainer");

    const walletAccountsContainer =
        document.getElementById("walletAccountsContainer");

    const refreshPaymentAccounts =
        document.getElementById("refreshPaymentAccounts");

    const paymentAccountsMessage =
        document.getElementById("paymentAccountsMessage");

    let allPaymentAccounts = [];

    // ==========================================
    // 4. GENERAL HELPER FUNCTIONS
    // ==========================================

    function escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, character => {

            const characters = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return characters[character];
        });
    }

    function formatDate(dateValue) {

        if (!dateValue) return "-";

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "-";
        }

        return date.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function showReservationMessage(message, type) {

        if (!reservationMessage) return;

        reservationMessage.textContent = message;
        reservationMessage.className =
            "reservation-message " + type;
    }

    function showRoomMessage(message, type) {

        if (!roomMessage) return;

        roomMessage.textContent = message;
        roomMessage.className =
            "reservation-message " + type;
    }

    function showReportMessage(message, type) {

        if (!reportMessage) return;

        reportMessage.textContent = message;
        reportMessage.className =
            "report-message " + type;
    }

    function showPaymentModalMessage(message, type) {

        if (!paymentModalMessage) return;

        paymentModalMessage.textContent = message;

        paymentModalMessage.style.color =
            type === "success" ? "#198754" : "#dc3545";
    }

    function showPaymentAccountMessage(message, type) {

        if (!paymentAccountsMessage) return;

        paymentAccountsMessage.textContent = message;

        paymentAccountsMessage.style.color =
            type === "success" ? "#198754" : "#dc3545";
    }

    function showPaymentAccountFormMessage(message, type) {

        if (!paymentAccountFormMessage) return;

        paymentAccountFormMessage.textContent = message;

        paymentAccountFormMessage.style.color =
            type === "success" ? "#198754" : "#dc3545";
    }

    async function readJsonResponse(response) {

        let result;

        try {
            result = await response.json();
        } catch (error) {
            throw new Error("The server returned an invalid response.");
        }

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "The request could not be completed."
            );
        }

        return result;
    }

    // ==========================================
    // 5. ADMIN SECURITY
    // ==========================================

    async function checkAdminAccess() {

        try {

            const response = await fetch("/api/auth/me", {
                credentials: "same-origin",
                cache: "no-store"
            });

            const result = await response.json();

            if (
                !response.ok ||
                !result.user ||
                result.user.role !== "admin"
            ) {
                window.location.href = "/login.html";
                return false;
            }

            const profileName =
                document.querySelector(".admin-profile span");

            const avatar =
                document.querySelector(".admin-avatar");

            const adminNameElement =
                document.getElementById("adminName");

            const fullName =
                result.user.fullName || "Administrator";

            if (profileName) {
                profileName.textContent = fullName;
            }

            if (adminNameElement) {
                adminNameElement.textContent = fullName;
            }

            if (avatar) {
                avatar.textContent =
                    fullName.charAt(0).toUpperCase();
            }

            return true;

        } catch (error) {

            console.error("Admin authentication error:", error);

            window.location.href = "/login.html";

            return false;
        }
    }

    // ==========================================
    // 6. ADMIN PROFILE MANAGEMENT
    // ==========================================

    const adminProfileForm =
        document.getElementById("adminProfileForm");

    const adminFullName =
        document.getElementById("adminFullName");

    const adminEmail =
        document.getElementById("adminEmail");

    const adminProfileMessage =
        document.getElementById("adminProfileMessage");

    function showAdminProfileMessage(message, type) {

        if (!adminProfileMessage) return;

        adminProfileMessage.textContent = message;

        adminProfileMessage.style.color =
            type === "success" ? "#198754" : "#dc3545";
    }

    async function loadAdminProfile() {

        try {

            const response = await fetch("/api/admin/profile", {
                method: "GET",
                credentials: "same-origin",
                cache: "no-store"
            });

            const result = await readJsonResponse(response);

            if (adminFullName) {
                adminFullName.value =
                    result.admin.full_name || "";
            }

            if (adminEmail) {
                adminEmail.value =
                    result.admin.email || "";
            }

        } catch (error) {

            console.error("Load admin profile error:", error);
            showAdminProfileMessage(error.message, "error");
        }
    }

    if (adminProfileForm) {

        adminProfileForm.addEventListener("submit", async event => {

            event.preventDefault();

            const full_name =
                adminFullName.value.trim();

            const email =
                adminEmail.value.trim().toLowerCase();

            const submitButton =
                adminProfileForm.querySelector('button[type="submit"]');

            if (!full_name || !email) {

                showAdminProfileMessage(
                    "Please enter your full name and email.",
                    "error"
                );

                return;
            }

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

                showAdminProfileMessage(
                    "Please enter a valid email address.",
                    "error"
                );

                return;
            }

            try {

                if (submitButton) {
                    submitButton.disabled = true;
                    submitButton.textContent = "Saving Changes...";
                }

                const response = await fetch("/api/admin/profile", {
                    method: "PUT",
                    credentials: "same-origin",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        full_name,
                        email
                    })
                });

                await readJsonResponse(response);

                const verifyResponse = await fetch(
                    "/api/admin/profile",
                    {
                        method: "GET",
                        credentials: "same-origin",
                        cache: "no-store"
                    }
                );

                const savedResult =
                    await readJsonResponse(verifyResponse);

                const savedName =
                    savedResult.admin.full_name;

                const savedEmail =
                    savedResult.admin.email;

                if (
                    savedName !== full_name ||
                    String(savedEmail).toLowerCase() !== email
                ) {
                    throw new Error(
                        "The saved profile does not match your submitted details."
                    );
                }

                if (adminFullName) {
                    adminFullName.value = savedName;
                }

                if (adminEmail) {
                    adminEmail.value = savedEmail;
                }

                const adminNameElement =
                    document.getElementById("adminName");

                if (adminNameElement) {
                    adminNameElement.textContent = savedName;
                }

                const profileName =
                    document.querySelector(".admin-profile span");

                if (profileName) {
                    profileName.textContent = savedName;
                }

                const initial =
                    savedName.charAt(0).toUpperCase();

                const adminAvatar =
                    document.getElementById("adminAvatar");

                if (adminAvatar) {
                    adminAvatar.textContent = initial;
                }

                const sidebarAvatar =
                    document.querySelector(".admin-avatar");

                if (sidebarAvatar) {
                    sidebarAvatar.textContent = initial;
                }

                showAdminProfileMessage(
                    "Your name and email were updated successfully!",
                    "success"
                );

            } catch (error) {

                console.error("Update admin profile error:", error);

                showAdminProfileMessage(error.message, "error");

            } finally {

                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = "Save Changes";
                }
            }
        });
    }

    // ==========================================
    // 7. LOAD DASHBOARD STATISTICS
    // ==========================================

    async function loadAdminStats() {

        try {

            const response = await fetch("/api/admin/stats", {
                credentials: "same-origin",
                cache: "no-store"
            });

            const result = await readJsonResponse(response);

            const totalReservations =
                document.getElementById("totalReservations");

            const totalRooms =
                document.getElementById("totalRooms");

            const totalCustomers =
                document.getElementById("totalCustomers");

            const totalRevenue =
                document.getElementById("totalRevenue");

            if (totalReservations) {
                totalReservations.textContent =
                    Number(result.totalReservations || 0)
                    .toLocaleString("en-US");
            }

            if (totalRooms) {
                totalRooms.textContent =
                    Number(result.totalRooms || 0)
                    .toLocaleString("en-US");
            }

            if (totalCustomers) {
                totalCustomers.textContent =
                    Number(result.totalCustomers || 0)
                    .toLocaleString("en-US");
            }

            if (totalRevenue) {
                totalRevenue.textContent =
                    Number(result.totalRevenue || 0)
                    .toLocaleString("en-US") + " ETB";
            }

        } catch (error) {

            console.error("Statistics error:", error);
        }
    }

    // ==========================================
    // 8. PAYMENT MODAL
    // ==========================================

    function closePaymentWindow() {

        paymentRequestNumber++;

        if (paymentModal) {
            paymentModal.style.display = "none";
            paymentModal.hidden = true;
        }

        if (currentPaymentScreenshotUrl) {
            URL.revokeObjectURL(currentPaymentScreenshotUrl);
            currentPaymentScreenshotUrl = null;
        }

        currentPaymentReservationId = null;

        // CLEAR SCREENSHOT

        if (paymentScreenshotImage) {
            paymentScreenshotImage.removeAttribute("src");
            paymentScreenshotImage.style.display = "none";
            paymentScreenshotImage.hidden = true;
        }

        if (openPaymentScreenshot) {
            openPaymentScreenshot.style.display = "none";
            openPaymentScreenshot.removeAttribute("href");
            openPaymentScreenshot.hidden = true;
        }

        if (paymentScreenshotMessage) {
            paymentScreenshotMessage.textContent = "";
        }

        // CLEAR REJECTION INFORMATION

        if (paymentRejectionReason) {
            paymentRejectionReason.value = "";
        }

        if (paymentRejectionReasonContainer) {
            paymentRejectionReasonContainer.style.display = "none";
            paymentRejectionReasonContainer.hidden = true;
        }

        if (confirmRejectPaymentButton) {
            confirmRejectPaymentButton.style.display = "none";
            confirmRejectPaymentButton.hidden = true;
            confirmRejectPaymentButton.disabled = false;
            confirmRejectPaymentButton.textContent = "Confirm Rejection";
        }

        if (showRejectPaymentButton) {
            showRejectPaymentButton.style.display = "";
        }

        // RESET CUSTOMER'S SELECTED PAYMENT ACCOUNT DETAILS

        if (paymentSelectedAccountType) {
            paymentSelectedAccountType.textContent = "-";
        }

        if (paymentSelectedProviderName) {
            paymentSelectedProviderName.textContent = "-";
        }

        if (paymentSelectedAccountHolder) {
            paymentSelectedAccountHolder.textContent = "-";
        }

        if (paymentSelectedAccountNumber) {
            paymentSelectedAccountNumber.textContent = "-";
        }

        if (paymentSelectedBranchName) {
            paymentSelectedBranchName.textContent = "-";
        }

        // RESET RESERVATION INFORMATION

        if (paymentReservationId) {
            paymentReservationId.textContent = "-";
        }

        if (paymentCustomerName) {
            paymentCustomerName.textContent = "-";
        }

        if (paymentRoomNumber) {
            paymentRoomNumber.textContent = "-";
        }

        if (paymentTotalAmount) {
            paymentTotalAmount.textContent = "-";
        }

        if (paymentTransactionReference) {
            paymentTransactionReference.textContent = "-";
        }

        if (paymentCurrentStatus) {
            paymentCurrentStatus.textContent = "-";
        }

        if (verifyPaymentButton) {
            verifyPaymentButton.disabled = false;
            verifyPaymentButton.textContent = "Verify Payment";
        }

        showPaymentModalMessage("", "");
    }

    if (closePaymentModal) {
        closePaymentModal.addEventListener(
            "click",
            closePaymentWindow
        );
    }

    if (paymentModal) {

        paymentModal.addEventListener("click", event => {

            if (event.target === paymentModal) {
                closePaymentWindow();
            }
        });
    }

    // ==========================================
    // 8A. DISPLAY SELECTED PAYMENT ACCOUNT
    // ==========================================

    function displaySelectedPaymentAccount(reservation) {

        const accountType =
            String(reservation.payment_account_type || "")
            .toLowerCase();

        const accountTypeLabel =
            accountType === "bank"
                ? "BANK ACCOUNT"
                : accountType === "wallet"
                    ? "DIGITAL WALLET"
                    : "NOT AVAILABLE";

        if (paymentSelectedAccountType) {
            paymentSelectedAccountType.textContent =
                accountTypeLabel;
        }

        if (paymentSelectedProviderName) {
            paymentSelectedProviderName.textContent =
                reservation.payment_provider_name || "Not available";
        }

        if (paymentSelectedAccountHolder) {
            paymentSelectedAccountHolder.textContent =
                reservation.payment_account_holder || "Not available";
        }

        if (paymentSelectedAccountNumber) {
            paymentSelectedAccountNumber.textContent =
                reservation.payment_account_number || "Not available";
        }

        if (paymentSelectedBranchName) {
            paymentSelectedBranchName.textContent =
                reservation.payment_branch_name || "Not applicable";
        }
    }

    // ==========================================
    // 8B. OPEN PAYMENT DETAILS
    // ==========================================

    async function openPaymentDetails(reservation) {

        if (!paymentModal) {
            alert("The payment modal was not found in admin.html.");
            return;
        }

        currentPaymentReservationId =
            Number(reservation.id);

        if (
            !Number.isSafeInteger(currentPaymentReservationId) ||
            currentPaymentReservationId < 1
        ) {
            return;
        }

        const requestNumber = ++paymentRequestNumber;

        if (currentPaymentScreenshotUrl) {
            URL.revokeObjectURL(currentPaymentScreenshotUrl);
            currentPaymentScreenshotUrl = null;
        }

        if (paymentReservationId) {
            paymentReservationId.textContent =
                currentPaymentReservationId;
        }

        if (paymentCustomerName) {
            paymentCustomerName.textContent =
                reservation.full_name || "Unknown customer";
        }

        if (paymentRoomNumber) {
            paymentRoomNumber.textContent =
                reservation.room_number || "Not available";
        }

        if (paymentTotalAmount) {
            paymentTotalAmount.textContent =
                Number(reservation.total_price || 0)
                .toLocaleString("en-US") + " ETB";
        }

        if (paymentTransactionReference) {
            paymentTransactionReference.textContent =
                reservation.payment_reference || "Not provided";
        }

        // DISPLAY THE CUSTOMER'S SELECTED BANK OR WALLET

        displaySelectedPaymentAccount(reservation);

        const paymentStatus =
            String(reservation.payment_status || "not_submitted")
            .toLowerCase();

        if (paymentCurrentStatus) {
            paymentCurrentStatus.textContent =
                paymentStatus.replace(/_/g, " ").toUpperCase();
        }

        if (paymentScreenshotMessage) {
            paymentScreenshotMessage.textContent =
                "Loading payment screenshot...";
        }

        if (paymentScreenshotImage) {
            paymentScreenshotImage.style.display = "none";
            paymentScreenshotImage.hidden = true;
            paymentScreenshotImage.removeAttribute("src");
        }

        if (openPaymentScreenshot) {
            openPaymentScreenshot.style.display = "none";
            openPaymentScreenshot.hidden = true;
            openPaymentScreenshot.removeAttribute("href");
        }

        if (paymentRejectionReasonContainer) {
            paymentRejectionReasonContainer.style.display = "none";
            paymentRejectionReasonContainer.hidden = true;
        }

        if (paymentRejectionReason) {
            paymentRejectionReason.value = "";
        }

        if (confirmRejectPaymentButton) {
            confirmRejectPaymentButton.style.display = "none";
            confirmRejectPaymentButton.hidden = true;
        }

        if (showRejectPaymentButton) {
            showRejectPaymentButton.style.display = "";
        }

        showPaymentModalMessage("", "");

        const canReview =
            paymentStatus === "submitted" &&
            String(reservation.status).toLowerCase() === "pending";

        if (verifyPaymentButton) {
            verifyPaymentButton.style.display =
                canReview ? "" : "none";
        }

        if (showRejectPaymentButton) {
            showRejectPaymentButton.style.display =
                canReview ? "" : "none";
        }

        paymentModal.hidden = false;
        paymentModal.style.display = "flex";

        if (!reservation.has_payment_screenshot) {

            if (paymentScreenshotMessage) {
                paymentScreenshotMessage.textContent =
                    "No payment screenshot was uploaded.";
            }

            return;
        }

        try {

            const screenshotResponse = await fetch(
                `/api/admin/reservations/${currentPaymentReservationId}/payment-screenshot`,
                {
                    credentials: "same-origin",
                    cache: "no-store"
                }
            );

            if (!screenshotResponse.ok) {
                throw new Error(
                    "Unable to load the payment screenshot."
                );
            }

            const screenshotBlob =
                await screenshotResponse.blob();

            if (!screenshotBlob.type.startsWith("image/")) {
                throw new Error(
                    "The uploaded payment file is not a valid image."
                );
            }

            if (
                requestNumber !== paymentRequestNumber ||
                paymentModal.hidden
            ) {
                return;
            }

            currentPaymentScreenshotUrl =
                URL.createObjectURL(screenshotBlob);

            if (paymentScreenshotImage) {
                paymentScreenshotImage.src =
                    currentPaymentScreenshotUrl;

                paymentScreenshotImage.hidden = false;
                paymentScreenshotImage.style.display = "block";
            }

            if (openPaymentScreenshot) {
                openPaymentScreenshot.href =
                    currentPaymentScreenshotUrl;

                openPaymentScreenshot.target = "_blank";
                openPaymentScreenshot.rel = "noopener noreferrer";
                openPaymentScreenshot.hidden = false;
                openPaymentScreenshot.style.display = "inline-block";
            }

            if (paymentScreenshotMessage) {
                paymentScreenshotMessage.textContent =
                    "Payment screenshot loaded.";
            }

        } catch (error) {

            if (requestNumber !== paymentRequestNumber) {
                return;
            }

            console.error("Payment screenshot error:", error);

            if (paymentScreenshotMessage) {
                paymentScreenshotMessage.textContent =
                    error.message;
            }
        }
    }

    // ==========================================
    // 9. VERIFY PAYMENT
    // ==========================================

    if (verifyPaymentButton) {

        verifyPaymentButton.addEventListener("click", async () => {

            if (!currentPaymentReservationId) return;

            const approved = window.confirm(
                "Have you independently confirmed that this payment arrived in the hotel's bank or mobile-money account?"
            );

            if (!approved) return;

            try {

                verifyPaymentButton.disabled = true;
                verifyPaymentButton.textContent = "Verifying...";

                showPaymentModalMessage(
                    "Verifying payment...",
                    "success"
                );

                const response = await fetch(
                    `/api/admin/reservations/${currentPaymentReservationId}/verify-payment`,
                    {
                        method: "PATCH",
                        credentials: "same-origin"
                    }
                );

                const result = await readJsonResponse(response);

                showPaymentModalMessage(
                    result.message || "Payment verified successfully.",
                    "success"
                );

                await Promise.all([
                    loadAdminStats(),
                    loadAdminReservations(),
                    loadAdminReports()
                ]);

                verifyPaymentButton.style.display = "none";

                if (showRejectPaymentButton) {
                    showRejectPaymentButton.style.display = "none";
                }

                if (paymentCurrentStatus) {
                    paymentCurrentStatus.textContent = "VERIFIED";
                }

                showReservationMessage(
                    result.message || "Payment verified successfully.",
                    "success"
                );

            } catch (error) {

                console.error("Payment verification error:", error);

                showPaymentModalMessage(error.message, "error");

            } finally {

                verifyPaymentButton.disabled = false;
                verifyPaymentButton.textContent = "Verify Payment";
            }
        });
    }

    // ==========================================
    // 10. REJECT PAYMENT
    // ==========================================

    if (showRejectPaymentButton) {

        showRejectPaymentButton.addEventListener("click", () => {

            if (paymentRejectionReasonContainer) {
                paymentRejectionReasonContainer.hidden = false;
                paymentRejectionReasonContainer.style.display = "block";
            }

            if (confirmRejectPaymentButton) {
                confirmRejectPaymentButton.hidden = false;
                confirmRejectPaymentButton.style.display = "inline-block";
            }

            showRejectPaymentButton.style.display = "none";
        });
    }

    if (confirmRejectPaymentButton) {

        confirmRejectPaymentButton.addEventListener(
            "click",
            async () => {

                if (!currentPaymentReservationId) return;

                const reason =
                    paymentRejectionReason
                        ? paymentRejectionReason.value.trim()
                        : "";

                if (reason.length < 5) {

                    showPaymentModalMessage(
                        "Please provide a rejection reason of at least 5 characters.",
                        "error"
                    );

                    return;
                }

                if (reason.length > 1000) {

                    showPaymentModalMessage(
                        "The rejection reason must not exceed 1000 characters.",
                        "error"
                    );

                    return;
                }

                const approved = window.confirm(
                    "Are you sure you want to reject this payment and cancel the reservation?"
                );

                if (!approved) return;

                try {

                    confirmRejectPaymentButton.disabled = true;
                    confirmRejectPaymentButton.textContent =
                        "Rejecting...";

                    const response = await fetch(
                        `/api/admin/reservations/${currentPaymentReservationId}/reject-payment`,
                        {
                            method: "PATCH",
                            credentials: "same-origin",
                            headers: {
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({ reason })
                        }
                    );

                    const result = await readJsonResponse(response);

                    showPaymentModalMessage(
                        result.message || "Payment rejected.",
                        "success"
                    );

                    await Promise.all([
                        loadAdminStats(),
                        loadAdminReservations(),
                        loadAdminReports()
                    ]);

                    if (paymentCurrentStatus) {
                        paymentCurrentStatus.textContent = "REJECTED";
                    }

                    confirmRejectPaymentButton.style.display = "none";
                    confirmRejectPaymentButton.hidden = true;

                    showReservationMessage(
                        result.message || "Payment rejected.",
                        "success"
                    );

                } catch (error) {

                    console.error("Payment rejection error:", error);

                    showPaymentModalMessage(error.message, "error");

                } finally {

                    confirmRejectPaymentButton.disabled = false;
                    confirmRejectPaymentButton.textContent =
                        "Confirm Rejection";
                }
            }
        );
    }

    // ==========================================
    // 11. LOAD ALL RESERVATIONS
    // ==========================================

    async function loadAdminReservations() {

        if (!reservationsTableBody) return;

        try {

            reservationsTableBody.innerHTML = `
                <tr>
                    <td colspan="9">Loading reservations...</td>
                </tr>
            `;

            const response = await fetch(
                "/api/admin/reservations",
                {
                    credentials: "same-origin",
                    cache: "no-store"
                }
            );

            const result = await readJsonResponse(response);

            const reservations = result.reservations || [];

            if (reservations.length === 0) {

                reservationsTableBody.innerHTML = `
                    <tr>
                        <td colspan="9">No reservations found.</td>
                    </tr>
                `;

                return;
            }

            reservationsTableBody.innerHTML =
                reservations.map(reservation => {

                    const id = Number(reservation.id);

                    const status =
                        String(reservation.status || "")
                        .toLowerCase();

                    const paymentStatus =
                        String(reservation.payment_status || "not_submitted")
                        .toLowerCase();

                    let paymentButton = `
                        <span class="no-action">No payment</span>
                    `;

                    if (reservation.has_payment_screenshot) {

                        paymentButton = `
                            <button
                                type="button"
                                class="admin-action-btn payment-view-btn"
                                data-action="view-payment"
                                data-id="${id}">
                                View Payment
                            </button>
                        `;

                    } else if (paymentStatus === "submitted") {

                        paymentButton = `
                            <span class="status-badge status-pending">
                                SCREENSHOT MISSING
                            </span>
                        `;
                    }

                    let actions = `
                        <span class="no-action">No actions</span>
                    `;

                    if (status === "pending" || status === "confirmed") {

                        actions = `
                            <button
                                type="button"
                                class="admin-action-btn cancel-btn"
                                data-action="cancel"
                                data-id="${id}">
                                Cancel
                            </button>
                        `;
                    }

                    return `
                        <tr>

                            <td>
                                ${escapeHTML(reservation.full_name)}
                            </td>

                            <td>
                                ${escapeHTML(reservation.room_number)}
                                <br>
                                <small>
                                    ${escapeHTML(reservation.room_type)}
                                </small>
                            </td>

                            <td>
                                ${formatDate(reservation.check_in)}
                            </td>

                            <td>
                                ${formatDate(reservation.check_out)}
                            </td>

                            <td>
                                ${escapeHTML(reservation.guests)}
                            </td>

                            <td>
                                ${Number(reservation.total_price || 0)
                                    .toLocaleString("en-US")} ETB
                            </td>

                            <td>
                                <span class="status-badge status-${escapeHTML(paymentStatus)}">
                                    ${escapeHTML(paymentStatus.replace(/_/g, " ").toUpperCase())}
                                </span>
                                <br>
                                ${paymentButton}
                            </td>

                            <td>
                                <span class="status-badge status-${escapeHTML(status)}">
                                    ${escapeHTML(status.toUpperCase())}
                                </span>
                            </td>

                            <td class="reservation-actions">
                                ${actions}
                            </td>

                        </tr>
                    `;

                }).join("");

        } catch (error) {

            console.error("Reservation loading error:", error);

            reservationsTableBody.innerHTML = `
                <tr>
                    <td colspan="9">
                        Unable to load reservations.
                    </td>
                </tr>
            `;

            showReservationMessage(error.message, "error");
        }
    }

    // ==========================================
    // 12. RESERVATION TABLE ACTIONS
    // ==========================================

    if (reservationsTableBody) {

        reservationsTableBody.addEventListener(
            "click",
            async event => {

                const button =
                    event.target.closest("button[data-action]");

                if (!button) return;

                const action = button.dataset.action;
                const reservationId = Number(button.dataset.id);

                if (
                    !Number.isSafeInteger(reservationId) ||
                    reservationId < 1
                ) {
                    return;
                }

                if (action === "view-payment") {

                    button.disabled = true;
                    button.textContent = "Loading...";

                    try {

                        const response = await fetch(
                            "/api/admin/reservations",
                            {
                                credentials: "same-origin",
                                cache: "no-store"
                            }
                        );

                        const result =
                            await readJsonResponse(response);

                        const reservation =
                            (result.reservations || []).find(item =>
                                Number(item.id) === reservationId
                            );

                        if (!reservation) {
                            throw new Error(
                                "Reservation could not be found."
                            );
                        }

                        await openPaymentDetails(reservation);

                    } catch (error) {

                        console.error("View payment error:", error);

                        showReservationMessage(
                            error.message,
                            "error"
                        );

                    } finally {

                        button.disabled = false;
                        button.textContent = "View Payment";
                    }

                    return;
                }

                if (action !== "cancel") return;

                const approved = window.confirm(
                    `Are you sure you want to cancel reservation #${reservationId}?`
                );

                if (!approved) return;

                button.disabled = true;
                button.textContent = "Processing...";

                try {

                    const response = await fetch(
                        `/api/admin/reservations/${reservationId}/cancel`,
                        {
                            method: "PATCH",
                            credentials: "same-origin"
                        }
                    );

                    const result = await readJsonResponse(response);

                    showReservationMessage(
                        result.message || "Reservation cancelled.",
                        "success"
                    );

                    await Promise.all([
                        loadAdminStats(),
                        loadAdminReservations(),
                        loadAdminReports()
                    ]);

                } catch (error) {

                    showReservationMessage(error.message, "error");

                    console.error("Reservation cancellation error:", error);

                    await loadAdminReservations();
                }
            }
        );
    }

    // ==========================================
    // 13. REFRESH RESERVATIONS
    // ==========================================

    if (refreshButton) {

        refreshButton.addEventListener("click", async () => {

            await Promise.all([
                loadAdminStats(),
                loadAdminReservations(),
                loadAdminReports()
            ]);
        });
    }

    // ==========================================
    // 14. ROOM IMAGE VALIDATION
    // ==========================================

    function safeRoomImage(imageUrl) {

        if (!imageUrl) return "";

        try {

            const url = new URL(
                imageUrl,
                window.location.origin
            );

            if (
                url.protocol !== "https:" &&
                url.protocol !== "http:"
            ) {
                return "";
            }

            return url.href;

        } catch (error) {

            return "";
        }
    }

    // ==========================================
    // 15. LOAD ALL HOTEL ROOMS
    // ==========================================

    async function loadAdminRooms() {

        if (!adminRoomsContainer) return;

        try {

            adminRoomsContainer.innerHTML =
                "<p>Loading hotel rooms...</p>";

            const response = await fetch(
                "/api/admin/rooms",
                {
                    credentials: "same-origin",
                    cache: "no-store"
                }
            );

            const result = await readJsonResponse(response);

            const rooms = result.rooms || [];

            if (rooms.length === 0) {

                adminRoomsContainer.innerHTML =
                    "<p>No rooms have been added yet.</p>";

                return;
            }

            adminRoomsContainer.innerHTML = rooms.map(room => {

                const id = Number(room.id);

                const status =
                    String(room.status || "available").toLowerCase();

                const image = safeRoomImage(room.image_url);

                const imageHTML = image
                    ? `
                        <img
                            class="admin-room-image"
                            src="${escapeHTML(image)}"
                            alt="${escapeHTML(room.room_type)}"
                            loading="lazy">
                    `
                    : `
                        <div class="admin-room-image">
                            No room image
                        </div>
                    `;

                return `
                    <article class="admin-room-card">

                        ${imageHTML}

                        <div class="admin-room-content">

                            <h3>
                                Room ${escapeHTML(room.room_number)}
                            </h3>

                            <p>${escapeHTML(room.room_type)}</p>

                            <p>
                                Capacity:
                                ${escapeHTML(room.capacity)} guests
                            </p>

                            <p class="admin-room-price">
                                ${Number(room.price_per_night || 0)
                                    .toLocaleString("en-US")} ETB
                                <small>/ night</small>
                            </p>

                            <p>
                                ${escapeHTML(room.description || "No description available.")}
                            </p>

                            <span class="admin-room-status ${escapeHTML(status)}">
                                ${escapeHTML(status.toUpperCase())}
                            </span>

                            <div class="room-action-buttons">

                                <button
                                    type="button"
                                    class="room-edit-btn"
                                    data-room-action="edit"
                                    data-id="${id}">
                                    Edit
                                </button>

                                <button
                                    type="button"
                                    class="room-status-btn"
                                    data-room-action="status"
                                    data-id="${id}"
                                    data-status="${escapeHTML(status)}">
                                    ${status === "available"
                                        ? "Set Maintenance"
                                        : "Make Available"}
                                </button>

                                <button
                                    type="button"
                                    class="room-delete-btn"
                                    data-room-action="delete"
                                    data-id="${id}">
                                    Delete
                                </button>

                            </div>

                        </div>

                    </article>
                `;

            }).join("");

        } catch (error) {

            console.error("Room loading error:", error);

            adminRoomsContainer.innerHTML =
                "<p>Unable to load hotel rooms.</p>";

            showRoomMessage(error.message, "error");
        }
    }

    // ==========================================
    // 16. ADD A NEW ROOM
    // ==========================================

    if (roomForm) {

        roomForm.addEventListener("submit", async event => {

            event.preventDefault();

            const roomData = {

                room_number:
                    document.getElementById("roomNumber").value.trim(),

                room_type:
                    document.getElementById("roomType").value.trim(),

                price_per_night:
                    document.getElementById("roomPrice").value,

                capacity:
                    document.getElementById("roomCapacity").value,

                image_url:
                    document.getElementById("roomImage").value.trim(),

                description:
                    document.getElementById("roomDescription").value.trim()
            };

            const submitButton =
                document.getElementById("addRoomButton");

            try {

                if (submitButton) {
                    submitButton.disabled = true;
                    submitButton.textContent = "Adding Room...";
                }

                const response = await fetch("/api/admin/rooms", {
                    method: "POST",
                    credentials: "same-origin",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(roomData)
                });

                const result = await readJsonResponse(response);

                showRoomMessage(
                    result.message || "Room added successfully!",
                    "success"
                );

                roomForm.reset();

                await Promise.all([
                    loadAdminRooms(),
                    loadAdminStats()
                ]);

            } catch (error) {

                showRoomMessage(error.message, "error");

                console.error("Add room error:", error);

            } finally {

                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = "Add New Room";
                }
            }
        });
    }

    // ==========================================
    // 17. EDIT ROOM DETAILS
    // ==========================================

    async function editRoom(roomId, button) {

        const roomCard =
            button.closest(".admin-room-card");

        if (!roomCard) return;

        const currentRoomNumber =
            roomCard.querySelector("h3").textContent
            .replace("Room ", "").trim();

        const currentRoomType =
            roomCard.querySelector("h3 + p").textContent.trim();

        const currentPrice =
            roomCard.querySelector(".admin-room-price")
            .textContent.replace(/[^0-9.]/g, "").trim();

        const currentCapacity =
            roomCard.querySelector(".admin-room-content p:nth-of-type(2)")
            .textContent.replace(/[^0-9]/g, "").trim();

        const currentDescription =
            roomCard.querySelector(".admin-room-content p:nth-of-type(3)")
            .textContent.trim();

        const imageElement =
            roomCard.querySelector(".admin-room-image");

        const currentImage =
            imageElement && imageElement.tagName === "IMG"
                ? imageElement.getAttribute("src")
                : "";

        const roomNumber = window.prompt(
            "Enter room number:",
            currentRoomNumber
        );

        if (roomNumber === null) return;

        const roomType = window.prompt(
            "Enter room type:",
            currentRoomType
        );

        if (roomType === null) return;

        const price = window.prompt(
            "Enter price per night (ETB):",
            currentPrice
        );

        if (price === null) return;

        const capacity = window.prompt(
            "Enter maximum guest capacity:",
            currentCapacity
        );

        if (capacity === null) return;

        const description = window.prompt(
            "Enter room description:",
            currentDescription
        );

        if (description === null) return;

        const imageUrl = window.prompt(
            "Enter room image URL:",
            currentImage
        );

        if (imageUrl === null) return;

        try {

            button.disabled = true;
            button.textContent = "Saving...";

            const response = await fetch(
                `/api/admin/rooms/${roomId}`,
                {
                    method: "PUT",
                    credentials: "same-origin",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        room_number: roomNumber.trim(),
                        room_type: roomType.trim(),
                        price_per_night: price,
                        capacity,
                        description: description.trim(),
                        image_url: imageUrl.trim()
                    })
                }
            );

            const result = await readJsonResponse(response);

            showRoomMessage(
                result.message || "Room updated successfully!",
                "success"
            );

            await Promise.all([
                loadAdminRooms(),
                loadAdminStats()
            ]);

        } catch (error) {

            showRoomMessage(error.message, "error");

            console.error("Edit room error:", error);

            button.disabled = false;
            button.textContent = "Edit";
        }
    }

    // ==========================================
    // 18. CHANGE ROOM STATUS
    // ==========================================

    async function changeRoomStatus(roomId, currentStatus, button) {

        const newStatus =
            currentStatus === "available"
                ? "maintenance"
                : "available";

        const approved = window.confirm(
            `Are you sure you want to change this room to ${newStatus.toUpperCase()}?`
        );

        if (!approved) return;

        try {

            button.disabled = true;
            button.textContent = "Updating...";

            const response = await fetch(
                `/api/admin/rooms/${roomId}/status`,
                {
                    method: "PATCH",
                    credentials: "same-origin",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        status: newStatus
                    })
                }
            );

            const result = await readJsonResponse(response);

            showRoomMessage(
                result.message || "Room status updated successfully!",
                "success"
            );

            await Promise.all([
                loadAdminRooms(),
                loadAdminStats()
            ]);

        } catch (error) {

            showRoomMessage(error.message, "error");

            console.error("Room status error:", error);

            button.disabled = false;
        }
    }

    // ==========================================
    // 19. DELETE ROOM
    // ==========================================

    async function deleteRoom(roomId, button) {

        const approved = window.confirm(
            "Are you sure you want to delete this room? This action cannot be undone."
        );

        if (!approved) return;

        try {

            button.disabled = true;
            button.textContent = "Deleting...";

            const response = await fetch(
                `/api/admin/rooms/${roomId}`,
                {
                    method: "DELETE",
                    credentials: "same-origin"
                }
            );

            const result = await readJsonResponse(response);

            showRoomMessage(
                result.message || "Room deleted successfully!",
                "success"
            );

            await Promise.all([
                loadAdminRooms(),
                loadAdminStats()
            ]);

        } catch (error) {

            showRoomMessage(error.message, "error");

            console.error("Delete room error:", error);

            button.disabled = false;
            button.textContent = "Delete";
        }
    }

    // ==========================================
    // 20. ROOM ACTION BUTTONS
    // ==========================================

    if (adminRoomsContainer) {

        adminRoomsContainer.addEventListener("click", async event => {

            const button =
                event.target.closest("[data-room-action]");

            if (!button) return;

            const roomId = Number(button.dataset.id);
            const action = button.dataset.roomAction;

            if (!Number.isSafeInteger(roomId) || roomId < 1) {
                return;
            }

            if (action === "edit") {

                await editRoom(roomId, button);

            } else if (action === "status") {

                await changeRoomStatus(
                    roomId,
                    button.dataset.status,
                    button
                );

            } else if (action === "delete") {

                await deleteRoom(roomId, button);
            }
        });
    }

    // ==========================================
    // 21. REFRESH ROOMS
    // ==========================================

    if (refreshRoomsButton) {

        refreshRoomsButton.addEventListener("click", async () => {

            await Promise.all([
                loadAdminRooms(),
                loadAdminStats()
            ]);
        });
    }

    // ==========================================
    // 22. CUSTOMER MANAGEMENT - RENDER
    // ==========================================

    function renderAdminCustomers(customers) {

        if (!customersTableBody) return;

        if (!customers || customers.length === 0) {

            customersTableBody.innerHTML = `
                <tr>
                    <td colspan="5">
                        No customers match your search.
                    </td>
                </tr>
            `;

            return;
        }

        customersTableBody.innerHTML =
            customers.map(customer => `
                <tr>
                    <td>${escapeHTML(customer.full_name)}</td>
                    <td>${escapeHTML(customer.email)}</td>
                    <td>${escapeHTML(customer.phone || "N/A")}</td>
                    <td>${formatDate(customer.created_at)}</td>
                    <td>
                        <span class="status-badge confirmed">
                            CUSTOMER
                        </span>
                    </td>
                </tr>
            `).join("");
    }

    // ==========================================
    // 23. LOAD CUSTOMERS
    // ==========================================

    async function loadAdminCustomers() {

        if (!customersTableBody) return;

        try {

            customersTableBody.innerHTML = `
                <tr>
                    <td colspan="5">Loading customers...</td>
                </tr>
            `;

            const response = await fetch(
                "/api/admin/customers",
                {
                    credentials: "same-origin",
                    cache: "no-store"
                }
            );

            const result = await readJsonResponse(response);

            allAdminCustomers = result.customers || [];

            if (customerCount) {
                customerCount.textContent =
                    allAdminCustomers.length.toLocaleString("en-US");
            }

            if (customerSearch) {
                customerSearch.value = "";
            }

            renderAdminCustomers(allAdminCustomers);

        } catch (error) {

            console.error("Customer loading error:", error);

            customersTableBody.innerHTML = `
                <tr>
                    <td colspan="5">
                        Unable to load customers. Please try again.
                    </td>
                </tr>
            `;

            if (customerCount) {
                customerCount.textContent = "0";
            }
        }
    }

    // ==========================================
    // 24. CUSTOMER SEARCH
    // ==========================================

    if (customerSearch) {

        customerSearch.addEventListener("input", () => {

            const searchTerm =
                customerSearch.value.trim().toLowerCase();

            const filteredCustomers =
                allAdminCustomers.filter(customer => {

                    const name =
                        String(customer.full_name || "").toLowerCase();

                    const email =
                        String(customer.email || "").toLowerCase();

                    const phone =
                        String(customer.phone || "").toLowerCase();

                    return (
                        name.includes(searchTerm) ||
                        email.includes(searchTerm) ||
                        phone.includes(searchTerm)
                    );
                });

            renderAdminCustomers(filteredCustomers);
        });
    }

    // ==========================================
    // 25. REFRESH CUSTOMERS
    // ==========================================

    if (refreshCustomersButton) {

        refreshCustomersButton.addEventListener("click", async () => {

            refreshCustomersButton.disabled = true;
            refreshCustomersButton.textContent = "Refreshing...";

            await loadAdminCustomers();

            refreshCustomersButton.disabled = false;
            refreshCustomersButton.textContent = "Refresh Customers";
        });
    }

    // ==========================================
    // 26. REPORTS - FORMAT MONTH
    // ==========================================

    function formatReportMonth(monthValue) {

        if (!monthValue) return "Unknown";

        const parts = String(monthValue).split("-");

        if (parts.length !== 2) {
            return String(monthValue);
        }

        const date = new Date(
            Number(parts[0]),
            Number(parts[1]) - 1,
            1
        );

        if (Number.isNaN(date.getTime())) {
            return String(monthValue);
        }

        return date.toLocaleDateString("en-US", {
            month: "short",
            year: "numeric"
        });
    }

    // ==========================================
    // 27. LOAD REPORTS
    // ==========================================

    async function loadAdminReports() {

        try {

            showReportMessage("Loading reports...", "info");

            const response = await fetch(
                "/api/admin/reports",
                {
                    credentials: "same-origin",
                    cache: "no-store"
                }
            );

            const result = await readJsonResponse(response);

            const summary = result.summary || {};

            const reportRevenue =
                document.getElementById("reportRevenue");

            const reportBookings =
                document.getElementById("reportBookings");

            const reportConfirmed =
                document.getElementById("reportConfirmed");

            const reportPending =
                document.getElementById("reportPending");

            const reportCancelled =
                document.getElementById("reportCancelled");

            const reportCheckedIn =
                document.getElementById("reportCheckedIn");

            if (reportRevenue) {
                reportRevenue.textContent =
                    Number(summary.totalRevenue || 0)
                    .toLocaleString("en-US") + " ETB";
            }

            if (reportBookings) {
                reportBookings.textContent =
                    Number(summary.totalReservations || 0)
                    .toLocaleString("en-US");
            }

            if (reportConfirmed) {
                reportConfirmed.textContent =
                    Number(summary.confirmedReservations || 0)
                    .toLocaleString("en-US");
            }

            if (reportPending) {
                reportPending.textContent =
                    Number(summary.pendingReservations || 0)
                    .toLocaleString("en-US");
            }

            if (reportCancelled) {
                reportCancelled.textContent =
                    Number(summary.cancelledReservations || 0)
                    .toLocaleString("en-US");
            }

            if (reportCheckedIn) {
                reportCheckedIn.textContent =
                    Number(summary.checkedInReservations || 0)
                    .toLocaleString("en-US");
            }

            renderMonthlyBookingsChart(
                result.monthlyBookings || []
            );

            renderPopularRooms(
                result.popularRooms || []
            );

            renderReservationStatusReport(
                result.reservationStatuses || []
            );

            const generatedDate =
                document.getElementById("reportGeneratedDate");

            if (generatedDate) {
                generatedDate.textContent =
                    new Date().toLocaleString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit"
                    });
            }

            showReportMessage("", "");

        } catch (error) {

            console.error("Reports loading error:", error);

            showReportMessage(
                error.message || "Unable to load reports.",
                "error"
            );
        }
    }

    // ==========================================
    // 28. MONTHLY BOOKINGS CHART
    // ==========================================

    function renderMonthlyBookingsChart(monthlyBookings) {

        const canvas =
            document.getElementById("monthlyBookingsChart");

        if (!canvas) return;

        if (typeof Chart === "undefined") {

            showReportMessage(
                "The chart library did not load. Check your internet connection or Chart.js script.",
                "error"
            );

            return;
        }

        const labels = monthlyBookings.map(item =>
            formatReportMonth(item.month)
        );

        const bookingValues = monthlyBookings.map(item =>
            Number(item.totalBookings || 0)
        );

        if (monthlyBookingsChart) {
            monthlyBookingsChart.destroy();
        }

        monthlyBookingsChart = new Chart(canvas, {

            type: "bar",

            data: {
                labels,

                datasets: [{
                    label: "Number of Bookings",
                    data: bookingValues,
                    borderWidth: 1,
                    borderRadius: 7
                }]
            },

            options: {

                responsive: true,
                maintainAspectRatio: false,

                plugins: {

                    legend: {
                        display: true,
                        position: "top"
                    },

                    tooltip: {
                        callbacks: {
                            label: context =>
                                `${context.parsed.y} bookings`
                        }
                    }
                },

                scales: {

                    y: {
                        beginAtZero: true,
                        ticks: {
                            precision: 0
                        },
                        title: {
                            display: true,
                            text: "Bookings"
                        }
                    },

                    x: {
                        title: {
                            display: true,
                            text: "Month"
                        }
                    }
                }
            }
        });
    }

    // ==========================================
    // 29. POPULAR ROOMS REPORT
    // ==========================================

    function renderPopularRooms(rooms) {

        const tableBody =
            document.getElementById("popularRoomsTable");

        if (!tableBody) return;

        if (!rooms.length) {

            tableBody.innerHTML = `
                <tr>
                    <td colspan="4">No room booking data available.</td>
                </tr>
            `;

            return;
        }

        tableBody.innerHTML = rooms.map(room => `
            <tr>
                <td>${escapeHTML(room.room_number)}</td>
                <td>${escapeHTML(room.room_type)}</td>
                <td>
                    ${Number(room.totalBookings || 0)
                        .toLocaleString("en-US")}
                </td>
                <td>
                    ${Number(room.totalRevenue || 0)
                        .toLocaleString("en-US")} ETB
                </td>
            </tr>
        `).join("");
    }

    // ==========================================
    // 30. RESERVATION STATUS REPORT
    // ==========================================

    function renderReservationStatusReport(statuses) {

        const container =
            document.getElementById("reservationStatusReport");

        if (!container) return;

        if (!statuses.length) {

            container.innerHTML =
                "<p>No reservation status data available.</p>";

            return;
        }

        const total = statuses.reduce((sum, item) => {
            return sum + Number(item.total || 0);
        }, 0);

        container.innerHTML = statuses.map(item => {

            const status =
                String(item.status || "unknown").toLowerCase();

            const count = Number(item.total || 0);

            const percentage = total > 0
                ? Math.round((count / total) * 100)
                : 0;

            const readableStatus =
                status.replace(/_/g, " ").toUpperCase();

            return `
                <div class="status-report-item">

                    <div class="status-report-heading">
                        <span>${escapeHTML(readableStatus)}</span>
                        <strong>${count} (${percentage}%)</strong>
                    </div>

                    <div class="status-report-track">
                        <div
                            class="status-report-fill status-${escapeHTML(status)}"
                            style="width: ${percentage}%">
                        </div>
                    </div>

                </div>
            `;

        }).join("");
    }

    // ==========================================
    // 31. PRINT REPORT
    // ==========================================

    if (printReportButton) {

        printReportButton.addEventListener("click", () => {
            window.print();
        });
    }

    // ==========================================
    // 32. CHANGE ADMIN PASSWORD
    // ==========================================

    const changePasswordForm =
        document.getElementById("changePasswordForm");

    if (changePasswordForm) {

        changePasswordForm.addEventListener("submit", async event => {

            event.preventDefault();

            const currentPassword =
                document.getElementById("currentPassword").value;

            const newPassword =
                document.getElementById("newPassword").value;

            const confirmNewPassword =
                document.getElementById("confirmNewPassword").value;

            const message =
                document.getElementById("passwordSettingsMessage");

            if (!message) return;

            if (newPassword !== confirmNewPassword) {

                message.textContent = "New passwords do not match.";
                message.style.color = "red";
                return;
            }

            if (newPassword.length < 8) {

                message.textContent =
                    "Your new password must contain at least 8 characters.";

                message.style.color = "red";
                return;
            }

            try {

                const response = await fetch(
                    "/api/admin/change-password",
                    {
                        method: "PUT",
                        credentials: "same-origin",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            current_password: currentPassword,
                            new_password: newPassword
                        })
                    }
                );

                const data = await readJsonResponse(response);

                message.textContent = data.message;
                message.style.color = "green";

                changePasswordForm.reset();

            } catch (error) {

                message.textContent = error.message;
                message.style.color = "red";
            }
        });
    }

    // ==========================================
    // 33. HOTEL INFORMATION SETTINGS
    // ==========================================

    const hotelSettingsForm =
        document.getElementById("hotelSettingsForm");

    async function loadHotelSettings() {

        try {

            const response = await fetch(
                "/api/admin/hotel-settings",
                {
                    credentials: "same-origin",
                    cache: "no-store"
                }
            );

            const data = await readJsonResponse(response);

            const hotelName =
                document.getElementById("hotelName");

            const hotelEmail =
                document.getElementById("hotelEmail");

            const hotelPhone =
                document.getElementById("hotelPhone");

            const hotelLocation =
                document.getElementById("hotelLocation");

            if (hotelName) {
                hotelName.value = data.settings.hotel_name || "";
            }

            if (hotelEmail) {
                hotelEmail.value = data.settings.hotel_email || "";
            }

            if (hotelPhone) {
                hotelPhone.value = data.settings.hotel_phone || "";
            }

            if (hotelLocation) {
                hotelLocation.value = data.settings.hotel_location || "";
            }

        } catch (error) {

            console.error("Hotel settings error:", error);
        }
    }

    if (hotelSettingsForm) {

        hotelSettingsForm.addEventListener("submit", async event => {

            event.preventDefault();

            const message =
                document.getElementById("hotelSettingsMessage");

            const hotelInformation = {

                hotel_name:
                    document.getElementById("hotelName").value.trim(),

                hotel_email:
                    document.getElementById("hotelEmail").value.trim(),

                hotel_phone:
                    document.getElementById("hotelPhone").value.trim(),

                hotel_location:
                    document.getElementById("hotelLocation").value.trim()
            };

            try {

                const response = await fetch(
                    "/api/admin/hotel-settings",
                    {
                        method: "PUT",
                        credentials: "same-origin",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(hotelInformation)
                    }
                );

                const data = await readJsonResponse(response);

                if (message) {
                    message.textContent = data.message;
                    message.style.color = "green";
                }

                await loadHotelSettings();

            } catch (error) {

                if (message) {
                    message.textContent = error.message;
                    message.style.color = "red";
                }
            }
        });
    }

    // ==========================================
    // 34. PAYMENT ACCOUNTS - RENDER ACCOUNT CARD
    // ==========================================

    function isPaymentAccountActive(account) {

        return (
            account.is_active === true ||
            Number(account.is_active) === 1
        );
    }

    function renderPaymentAccountCard(account) {

        const id = Number(account.id);

        const active = isPaymentAccountActive(account);

        const status = active ? "active" : "inactive";

        const accountType =
            String(account.account_type || "").toLowerCase();

        const typeLabel =
            accountType === "bank" ? "BANK ACCOUNT" : "DIGITAL WALLET";

        return `
            <article class="payment-account-card ${status}">

                <div class="payment-account-card-header">

                    <div>
                        <h3>${escapeHTML(account.provider_name)}</h3>
                        <small>${typeLabel}</small>
                    </div>

                    <span class="payment-account-status ${status}">
                        ${active ? "ACTIVE" : "INACTIVE"}
                    </span>

                </div>

                <div class="payment-account-details">

                    <p>
                        <strong>Account Holder:</strong>
                        ${escapeHTML(account.account_holder)}
                    </p>

                    <p>
                        <strong>Account Number:</strong>
                        ${escapeHTML(account.account_number)}
                    </p>

                    ${
                        account.branch_name
                            ? `
                                <p>
                                    <strong>Branch:</strong>
                                    ${escapeHTML(account.branch_name)}
                                </p>
                            `
                            : ""
                    }

                </div>

                <div class="payment-account-actions">

                    <button
                        type="button"
                        class="payment-edit-btn"
                        data-payment-action="edit"
                        data-id="${id}">
                        Edit
                    </button>

                    <button
                        type="button"
                        class="payment-toggle-btn"
                        data-payment-action="toggle"
                        data-id="${id}">
                        ${active ? "Deactivate" : "Activate"}
                    </button>

                    <button
                        type="button"
                        class="payment-delete-btn"
                        data-payment-action="delete"
                        data-id="${id}">
                        Delete
                    </button>

                </div>

            </article>
        `;
    }

    // ==========================================
    // 35. RENDER BANK AND WALLET ACCOUNTS
    // ==========================================

    function renderPaymentAccounts() {

        const bankAccounts = allPaymentAccounts.filter(account =>
            String(account.account_type).toLowerCase() === "bank"
        );

        const walletAccounts = allPaymentAccounts.filter(account =>
            String(account.account_type).toLowerCase() === "wallet"
        );

        if (bankAccountsContainer) {

            bankAccountsContainer.innerHTML =
                bankAccounts.length > 0
                    ? bankAccounts.map(renderPaymentAccountCard).join("")
                    : `
                        <div class="payment-empty-state">
                            <p>No bank accounts have been added yet.</p>
                        </div>
                    `;
        }

        if (walletAccountsContainer) {

            walletAccountsContainer.innerHTML =
                walletAccounts.length > 0
                    ? walletAccounts.map(renderPaymentAccountCard).join("")
                    : `
                        <div class="payment-empty-state">
                            <p>No digital wallet accounts have been added yet.</p>
                        </div>
                    `;
        }
    }

    // ==========================================
    // 36. LOAD PAYMENT ACCOUNTS
    // ==========================================

    async function loadPaymentAccounts() {

        if (!bankAccountsContainer && !walletAccountsContainer) {
            return;
        }

        try {

            if (bankAccountsContainer) {
                bankAccountsContainer.innerHTML =
                    "<p>Loading bank accounts...</p>";
            }

            if (walletAccountsContainer) {
                walletAccountsContainer.innerHTML =
                    "<p>Loading wallet accounts...</p>";
            }

            const response = await fetch(
                "/api/admin/payment-accounts",
                {
                    method: "GET",
                    credentials: "same-origin",
                    cache: "no-store"
                }
            );

            const result = await readJsonResponse(response);

            allPaymentAccounts = result.accounts || [];

            renderPaymentAccounts();

            showPaymentAccountMessage("", "");

        } catch (error) {

            console.error("Load payment accounts error:", error);

            if (bankAccountsContainer) {
                bankAccountsContainer.innerHTML =
                    "<p>Unable to load bank accounts.</p>";
            }

            if (walletAccountsContainer) {
                walletAccountsContainer.innerHTML =
                    "<p>Unable to load wallet accounts.</p>";
            }

            showPaymentAccountMessage(
                error.message,
                "error"
            );
        }
    }

    // ==========================================
    // 37. RESET PAYMENT ACCOUNT FORM
    // ==========================================

    function resetPaymentAccountForm() {

        if (paymentAccountForm) {
            paymentAccountForm.reset();
        }

        if (paymentAccountId) {
            paymentAccountId.value = "";
        }

        if (savePaymentAccountButton) {
            savePaymentAccountButton.textContent =
                "Save Payment Account";

            savePaymentAccountButton.disabled = false;
        }

        if (cancelPaymentAccountEdit) {
            cancelPaymentAccountEdit.style.display = "none";
            cancelPaymentAccountEdit.hidden = true;
        }

        showPaymentAccountFormMessage("", "");
    }

    // ==========================================
    // 38. EDIT PAYMENT ACCOUNT
    // ==========================================

    function editPaymentAccount(accountId) {

        const account = allPaymentAccounts.find(item =>
            Number(item.id) === accountId
        );

        if (!account) {

            showPaymentAccountMessage(
                "Payment account could not be found.",
                "error"
            );

            return;
        }

        if (paymentAccountId) {
            paymentAccountId.value = account.id;
        }

        if (paymentAccountType) {
            paymentAccountType.value = account.account_type;
        }

        if (paymentProviderName) {
            paymentProviderName.value = account.provider_name || "";
        }

        if (paymentAccountHolder) {
            paymentAccountHolder.value = account.account_holder || "";
        }

        if (paymentAccountNumber) {
            paymentAccountNumber.value = account.account_number || "";
        }

        if (paymentBranchName) {
            paymentBranchName.value = account.branch_name || "";
        }

        if (savePaymentAccountButton) {
            savePaymentAccountButton.textContent =
                "Update Payment Account";
        }

        if (cancelPaymentAccountEdit) {
            cancelPaymentAccountEdit.hidden = false;
            cancelPaymentAccountEdit.style.display = "inline-block";
        }

        showPaymentAccountFormMessage(
            `Editing ${account.provider_name} account.`,
            "success"
        );

        if (paymentAccountForm) {
            paymentAccountForm.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        }
    }

    // ==========================================
    // 39. ADD OR UPDATE PAYMENT ACCOUNT
    // ==========================================

    if (paymentAccountForm) {

        paymentAccountForm.addEventListener(
            "submit",
            async event => {

                event.preventDefault();

                const accountId =
                    paymentAccountId
                        ? paymentAccountId.value.trim()
                        : "";

                const accountData = {

                    account_type:
                        paymentAccountType
                            ? paymentAccountType.value.trim()
                            : "",

                    provider_name:
                        paymentProviderName
                            ? paymentProviderName.value.trim()
                            : "",

                    account_holder:
                        paymentAccountHolder
                            ? paymentAccountHolder.value.trim()
                            : "",

                    account_number:
                        paymentAccountNumber
                            ? paymentAccountNumber.value.trim()
                            : "",

                    branch_name:
                        paymentBranchName
                            ? paymentBranchName.value.trim()
                            : ""
                };

                if (
                    !accountData.account_type ||
                    !accountData.provider_name ||
                    !accountData.account_holder ||
                    !accountData.account_number
                ) {

                    showPaymentAccountFormMessage(
                        "Please complete all required account fields.",
                        "error"
                    );

                    return;
                }

                if (
                    !["bank", "wallet"].includes(
                        accountData.account_type
                    )
                ) {

                    showPaymentAccountFormMessage(
                        "Please select a valid account type.",
                        "error"
                    );

                    return;
                }

                const isEditing = Boolean(accountId);

                try {

                    if (savePaymentAccountButton) {
                        savePaymentAccountButton.disabled = true;
                        savePaymentAccountButton.textContent =
                            isEditing ? "Updating..." : "Saving...";
                    }

                    const response = await fetch(
                        isEditing
                            ? `/api/admin/payment-accounts/${encodeURIComponent(accountId)}`
                            : "/api/admin/payment-accounts",
                        {
                            method: isEditing ? "PUT" : "POST",
                            credentials: "same-origin",
                            headers: {
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify(accountData)
                        }
                    );

                    const result = await readJsonResponse(response);

                    resetPaymentAccountForm();

                    showPaymentAccountMessage(
                        result.message ||
                        (
                            isEditing
                                ? "Payment account updated successfully."
                                : "Payment account added successfully."
                        ),
                        "success"
                    );

                    await loadPaymentAccounts();

                } catch (error) {

                    console.error(
                        "Save payment account error:",
                        error
                    );

                    showPaymentAccountFormMessage(
                        error.message,
                        "error"
                    );

                } finally {

                    if (savePaymentAccountButton) {
                        savePaymentAccountButton.disabled = false;

                        savePaymentAccountButton.textContent =
                            paymentAccountId && paymentAccountId.value
                                ? "Update Payment Account"
                                : "Save Payment Account";
                    }
                }
            }
        );
    }

    // ==========================================
    // 40. CANCEL PAYMENT ACCOUNT EDITING
    // ==========================================

    if (cancelPaymentAccountEdit) {

        cancelPaymentAccountEdit.addEventListener("click", () => {

            resetPaymentAccountForm();
        });
    }

    // ==========================================
    // 41. ACTIVATE OR DEACTIVATE ACCOUNT
    // ==========================================

    async function togglePaymentAccount(accountId, button) {

        const account = allPaymentAccounts.find(item =>
            Number(item.id) === accountId
        );

        if (!account) return;

        const currentlyActive =
            isPaymentAccountActive(account);

        const newStatus = !currentlyActive;

        const actionText =
            newStatus ? "activate" : "deactivate";

        const approved = window.confirm(
            `Are you sure you want to ${actionText} ${account.provider_name}?`
        );

        if (!approved) return;

        try {

            button.disabled = true;
            button.textContent = "Updating...";

            const response = await fetch(
                `/api/admin/payment-accounts/${accountId}/status`,
                {
                    method: "PATCH",
                    credentials: "same-origin",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        is_active: newStatus
                    })
                }
            );

            const result = await readJsonResponse(response);

            showPaymentAccountMessage(
                result.message,
                "success"
            );

            await loadPaymentAccounts();

        } catch (error) {

            console.error("Payment account status error:", error);

            showPaymentAccountMessage(
                error.message,
                "error"
            );

            button.disabled = false;
            button.textContent =
                currentlyActive ? "Deactivate" : "Activate";
        }
    }

    // ==========================================
    // 42. DELETE PAYMENT ACCOUNT
    // ==========================================

    async function deletePaymentAccount(accountId, button) {

        const account = allPaymentAccounts.find(item =>
            Number(item.id) === accountId
        );

        if (!account) return;

        const approved = window.confirm(
            `Are you sure you want to permanently delete the ${account.provider_name} account?\n\nThis action cannot be undone.`
        );

        if (!approved) return;

        try {

            button.disabled = true;
            button.textContent = "Deleting...";

            const response = await fetch(
                `/api/admin/payment-accounts/${accountId}`,
                {
                    method: "DELETE",
                    credentials: "same-origin"
                }
            );

            const result = await readJsonResponse(response);

            if (
                paymentAccountId &&
                Number(paymentAccountId.value) === accountId
            ) {
                resetPaymentAccountForm();
            }

            showPaymentAccountMessage(
                result.message || "Payment account deleted successfully.",
                "success"
            );

            await loadPaymentAccounts();

        } catch (error) {

            console.error("Delete payment account error:", error);

            showPaymentAccountMessage(
                error.message,
                "error"
            );

            button.disabled = false;
            button.textContent = "Delete";
        }
    }

    // ==========================================
    // 43. PAYMENT ACCOUNT ACTION BUTTONS
    // ==========================================

    function handlePaymentAccountAction(event) {

        const button =
            event.target.closest("button[data-payment-action]");

        if (!button) return;

        const accountId = Number(button.dataset.id);

        const action = button.dataset.paymentAction;

        if (
            !Number.isSafeInteger(accountId) ||
            accountId < 1
        ) {
            return;
        }

        if (action === "edit") {

            editPaymentAccount(accountId);

        } else if (action === "toggle") {

            togglePaymentAccount(accountId, button);

        } else if (action === "delete") {

            deletePaymentAccount(accountId, button);
        }
    }

    if (bankAccountsContainer) {

        bankAccountsContainer.addEventListener(
            "click",
            handlePaymentAccountAction
        );
    }

    if (walletAccountsContainer) {

        walletAccountsContainer.addEventListener(
            "click",
            handlePaymentAccountAction
        );
    }

    // ==========================================
    // 44. REFRESH PAYMENT ACCOUNTS
    // ==========================================

    if (refreshPaymentAccounts) {

        refreshPaymentAccounts.addEventListener(
            "click",
            async () => {

                refreshPaymentAccounts.disabled = true;
                refreshPaymentAccounts.textContent = "Refreshing...";

                await loadPaymentAccounts();

                refreshPaymentAccounts.disabled = false;
                refreshPaymentAccounts.textContent =
                    "Refresh Payment Accounts";
            }
        );
    }

    // ==========================================
    // 45. ADMIN LOGOUT
    // ==========================================

    if (logoutButton) {

        logoutButton.addEventListener("click", async () => {

            try {

                const response = await fetch(
                    "/api/auth/logout",
                    {
                        method: "POST",
                        credentials: "same-origin"
                    }
                );

                if (!response.ok) {
                    throw new Error("Logout failed.");
                }

                window.location.href = "/login.html";

            } catch (error) {

                alert("Unable to log out. Please try again.");

                console.error("Logout error:", error);
            }
        });
    }

    // ==========================================
    // 46. INITIALIZE ADMIN DASHBOARD
    // ==========================================

    async function initializeDashboard() {

        const isAdmin = await checkAdminAccess();

        if (!isAdmin) return;

        await loadAdminProfile();

        await Promise.all([
            loadAdminStats(),
            loadAdminReservations(),
            loadAdminRooms(),
            loadAdminCustomers(),
            loadAdminReports(),
            loadHotelSettings(),
            loadPaymentAccounts()
        ]);
    }

    initializeDashboard();

});
