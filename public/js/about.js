
document.addEventListener("DOMContentLoaded", async () => {

    const locationElement =
        document.getElementById("aboutLocation");

    const messageElement =
        document.getElementById("aboutMessage");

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

        const hotelName =
            hotel.hotel_name || "EPHESUS HOTEL";

        const hotelLocation =
            String(hotel.hotel_location || "").trim();

        // UPDATE HOTEL NAME

        document.getElementById("headerHotelName").textContent =
            hotelName;

        document.getElementById("aboutHotelName").textContent =
            "Welcome to " + hotelName;

        document.getElementById("aboutHotelNameInline").textContent =
            hotelName;

        document.getElementById("footerHotelName").textContent =
            hotelName;

        // UPDATE HOTEL LOCATION

        locationElement.textContent = hotelLocation
            ? hotelLocation
            : "Location not available";

        messageElement.textContent = "";

    } catch (error) {

        locationElement.textContent =
            "Unable to load hotel location.";

        messageElement.textContent =
            "Hotel information is temporarily unavailable.";

        console.error("About page error:", error);

    }

});
