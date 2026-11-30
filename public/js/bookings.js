
// ==========================================
// EPHESUS HOTEL - CUSTOMER RESERVATION HISTORY
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {

    // ======================================
    // 1. FIND HISTORY SECTION
    // ======================================

    const historySection = document.getElementById("history");

    if (!historySection) {
        console.error("Reservation History section not found.");
        return;
    }

    const emptyState = historySection.querySelector(".empty-state");

    const reservationsContainer = document.createElement("div");
    reservationsContainer.id = "myReservationsList";

    if (emptyState) {
        emptyState.replaceWith(reservationsContainer);
    } else {
        historySection.appendChild(reservationsContainer);
    }

    let allReservations = [];

    // ======================================
    // 2. FORMAT DATE
    // ======================================

    function formatDate(dateValue) {

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "Date unavailable";
        }

        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
            timeZone: "UTC"
        });
    }

    // ======================================
    // 3. FORMAT PRICE
    // ======================================

    function formatPrice(price) {

        return Number(price).toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    // ======================================
    // 4. NORMALIZE STATUSES
    // ======================================

    function getReservationStatus(statusValue) {

        const allowedStatuses = [
            "pending",
            "confirmed",
            "checked_in",
            "checked_out",
            "cancelled"
        ];

        const status = String(
            statusValue || "pending"
        ).toLowerCase();

        return allowedStatuses.includes(status)
            ? status
            : "pending";
    }

    function getPaymentStatus(reservation) {

        const allowedStatuses = [
            "submitted",
            "verified",
            "rejected",
            "not_submitted"
        ];

        const status = String(
            reservation.payment_status || "not_submitted"
        ).toLowerCase();

        return allowedStatuses.includes(status)
            ? status
            : "not_submitted";
    }

    // ======================================
    // 5. CREATE SEARCH AND FILTER CONTROLS
    // ======================================

    function createHistoryControls() {

        const controls = document.createElement("div");

        controls.className = "history-filter-controls";

        controls.innerHTML = `
            <div class="history-search-group">
                <label for="historySearch">
                    Search Reservations
                </label>

                <input
                    type="search"
                    id="historySearch"
                    placeholder="Search booking ID or room number..."
                >
            </div>

            <div class="history-filter-group">
                <label for="reservationStatusFilter">
                    Reservation Status
                </label>

                <select id="reservationStatusFilter">
                    <option value="all">All Reservations</option>
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="checked_in">Checked In</option>
                    <option value="checked_out">Checked Out</option>
                    <option value="cancelled">Cancelled</option>
                </select>
            </div>

            <div class="history-filter-group">
                <label for="paymentStatusFilter">
                    Payment Status
                </label>

                <select id="paymentStatusFilter">
                    <option value="all">All Payments</option>
                    <option value="submitted">Submitted</option>
                    <option value="verified">Verified</option>
                    <option value="rejected">Rejected</option>
                    <option value="not_submitted">Not Submitted</option>
                </select>
            </div>

            <button
                type="button"
                id="resetHistoryFilters"
                class="reset-history-filters"
            >
                Reset Filters
            </button>
        `;

        const historyHeading =
            historySection.querySelector("h2, h3");

        if (historyHeading) {
            historyHeading.insertAdjacentElement(
                "afterend",
                controls
            );
        } else {
            historySection.prepend(controls);
        }

        return controls;
    }

    const historyControls = createHistoryControls();

    const historySearch =
        historyControls.querySelector("#historySearch");

    const reservationStatusFilter =
        historyControls.querySelector("#reservationStatusFilter");

    const paymentStatusFilter =
        historyControls.querySelector("#paymentStatusFilter");

    const resetHistoryFilters =
        historyControls.querySelector("#resetHistoryFilters");

    // ======================================
    // 6. PAYMENT INFORMATION
    // ======================================

    function createPaymentInformation(reservation) {

        const paymentContainer = document.createElement("div");

        paymentContainer.className = "booking-payment-info";

        const heading = document.createElement("h4");

        heading.textContent = "Payment Information";

        const paymentStatus = getPaymentStatus(reservation);

        const statusRow = document.createElement("p");

        statusRow.className = "booking-payment-row";

        const statusLabel = document.createElement("strong");

        statusLabel.textContent = "Payment Status: ";

        const statusBadge = document.createElement("span");

        statusBadge.className = "booking-payment-status";

        const paymentMessage = document.createElement("p");

        paymentMessage.className = "booking-payment-message";

        if (paymentStatus === "submitted") {

            statusBadge.classList.add("submitted");
            statusBadge.textContent = "SUBMITTED";

            paymentMessage.textContent =
                "Your payment information has been received. " +
                "Please wait while our administration verifies your payment.";

        } else if (paymentStatus === "verified") {

            statusBadge.classList.add("verified");
            statusBadge.textContent = "VERIFIED";

            paymentMessage.textContent =
                "Your payment has been successfully verified. " +
                "Your reservation is confirmed.";

        } else if (paymentStatus === "rejected") {

            statusBadge.classList.add("rejected");
            statusBadge.textContent = "REJECTED";

            paymentMessage.textContent =
                "Your payment could not be verified. " +
                "Please review the reason below.";

        } else {

            statusBadge.classList.add("not-submitted");
            statusBadge.textContent = "NOT SUBMITTED";

            paymentMessage.textContent =
                "No payment submission has been recorded for this reservation.";

        }

        statusRow.append(statusLabel, statusBadge);

        paymentContainer.append(
            heading,
            statusRow,
            paymentMessage
        );

        if (reservation.payment_reference) {

            const reference = document.createElement("p");

            reference.className = "booking-payment-reference";

            reference.textContent =
                `Transaction Reference: ${reservation.payment_reference}`;

            paymentContainer.appendChild(reference);
        }

        if (
            paymentStatus === "rejected" &&
            reservation.payment_rejection_reason
        ) {

            const rejectionBox = document.createElement("div");

            rejectionBox.className = "payment-rejection-reason";

            const rejectionHeading = document.createElement("strong");

            rejectionHeading.textContent =
                "Administrator's Rejection Reason";

            const rejectionText = document.createElement("p");

            rejectionText.textContent =
                reservation.payment_rejection_reason;

            rejectionBox.append(
                rejectionHeading,
                rejectionText
            );

            paymentContainer.appendChild(rejectionBox);
        }

        return paymentContainer;
    }

    // ======================================
    // 7. DELETE RESERVATION
    // ======================================

    async function deleteReservation(reservation, deleteButton) {

        const confirmed = window.confirm(
            "Are you sure you want to permanently delete this reservation?\n\n" +
            "Its associated payment screenshot will also be deleted.\n\n" +
            "This action cannot be undone."
        );

        if (!confirmed) return;

        try {

            deleteButton.disabled = true;
            deleteButton.textContent = "Deleting...";

            const response = await fetch(
                `/api/reservations/${reservation.id}`,
                {
                    method: "DELETE",
                    credentials: "same-origin"
                }
            );

            const result = await response.json();

            if (response.status === 401) {
                window.location.href = "/login.html";
                return;
            }

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Unable to delete reservation."
                );
            }

            alert("Reservation deleted successfully.");

            await loadReservationHistory();

        } catch (error) {

            console.error("Reservation deletion error:", error);

            alert(
                error.message || "Unable to delete this reservation."
            );

            deleteButton.disabled = false;
            deleteButton.textContent = "Delete Reservation";
        }
    }

    // ======================================
    // 8. CREATE RESERVATION CARD
    // ======================================

    function createReservationCard(reservation) {

        const card = document.createElement("article");

        card.className = "reservation-booking-card";

        // EACH RESERVATION HAS ITS OWN EXPANDABLE DETAILS

        const details = document.createElement("details");

        details.className = "reservation-details";

        // COLLAPSED SUMMARY

        const summary = document.createElement("summary");

        summary.className = "reservation-summary";

        const summaryLeft = document.createElement("div");

        summaryLeft.className = "reservation-summary-left";

        const roomTitle = document.createElement("h3");

        roomTitle.textContent =
            `${reservation.room_type} - Room ${reservation.room_number}`;

        const bookingId = document.createElement("p");

        bookingId.className = "reservation-summary-id";

        bookingId.textContent =
            `Booking ID: #${reservation.id}`;

        summaryLeft.append(roomTitle, bookingId);

        const summaryRight = document.createElement("div");

        summaryRight.className = "reservation-summary-right";

        const reservationStatus =
            getReservationStatus(reservation.status);

        const status = document.createElement("span");

        status.className =
            `booking-status ${reservationStatus}`;

        status.textContent =
            reservationStatus.replace("_", " ").toUpperCase();

        const expandLabel = document.createElement("span");

        expandLabel.className = "reservation-expand-label";

        expandLabel.textContent = "View Details";

        const expandIcon = document.createElement("span");

        expandIcon.className = "reservation-expand-icon";

        expandIcon.textContent = "⌄";

        expandIcon.setAttribute("aria-hidden", "true");

        summaryRight.append(
            status,
            expandLabel,
            expandIcon
        );

        summary.append(summaryLeft, summaryRight);

        // UPDATE LABEL WHEN OPENED OR CLOSED

        details.addEventListener("toggle", () => {

            const label =
                summary.querySelector(".reservation-expand-label");

            const icon =
                summary.querySelector(".reservation-expand-icon");

            if (details.open) {
                label.textContent = "Hide Details";
                icon.textContent = "⌃";
            } else {
                label.textContent = "View Details";
                icon.textContent = "⌄";
            }
        });

        // EXPANDED CONTENT

        const content = document.createElement("div");

        content.className = "reservation-expanded-content";

        // BOOKING DATES

        const dates = document.createElement("div");

        dates.className = "booking-dates";

        const checkIn = document.createElement("p");

        checkIn.textContent =
            `Check-in: ${formatDate(reservation.check_in)}`;

        const checkOut = document.createElement("p");

        checkOut.textContent =
            `Check-out: ${formatDate(reservation.check_out)}`;

        const guests = document.createElement("p");

        guests.textContent =
            `Guests: ${reservation.guests}`;

        dates.append(checkIn, checkOut, guests);

        // TOTAL PRICE

        const price = document.createElement("h3");

        price.className = "booking-total";

        price.textContent =
            `ETB ${formatPrice(reservation.total_price)}`;

        // PAYMENT INFORMATION

        const paymentInformation =
            createPaymentInformation(reservation);

        content.append(
            dates,
            price,
            paymentInformation
        );

        // CANCEL PENDING RESERVATIONS

        if (reservationStatus === "pending") {

            const cancelButton = document.createElement("button");

            cancelButton.type = "button";

            cancelButton.className = "cancel-booking-button";

            cancelButton.textContent = "Cancel Reservation";

            cancelButton.addEventListener("click", async () => {

                const confirmed = window.confirm(
                    "Are you sure you want to cancel this reservation?"
                );

                if (!confirmed) return;

                try {

                    cancelButton.disabled = true;
                    cancelButton.textContent = "Cancelling...";

                    const response = await fetch(
                        `/api/reservations/${reservation.id}/cancel`,
                        {
                            method: "PATCH",
                            credentials: "same-origin"
                        }
                    );

                    const result = await response.json();

                    if (response.status === 401) {
                        window.location.href = "/login.html";
                        return;
                    }

                    if (!response.ok || !result.success) {
                        throw new Error(
                            result.message || "Unable to cancel reservation."
                        );
                    }

                    alert("Reservation cancelled successfully.");

                    await loadReservationHistory();

                } catch (error) {

                    console.error("Cancellation error:", error);

                    alert(
                        error.message || "Unable to cancel reservation."
                    );

                    cancelButton.disabled = false;
                    cancelButton.textContent = "Cancel Reservation";
                }
            });

            content.appendChild(cancelButton);
        }

        // DELETE ELIGIBILITY

        const paymentStatus = getPaymentStatus(reservation);

        const canDelete =
            reservationStatus === "cancelled" &&
            (
                paymentStatus === "rejected" ||
                paymentStatus === "not_submitted"
            );

        if (canDelete) {

            const deleteButton = document.createElement("button");

            deleteButton.type = "button";

            deleteButton.className = "delete-booking-button";

            deleteButton.textContent = "Delete Reservation";

            deleteButton.addEventListener("click", () => {

                deleteReservation(reservation, deleteButton);

            });

            content.appendChild(deleteButton);
        }

        details.append(summary, content);

        card.appendChild(details);

        return card;
    }

    // ======================================
    // 9. UPDATE DASHBOARD STATISTICS
    // ======================================

    function updateBookingStatistics(reservations) {

        const totalBookings =
            document.getElementById("totalBookings");

        const upcomingBookings =
            document.getElementById("upcomingBookings");

        if (totalBookings) {
            totalBookings.textContent = reservations.length;
        }

        if (upcomingBookings) {

            const today = new Date();

            const todayUTC = Date.UTC(
                today.getFullYear(),
                today.getMonth(),
                today.getDate()
            );

            const upcomingCount = reservations.filter(reservation => {

                const status =
                    getReservationStatus(reservation.status);

                if (
                    status === "cancelled" ||
                    status === "checked_out"
                ) {
                    return false;
                }

                const checkInDate = new Date(
                    reservation.check_in
                );

                if (Number.isNaN(checkInDate.getTime())) {
                    return false;
                }

                const checkInUTC = Date.UTC(
                    checkInDate.getUTCFullYear(),
                    checkInDate.getUTCMonth(),
                    checkInDate.getUTCDate()
                );

                return checkInUTC >= todayUTC;

            }).length;

            upcomingBookings.textContent = upcomingCount;
        }
    }

    // ======================================
    // 10. FILTER RESERVATIONS
    // ======================================

    function filterReservations() {

        const searchValue =
            historySearch.value.trim().toLowerCase();

        const reservationFilter =
            reservationStatusFilter.value;

        const paymentFilter =
            paymentStatusFilter.value;

        const filteredReservations = allReservations.filter(reservation => {

            const bookingId =
                String(reservation.id).toLowerCase();

            const roomNumber =
                String(reservation.room_number || "").toLowerCase();

            const roomType =
                String(reservation.room_type || "").toLowerCase();

            const searchMatches =
                bookingId.includes(searchValue) ||
                roomNumber.includes(searchValue) ||
                roomType.includes(searchValue);

            const reservationMatches =
                reservationFilter === "all" ||
                getReservationStatus(reservation.status) === reservationFilter;

            const paymentMatches =
                paymentFilter === "all" ||
                getPaymentStatus(reservation) === paymentFilter;

            return (
                searchMatches &&
                reservationMatches &&
                paymentMatches
            );
        });

        renderReservations(filteredReservations);
    }

    // ======================================
    // 11. DISPLAY RESERVATIONS
    // ======================================

    function renderReservations(reservations) {

        reservationsContainer.innerHTML = "";

        if (reservations.length === 0) {

            const message = document.createElement("div");

            message.className = "empty-state";

            const title = document.createElement("h3");

            title.textContent = allReservations.length === 0
                ? "No Reservation History Yet"
                : "No Matching Reservations";

            const description = document.createElement("p");

            description.textContent = allReservations.length === 0
                ? "Your reservations will automatically appear here after you make your first booking."
                : "Try changing your search or filters to find your reservation.";

            message.append(title, description);

            if (allReservations.length === 0) {

                const link = document.createElement("a");

                link.href = "#rooms";

                link.className = "gold-button";

                link.textContent = "Explore Rooms";

                message.appendChild(link);
            }

            reservationsContainer.appendChild(message);

            return;
        }

        reservations.forEach(reservation => {

            reservationsContainer.appendChild(
                createReservationCard(reservation)
            );

        });
    }

    // ======================================
    // 12. LOAD CUSTOMER RESERVATION HISTORY
    // ======================================

    async function loadReservationHistory() {

        reservationsContainer.textContent =
            "Loading your reservation history...";

        try {

            const response = await fetch(
                "/api/reservations/my",
                {
                    credentials: "same-origin"
                }
            );

            const result = await response.json();

            if (response.status === 401) {
                window.location.href = "/login.html";
                return;
            }

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Unable to load reservation history."
                );
            }

            allReservations = result.reservations || [];

            updateBookingStatistics(allReservations);

            filterReservations();

            console.log(
                `${allReservations.length} reservations loaded into History.`
            );

        } catch (error) {

            console.error(
                "Reservation history loading error:",
                error
            );

            reservationsContainer.textContent =
                "Unable to load reservation history. Please refresh the page.";
        }
    }

    // ======================================
    // 13. FILTER EVENT LISTENERS
    // ======================================

    historySearch.addEventListener(
        "input",
        filterReservations
    );

    reservationStatusFilter.addEventListener(
        "change",
        filterReservations
    );

    paymentStatusFilter.addEventListener(
        "change",
        filterReservations
    );

    resetHistoryFilters.addEventListener("click", () => {

        historySearch.value = "";

        reservationStatusFilter.value = "all";

        paymentStatusFilter.value = "all";

        filterReservations();
    });

    // ======================================
    // 14. START RESERVATION HISTORY
    // ======================================

    await loadReservationHistory();

});
