
document.addEventListener("DOMContentLoaded", async () => {

    const messageElement =
        document.getElementById("contactMessage");

    document.getElementById("footerYear").textContent =
        new Date().getFullYear();

    try {

        const response = await fetch(
            "/api/admin/public-hotel-settings",
            {
                method: "GET",
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success || !data.settings) {
            throw new Error(
                data.message || "Unable to load hotel information."
            );
        }

        const hotel = data.settings;

        const hotelName = hotel.hotel_name || "EPHESUS HOTEL";
        const hotelPhone = hotel.hotel_phone || "";
        const hotelEmail = hotel.hotel_email || "";
        const hotelLocation = hotel.hotel_location || "";

        // HOTEL NAME

        document.getElementById("headerHotelName").textContent =
            hotelName;

        document.getElementById("footerHotelName").textContent =
            hotelName;

        // HOTEL LOCATION

        document.getElementById("contactLocation").textContent =
            hotelLocation || "Location not available";

        // HOTEL PHONE

        const phoneElement =
            document.getElementById("contactPhone");

        phoneElement.textContent = "";

        if (hotelPhone.trim()) {
            const phoneLink = document.createElement("a");

            phoneLink.href = "tel:" + hotelPhone;
            phoneLink.textContent = hotelPhone;

            phoneElement.appendChild(phoneLink);
        } else {
            phoneElement.textContent = "Phone not available";
        }

        // HOTEL EMAIL

        const emailElement =
            document.getElementById("contactEmail");

        emailElement.textContent = "";

        if (hotelEmail.trim()) {
            const emailLink = document.createElement("a");

            emailLink.href = "mailto:" + hotelEmail;
            emailLink.textContent = hotelEmail;

            emailElement.appendChild(emailLink);
        } else {
            emailElement.textContent = "Email not available";
        }

        messageElement.textContent = "";

    } catch (error) {

        messageElement.textContent =
            "Hotel contact information is temporarily unavailable.";

        console.error("Contact page error:", error);

    }

});
