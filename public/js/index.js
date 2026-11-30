
// ==========================================
// EPHESUS HOTEL - HOMEPAGE JAVASCRIPT
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // 1. LOAD HOTEL INFORMATION
    // ==========================================

    async function loadHotelInformation() {
        try {
            const response = await fetch("/api/admin/public-hotel-settings");
            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error("Unable to load hotel information.");
            }

            const settings = data.settings || data.hotel || data;

            const hotelName = settings.hotel_name || "EPHESUS HOTEL";
            const hotelLocation = settings.hotel_location || "Hawassa, Ethiopia";
            const hotelPhone = settings.hotel_phone || "";
            const hotelEmail = settings.hotel_email || "";

            const headerName = document.getElementById("headerHotelName");
            const heroName = document.getElementById("heroHotelName");
            const welcomeName = document.getElementById("welcomeHotelName");
            const footerName = document.getElementById("footerHotelName");
            const footerLocation = document.getElementById("footerLocation");
            const footerPhone = document.getElementById("footerPhone");
            const footerEmail = document.getElementById("footerEmail");
            const footerYear = document.getElementById("footerYear");
            const copyrightName = document.getElementById("footerCopyrightName");

            if (headerName) headerName.textContent = hotelName;
            if (heroName) heroName.textContent = hotelName;
            if (welcomeName) welcomeName.textContent = hotelName;
            if (footerName) footerName.textContent = hotelName;
            if (copyrightName) copyrightName.textContent = hotelName;

            if (footerLocation) {
                footerLocation.textContent = hotelLocation;
            }

            if (footerPhone) {
                footerPhone.textContent = hotelPhone || "Phone not available";

                if (hotelPhone) {
                    footerPhone.href = `tel:${hotelPhone}`;
                } else {
                    footerPhone.removeAttribute("href");
                }
            }

            if (footerEmail) {
                footerEmail.textContent = hotelEmail || "Email not available";

                if (hotelEmail) {
                    footerEmail.href = `mailto:${hotelEmail}`;
                } else {
                    footerEmail.removeAttribute("href");
                }
            }

            if (footerYear) {
                footerYear.textContent = new Date().getFullYear();
            }

        } catch (error) {
            console.error("Hotel information error:", error);

            const message = document.getElementById("hotelInfoMessage");

            if (message) {
                message.textContent = "Hotel information could not be loaded.";
            }
        }
    }


    // ==========================================
    // 2. LOAD REAL ROOMS FROM MYSQL
    // ==========================================

    async function loadHomeRooms() {

        const roomGrid = document.getElementById("homeRoomGrid");

        if (!roomGrid) {
            console.error("Homepage room container was not found.");
            return;
        }

        try {
            roomGrid.textContent = "Loading available rooms...";

            const response = await fetch("/api/rooms");
            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to load rooms.");
            }

            const rooms = Array.isArray(data.rooms) ? data.rooms : [];

            const availableRooms = rooms.filter(room =>
                String(room.status).toLowerCase() === "available"
            );

            roomGrid.replaceChildren();

            if (availableRooms.length === 0) {
                roomGrid.textContent = "No rooms are currently available.";
                return;
            }

            availableRooms.forEach(room => {

                // ROOM CARD
                const roomCard = document.createElement("div");
                roomCard.className = "room-card";

                // ROOM IMAGE
                const image = document.createElement("img");

                image.src = room.image_url ||
                    "https://images.unsplash.com/photo-1611892440504-42a792e24d32";

                image.alt = `${room.room_type} - Room ${room.room_number}`;
                image.loading = "lazy";

                image.addEventListener("error", () => {
                    image.src =
                        "https://images.unsplash.com/photo-1611892440504-42a792e24d32";
                }, { once: true });

                // ROOM INFORMATION
                const roomInfo = document.createElement("div");
                roomInfo.className = "room-info";

                // ROOM TYPE
                const roomTitle = document.createElement("h3");
                roomTitle.textContent = room.room_type;

                // ROOM NUMBER
                const roomNumber = document.createElement("p");
                roomNumber.textContent = `Room Number: ${room.room_number}`;

                // ROOM DESCRIPTION
                const description = document.createElement("p");

                let roomDescription = room.description ||
                    "Enjoy a comfortable and relaxing stay.";

                if (
                    /ETB/i.test(roomDescription) &&
                    /night/i.test(roomDescription)
                ) {
                    roomDescription =
                        "Enjoy a comfortable and relaxing stay.";
                }

                description.textContent = roomDescription;

                // ROOM CAPACITY
                const capacity = document.createElement("p");
                capacity.textContent = `Guests: ${room.capacity}`;

                // ROOM PRICE
                const price = document.createElement("h3");

                const roomPrice = Number(room.price_per_night);

                price.textContent = Number.isFinite(roomPrice)
                    ? `${roomPrice.toLocaleString("en-US")} ETB / night`
                    : "Price unavailable";


                // ==========================================
                // BOOK THIS ROOM BUTTON
                // ==========================================

                const bookLink = document.createElement("a");

                const reservationUrl = new URL(
                    "/reservation.html",
                    window.location.origin
                );

                reservationUrl.searchParams.set(
                    "roomId",
                    String(room.id)
                );

                bookLink.href =
                    reservationUrl.pathname + reservationUrl.search;

                bookLink.textContent = "Book This Room";

                bookLink.addEventListener("click", function (event) {
                    event.preventDefault();

                    window.location.assign(
                        reservationUrl.pathname + reservationUrl.search
                    );
                });


                // ==========================================
                // ADD ROOM INFORMATION
                // ==========================================

                roomInfo.appendChild(roomTitle);
                roomInfo.appendChild(roomNumber);
                roomInfo.appendChild(description);
                roomInfo.appendChild(capacity);
                roomInfo.appendChild(price);
                roomInfo.appendChild(bookLink);

                roomCard.appendChild(image);
                roomCard.appendChild(roomInfo);

                roomGrid.appendChild(roomCard);

            });

        } catch (error) {

            console.error("Room loading error:", error);

            roomGrid.textContent =
                "Unable to load rooms. Please refresh the page and try again.";
        }
    }


    // ==========================================
    // 3. INITIALIZE HOMEPAGE
    // ==========================================

    loadHotelInformation();
    loadHomeRooms();

});
