
// ==========================================
// EPHESUS HOTEL - DYNAMIC ROOM DISPLAY
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {

    const roomGrid = document.getElementById("roomGrid");

    // Make sure the room container exists
    if (!roomGrid) {
        return;
    }

    // Show loading message
    roomGrid.innerHTML = "<p>Loading available rooms...</p>";

    try {

        // Fetch rooms from the Express backend
        const response = await fetch("/api/rooms");

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Unable to load hotel rooms."
            );
        }

        const rooms = result.rooms;

        // Check whether rooms are available
        if (!rooms || rooms.length === 0) {

            roomGrid.innerHTML = `
                <div class="empty-state">
                    <h3>No Rooms Available</h3>
                    <p>Please check again later.</p>
                </div>
            `;

            return;
        }

        // Clear the loading message
        roomGrid.innerHTML = "";

        // Display every room received from MySQL
        rooms.forEach((room) => {

            const roomCard = document.createElement("article");
            roomCard.className = "room-card";

            // Room image
            const roomImage = document.createElement("div");
            roomImage.className = "room-image";

            if (room.image_url) {

                roomImage.style.backgroundImage =
                    `url("${room.image_url}")`;

            }

            // Room information
            const roomInfo = document.createElement("div");
            roomInfo.className = "room-info";

            const collection = document.createElement("span");
            collection.textContent = room.room_type.toUpperCase();

            const title = document.createElement("h3");
            title.textContent = `${room.room_type} - Room ${room.room_number}`;

            const description = document.createElement("p");
            description.textContent = room.description || "Comfortable accommodation.";

            const capacity = document.createElement("p");
            capacity.textContent = `Maximum guests: ${room.capacity}`;

            const price = document.createElement("h3");
            price.textContent =
                `ETB ${Number(room.price_per_night).toLocaleString("en-US")} / night`;

            const bookButton = document.createElement("a");
            bookButton.href = "#bookings";
            bookButton.className = "text-link";
            bookButton.textContent = "Book This Room →";

            // Build the room card
            roomInfo.appendChild(collection);
            roomInfo.appendChild(title);
            roomInfo.appendChild(description);
            roomInfo.appendChild(capacity);
            roomInfo.appendChild(price);
            roomInfo.appendChild(bookButton);

            roomCard.appendChild(roomImage);
            roomCard.appendChild(roomInfo);

            roomGrid.appendChild(roomCard);

        });

        console.log(`${rooms.length} hotel rooms loaded successfully.`);

    } catch (error) {

        console.error("Room loading error:", error);

        roomGrid.innerHTML = `
            <div class="empty-state">
                <h3>Unable to Load Rooms</h3>
                <p>Please refresh the page and try again.</p>
            </div>
        `;

    }

});
