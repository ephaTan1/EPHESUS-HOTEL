
// ==========================================
// EPHESUS HOTEL - RESERVATION JAVASCRIPT
// MULTIPLE BANK ACCOUNTS & DIGITAL WALLETS
// PAYMENT ACCOUNT SELECTION
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // 1. GET HTML ELEMENTS
    // ==========================================

    const reservationForm = document.getElementById("reservationForm");
    const roomSelect = document.getElementById("roomId");
    const checkInInput = document.getElementById("checkIn");
    const checkOutInput = document.getElementById("checkOut");
    const guestsSelect = document.getElementById("guests");
    const specialRequestsInput = document.getElementById("specialRequests");

    const totalPriceElement = document.getElementById("totalPrice");
    const stayDurationElement = document.getElementById("stayDuration");
    const messageElement = document.getElementById("reservationMessage");
    const submitButton = document.getElementById("submitReservation");

    // PAYMENT ELEMENTS

    const paymentReferenceInput = document.getElementById("paymentReference");
    const paymentScreenshotInput = document.getElementById("paymentScreenshot");
    const paymentPreview = document.getElementById("paymentPreview");
    const paymentFileMessage = document.getElementById("paymentFileMessage");
    const paymentAmountElement = document.getElementById("paymentAmount");

    // PAYMENT ACCOUNT ELEMENTS

    const bankAccountsContainer = document.getElementById("bankAccountsContainer");
    const walletAccountsContainer = document.getElementById("walletAccountsContainer");
    const paymentAccountsMessage = document.getElementById("paymentAccountsMessage");

    // CHECK REQUIRED ELEMENTS

    if (
        !reservationForm ||
        !roomSelect ||
        !checkInInput ||
        !checkOutInput ||
        !guestsSelect ||
        !specialRequestsInput ||
        !totalPriceElement ||
        !stayDurationElement ||
        !messageElement ||
        !submitButton ||
        !paymentReferenceInput ||
        !paymentScreenshotInput ||
        !paymentPreview ||
        !paymentFileMessage ||
        !bankAccountsContainer ||
        !walletAccountsContainer ||
        !paymentAccountsMessage
    ) {
        console.error("One or more reservation HTML elements are missing.");
        return;
    }

    // ==========================================
    // 2. INITIAL VARIABLES
    // ==========================================

    let availableRooms = [];
    let selectedRoom = null;
    let previewObjectURL = null;

    let availablePaymentAccounts = [];

    const urlParams = new URLSearchParams(window.location.search);

    const requestedRoomId = urlParams.get("roomId");
    const requestedCheckIn = urlParams.get("checkIn");
    const requestedCheckOut = urlParams.get("checkOut");
    const requestedGuests = Number(urlParams.get("guests"));

    // ==========================================
    // 3. GET TODAY'S LOCAL DATE
    // ==========================================

    function getLocalDate(date = new Date()) {

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;

    }

    // ==========================================
    // 4. DISPLAY MESSAGE
    // ==========================================

    function showMessage(message, type) {

        messageElement.textContent = message;
        messageElement.className = `reservation-message ${type}`;

    }

    // ==========================================
    // 5. CLEAR MESSAGE
    // ==========================================

    function clearMessage() {

        messageElement.textContent = "";
        messageElement.className = "reservation-message";

    }

    // ==========================================
    // 6. CALCULATE NUMBER OF NIGHTS
    // ==========================================

    function calculateNights() {

        if (!checkInInput.value || !checkOutInput.value) {
            return 0;
        }

        const start = new Date(`${checkInInput.value}T00:00:00`);
        const end = new Date(`${checkOutInput.value}T00:00:00`);

        return Math.round(
            (end - start) / (1000 * 60 * 60 * 24)
        );

    }

    // ==========================================
    // 7. FORMAT CURRENCY
    // ==========================================

    function formatCurrency(amount) {

        return Number(amount).toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

    }

    // ==========================================
    // 8. UPDATE PRICE SUMMARY
    // ==========================================

    function updatePrice() {

        const nights = calculateNights();

        if (!selectedRoom || nights < 1) {

            totalPriceElement.textContent = "ETB 0.00";

            stayDurationElement.textContent =
                "Select your room and dates.";

            if (paymentAmountElement) {
                paymentAmountElement.textContent = "ETB 0.00";
            }

            return;

        }

        const price = Number(selectedRoom.price_per_night);
        const total = price * nights;

        const formattedTotal = formatCurrency(total);

        totalPriceElement.textContent =
            `ETB ${formattedTotal}`;

        stayDurationElement.textContent =
            `${nights} night${nights === 1 ? "" : "s"} × ETB ${price.toLocaleString("en-US")} per night`;

        if (paymentAmountElement) {

            paymentAmountElement.textContent =
                `ETB ${formattedTotal}`;

        }

    }

    // ==========================================
    // 9. ESCAPE HTML
    // ==========================================

    function escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, character => {

            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return entities[character];

        });

    }

    // ==========================================
    // 10. DISPLAY PAYMENT ACCOUNT MESSAGE
    // ==========================================

    function showPaymentAccountsMessage(message, type = "") {

        paymentAccountsMessage.textContent = message;

        paymentAccountsMessage.className =
            type ? `payment-accounts-message ${type}` : "payment-accounts-message";

    }

    // ==========================================
    // 11. RENDER PAYMENT ACCOUNT CARD
    // ==========================================

    function renderPaymentAccount(account) {

        const provider = escapeHTML(account.provider_name);
        const holder = escapeHTML(account.account_holder);
        const accountNumber = escapeHTML(account.account_number);
        const branch = escapeHTML(account.branch_name);
        const accountId = escapeHTML(account.id);
        const accountType = String(account.account_type).toLowerCase();

        return `
            <div class="customer-payment-account">

                <div class="customer-payment-account-header">

                    <h4>${provider}</h4>

                    <span class="customer-payment-account-type">
                        ${accountType === "bank" ? "BANK" : "DIGITAL WALLET"}
                    </span>

                </div>

                <div class="payment-detail">
                    <span>Account Holder</span>
                    <strong>${holder}</strong>
                </div>

                <div class="payment-detail">
                    <span>Account Number</span>
                    <strong>${accountNumber}</strong>
                </div>

                ${
                    branch
                        ? `
                            <div class="payment-detail">
                                <span>Branch</span>
                                <strong>${branch}</strong>
                            </div>
                        `
                        : ""
                }

                <button
                    type="button"
                    class="copy-payment-account"
                    data-account-number="${accountNumber}"
                >
                    Copy Account Number
                </button>

                <label class="payment-account-choice">

                    <input
                        type="radio"
                        name="paymentAccountId"
                        value="${accountId}"
                        required
                    >

                    <span>I paid using this account</span>

                </label>

            </div>
        `;

    }

    // ==========================================
    // 12. LOAD ACTIVE PAYMENT ACCOUNTS
    // ==========================================

    async function loadPaymentAccounts() {

        bankAccountsContainer.innerHTML =
            "<p>Loading bank accounts...</p>";

        walletAccountsContainer.innerHTML =
            "<p>Loading digital wallets...</p>";

        showPaymentAccountsMessage("");

        try {

            const response = await fetch("/api/payment-accounts", {
                method: "GET",
                credentials: "same-origin",
                headers: {
                    "Accept": "application/json"
                }
            });

            const result = await response.json();

            if (!response.ok || !result.success) {

                throw new Error(
                    result.message || "Unable to load payment accounts."
                );

            }

            availablePaymentAccounts = Array.isArray(result.accounts)
                ? result.accounts.filter(account =>
                    account &&
                    account.id &&
                    account.provider_name &&
                    account.account_holder &&
                    account.account_number &&
                    ["bank", "wallet"].includes(
                        String(account.account_type).toLowerCase()
                    )
                )
                : [];

            const bankAccounts = availablePaymentAccounts.filter(
                account =>
                    String(account.account_type).toLowerCase() === "bank"
            );

            const walletAccounts = availablePaymentAccounts.filter(
                account =>
                    String(account.account_type).toLowerCase() === "wallet"
            );

            if (bankAccounts.length > 0) {

                bankAccountsContainer.innerHTML =
                    bankAccounts.map(renderPaymentAccount).join("");

            } else {

                bankAccountsContainer.innerHTML = `
                    <p class="payment-empty-state">
                        No active bank accounts are currently available.
                    </p>
                `;

            }

            if (walletAccounts.length > 0) {

                walletAccountsContainer.innerHTML =
                    walletAccounts.map(renderPaymentAccount).join("");

            } else {

                walletAccountsContainer.innerHTML = `
                    <p class="payment-empty-state">
                        No active digital wallets are currently available.
                    </p>
                `;

            }

            if (availablePaymentAccounts.length === 0) {

                showPaymentAccountsMessage(
                    "The hotel has not configured any active payment accounts yet.",
                    "error"
                );

            }

        } catch (error) {

            console.error("Payment account loading error:", error);

            availablePaymentAccounts = [];

            bankAccountsContainer.innerHTML =
                "<p>Unable to load bank accounts.</p>";

            walletAccountsContainer.innerHTML =
                "<p>Unable to load digital wallets.</p>";

            showPaymentAccountsMessage(
                "Unable to load payment accounts. Please refresh the page or contact the hotel.",
                "error"
            );

        }

    }

    // ==========================================
    // 13. COPY PAYMENT ACCOUNT NUMBER
    // ==========================================

    async function copyAccountNumber(accountNumber, button) {

        try {

            if (navigator.clipboard && window.isSecureContext) {

                await navigator.clipboard.writeText(accountNumber);

            } else {

                const temporaryInput = document.createElement("textarea");

                temporaryInput.value = accountNumber;
                temporaryInput.style.position = "fixed";
                temporaryInput.style.opacity = "0";

                document.body.appendChild(temporaryInput);

                temporaryInput.select();

                const copied = document.execCommand("copy");

                temporaryInput.remove();

                if (!copied) {
                    throw new Error("Copy operation was unsuccessful.");
                }

            }

            const originalText = button.textContent;

            button.textContent = "Copied ✓";
            button.disabled = true;

            setTimeout(() => {

                button.textContent = originalText;
                button.disabled = false;

            }, 1800);

        } catch (error) {

            console.error("Account copy error:", error);

            showPaymentAccountsMessage(
                "Unable to copy automatically. Please copy the account number manually.",
                "error"
            );

        }

    }

    // ==========================================
    // 14. PAYMENT ACCOUNT COPY BUTTON EVENTS
    // ==========================================

    document.addEventListener("click", event => {

        const button = event.target.closest(".copy-payment-account");

        if (!button) {
            return;
        }

        const accountNumber = button.dataset.accountNumber;

        if (!accountNumber) {
            return;
        }

        copyAccountNumber(accountNumber, button);

    });

    // ==========================================
    // 15. LOAD AVAILABLE ROOMS
    // ==========================================

    async function loadRooms() {

        try {

            roomSelect.innerHTML =
                '<option value="">Loading available rooms...</option>';

            const response = await fetch("/api/rooms", {
                credentials: "same-origin"
            });

            const result = await response.json();

            if (!response.ok || !result.success) {

                throw new Error(
                    result.message || "Unable to load rooms."
                );

            }

            availableRooms = Array.isArray(result.rooms)
                ? result.rooms.filter(room =>
                    String(room.status).toLowerCase() === "available"
                )
                : [];

            roomSelect.innerHTML =
                '<option value="">Choose a room</option>';

            if (availableRooms.length === 0) {

                roomSelect.innerHTML =
                    '<option value="">No rooms available</option>';

                selectedRoom = null;

                updatePrice();

                return;

            }

            availableRooms.forEach(room => {

                const option = document.createElement("option");

                option.value = room.id;

                option.textContent =
                    `${room.room_type} - Room ${room.room_number} | ` +
                    `ETB ${Number(room.price_per_night).toLocaleString("en-US")} / night`;

                roomSelect.appendChild(option);

            });

            if (requestedRoomId) {

                const matchingRoom = availableRooms.find(
                    room => String(room.id) === requestedRoomId
                );

                if (matchingRoom) {

                    roomSelect.value = requestedRoomId;

                    updateSelectedRoom();

                } else {

                    showMessage(
                        "The selected room is no longer available. Please choose another room.",
                        "error"
                    );

                }

            }

            if (
                selectedRoom &&
                Number.isInteger(requestedGuests) &&
                requestedGuests >= 1 &&
                requestedGuests <= Number(selectedRoom.capacity)
            ) {

                guestsSelect.value = String(requestedGuests);

            }

            updatePrice();

        } catch (error) {

            console.error("Room loading error:", error);

            roomSelect.innerHTML =
                '<option value="">Unable to load rooms</option>';

            showMessage(
                "Unable to load available rooms. Please refresh the page.",
                "error"
            );

        }

    }

    // ==========================================
    // 16. UPDATE SELECTED ROOM
    // ==========================================

    function updateSelectedRoom() {

        const roomId = Number(roomSelect.value);

        selectedRoom = availableRooms.find(
            room => Number(room.id) === roomId
        ) || null;

        guestsSelect.innerHTML =
            '<option value="">Select guests</option>';

        if (!selectedRoom) {

            updatePrice();

            return;

        }

        const capacity = Number(selectedRoom.capacity);

        for (let guest = 1; guest <= capacity; guest++) {

            const option = document.createElement("option");

            option.value = guest;
            option.textContent =
                `${guest} Guest${guest === 1 ? "" : "s"}`;

            guestsSelect.appendChild(option);

        }

        const initialGuests =
            Number.isInteger(requestedGuests) &&
            requestedGuests >= 1 &&
            requestedGuests <= capacity
                ? requestedGuests
                : Math.min(2, capacity);

        guestsSelect.value = String(initialGuests);

        updatePrice();

    }

    // ==========================================
    // 17. SET MINIMUM DATES
    // ==========================================

    const today = getLocalDate();

    checkInInput.min = today;
    checkOutInput.min = today;

    // ==========================================
    // 18. READ CHECK-IN DATE FROM URL
    // ==========================================

    if (
        /^\d{4}-\d{2}-\d{2}$/.test(requestedCheckIn || "") &&
        requestedCheckIn >= today
    ) {

        checkInInput.value = requestedCheckIn;

    }

    // ==========================================
    // 19. READ CHECK-OUT DATE FROM URL
    // ==========================================

    if (
        /^\d{4}-\d{2}-\d{2}$/.test(requestedCheckOut || "") &&
        requestedCheckOut > (checkInInput.value || today)
    ) {

        checkOutInput.value = requestedCheckOut;

    }

    if (checkInInput.value) {

        const nextDay = new Date(`${checkInInput.value}T00:00:00`);

        nextDay.setDate(nextDay.getDate() + 1);

        checkOutInput.min = getLocalDate(nextDay);

    }

    // ==========================================
    // 20. CHECK-IN DATE CHANGED
    // ==========================================

    checkInInput.addEventListener("change", () => {

        clearMessage();

        const checkIn = checkInInput.value;

        if (checkIn) {

            const nextDay = new Date(`${checkIn}T00:00:00`);

            nextDay.setDate(nextDay.getDate() + 1);

            const minimumCheckout = getLocalDate(nextDay);

            checkOutInput.min = minimumCheckout;

            if (
                checkOutInput.value &&
                checkOutInput.value <= checkIn
            ) {

                checkOutInput.value = "";

            }

        }

        updatePrice();

    });

    // ==========================================
    // 21. CHECK-OUT DATE CHANGED
    // ==========================================

    checkOutInput.addEventListener("change", () => {

        clearMessage();

        updatePrice();

    });

    // ==========================================
    // 22. ROOM CHANGED
    // ==========================================

    roomSelect.addEventListener("change", () => {

        clearMessage();

        updateSelectedRoom();

    });

    // ==========================================
    // 23. GUEST COUNT CHANGED
    // ==========================================

    guestsSelect.addEventListener("change", clearMessage);

    // ==========================================
    // 24. PAYMENT SCREENSHOT PREVIEW
    // ==========================================

    paymentScreenshotInput.addEventListener("change", () => {

        clearMessage();

        const file = paymentScreenshotInput.files[0];

        if (previewObjectURL) {

            URL.revokeObjectURL(previewObjectURL);

            previewObjectURL = null;

        }

        paymentPreview.removeAttribute("src");
        paymentPreview.style.display = "none";

        paymentFileMessage.textContent = "";

        if (!file) {
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {

            paymentScreenshotInput.value = "";

            paymentFileMessage.textContent =
                "Please select a JPG, PNG or WEBP image.";

            paymentFileMessage.style.color = "#dc2626";

            return;

        }

        const maximumSize = 5 * 1024 * 1024;

        if (file.size > maximumSize) {

            paymentScreenshotInput.value = "";

            paymentFileMessage.textContent =
                "Image is too large. Maximum allowed size is 5 MB.";

            paymentFileMessage.style.color = "#dc2626";

            return;

        }

        previewObjectURL = URL.createObjectURL(file);

        paymentPreview.src = previewObjectURL;
        paymentPreview.style.display = "block";

        paymentFileMessage.textContent =
            `Selected: ${file.name}`;

        paymentFileMessage.style.color = "#16a34a";

    });

    // ==========================================
    // 25. SUBMIT RESERVATION WITH PAYMENT
    // ==========================================

    reservationForm.addEventListener("submit", async event => {

        event.preventDefault();

        clearMessage();

        const roomId = roomSelect.value;
        const checkIn = checkInInput.value;
        const checkOut = checkOutInput.value;
        const guests = guestsSelect.value;
        const specialRequests = specialRequestsInput.value.trim();

        const paymentReference =
            paymentReferenceInput.value.trim();

        const selectedPaymentAccount =
            reservationForm.querySelector(
                'input[name="paymentAccountId"]:checked'
            );

        const paymentScreenshot =
            paymentScreenshotInput.files[0];

        // CHECK REQUIRED RESERVATION FIELDS

        if (!roomId || !checkIn || !checkOut || !guests) {

            showMessage(
                "Please complete all required reservation fields.",
                "error"
            );

            return;

        }

        // CHECK CHECK-IN DATE

        if (checkIn < getLocalDate()) {

            showMessage(
                "Check-in date cannot be in the past.",
                "error"
            );

            return;

        }

        // CHECK CHECK-OUT DATE

        if (checkOut <= checkIn) {

            showMessage(
                "Check-out must be after check-in.",
                "error"
            );

            return;

        }

        // CHECK SELECTED ROOM

        if (!selectedRoom) {

            showMessage(
                "Please select a valid room.",
                "error"
            );

            return;

        }

        // CHECK ROOM CAPACITY

        if (Number(guests) > Number(selectedRoom.capacity)) {

            showMessage(
                "The selected room does not have enough capacity.",
                "error"
            );

            return;

        }

        // CHECK SPECIAL REQUEST LENGTH

        if (specialRequests.length > 1000) {

            showMessage(
                "Special requests cannot exceed 1000 characters.",
                "error"
            );

            return;

        }

        // CHECK NUMBER OF NIGHTS

        const nights = calculateNights();

        if (nights < 1 || nights > 365) {

            showMessage(
                "Reservations must be between 1 and 365 nights.",
                "error"
            );

            return;

        }

        // CHECK ACTIVE PAYMENT ACCOUNTS

        if (availablePaymentAccounts.length === 0) {

            showMessage(
                "Payment accounts are currently unavailable. Please contact the hotel.",
                "error"
            );

            return;

        }

        // CHECK SELECTED PAYMENT ACCOUNT

        if (!selectedPaymentAccount) {

            showMessage(
                "Please select the bank or digital wallet you used to make your payment.",
                "error"
            );

            return;

        }

        // CHECK THAT THE SELECTED ACCOUNT IS IN THE LOADED LIST

        const selectedAccountExists = availablePaymentAccounts.some(
            account =>
                String(account.id) === selectedPaymentAccount.value
        );

        if (!selectedAccountExists) {

            showMessage(
                "The selected payment account is invalid. Please select an available account.",
                "error"
            );

            return;

        }

        // CHECK PAYMENT REFERENCE

        if (
            paymentReference.length < 4 ||
            paymentReference.length > 100
        ) {

            showMessage(
                "Please enter a transaction reference between 4 and 100 characters.",
                "error"
            );

            return;

        }

        // CHECK PAYMENT SCREENSHOT

        if (!paymentScreenshot) {

            showMessage(
                "Please upload your mobile banking payment screenshot.",
                "error"
            );

            return;

        }

        // CHECK PAYMENT FILE TYPE

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(paymentScreenshot.type)) {

            showMessage(
                "Only JPG, PNG and WEBP images are allowed.",
                "error"
            );

            return;

        }

        // CHECK PAYMENT FILE SIZE

        if (paymentScreenshot.size > 5 * 1024 * 1024) {

            showMessage(
                "Payment screenshot must not exceed 5 MB.",
                "error"
            );

            return;

        }

        // PREVENT MULTIPLE SUBMISSIONS

        submitButton.disabled = true;

        submitButton.textContent =
            "Submitting Reservation & Payment...";

        // CREATE FORMDATA

        const formData = new FormData();

        formData.append("roomId", roomId);
        formData.append("checkIn", checkIn);
        formData.append("checkOut", checkOut);
        formData.append("guests", guests);
        formData.append("specialRequests", specialRequests);

        formData.append("paymentReference", paymentReference);

        formData.append(
            "paymentAccountId",
            selectedPaymentAccount.value
        );

        formData.append(
            "paymentScreenshot",
            paymentScreenshot
        );

        try {

            const response = await fetch("/api/reservations", {

                method: "POST",

                credentials: "same-origin",

                body: formData

            });

            const result = await response.json();

            // CUSTOMER LOGIN CHECK

            if (response.status === 401) {

                showMessage(
                    "Please log in before making a reservation. Redirecting...",
                    "error"
                );

                setTimeout(() => {

                    const returnTo =
                        window.location.pathname +
                        window.location.search;

                    window.location.href =
                        "/login.html?returnTo=" +
                        encodeURIComponent(returnTo);

                }, 1200);

                return;

            }

            // CHECK SERVER RESPONSE

            if (!response.ok || !result.success) {

                throw new Error(
                    result.message || "Reservation submission failed."
                );

            }

            // RESERVATION SUCCESS

            const reservation = result.reservation;

            showMessage(

                `Your reservation and payment proof have been submitted successfully! ` +
                `Booking ID: #${reservation.id}. ` +
                `Room ${reservation.roomNumber}. ` +
                `${reservation.numberOfNights} night(s). ` +
                `Total: ETB ${formatCurrency(reservation.totalPrice)}. ` +
                `Payment status: SUBMITTED. ` +
                `Please wait for administrator verification.`,

                "success"

            );

            submitButton.textContent =
                "Reservation Submitted ✓";

            submitButton.disabled = true;

            await loadRooms();

        } catch (error) {

            console.error(
                "Reservation submission error:",
                error
            );

            showMessage(
                error.message || "Unable to submit your reservation.",
                "error"
            );

        } finally {

            if (
                submitButton.textContent !== "Reservation Submitted ✓"
            ) {

                submitButton.disabled = false;

                submitButton.textContent =
                    "Confirm Reservation →";

            }

        }

    });

    // ==========================================
    // 26. INITIALIZE RESERVATION PAGE
    // ==========================================

    loadRooms();

    loadPaymentAccounts();

});
