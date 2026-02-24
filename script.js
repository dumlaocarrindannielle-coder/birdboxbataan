// SECTION SWITCH WITH DYNAMIC MENU HIGHLIGHT
function showSection(event, sectionId) {
    document.querySelectorAll(".content-section").forEach(sec =>
        sec.classList.remove("active")
    );
    document.getElementById(sectionId).classList.add("active");

    document.querySelectorAll(".nav-links a").forEach(link =>
        link.classList.remove("active")
    );
    if (event) event.currentTarget.classList.add("active");
}

// MOCK DASHBOARD DATA
const birdData = {
    today: 23,
    week: 96,
    month: 312,
    species: 14,
    watchers: 5,
    trendWeek: [5, 12, 9, 18, 14, 22, 16]
};

// DASHBOARD
function loadDashboard() {
    birdsToday.textContent = birdData.today;
    birdsWeek.textContent = birdData.week;
    birdsMonth.textContent = birdData.month;
    speciesCount.textContent = birdData.species;
    activeWatchers.textContent = birdData.watchers;
}

// TREND CHART
function loadTrendChart() {
    new Chart(trendChart, {
        type: 'line',
        data: {
            labels: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
            datasets: [{
                label: 'Bird Sightings',
                data: birdData.trendWeek,
                tension: 0.3
            }]
        }
    });

    aiInterpretation.textContent = generateAIInterpretation();
}

// AI INTERPRETATION FUNCTION
function generateAIInterpretation() {
    const trend = birdData.trendWeek;
    if (trend[trend.length-1] > trend[0])
        return "AI Interpretation: Observations are increasing this week.";
    else
        return "AI Interpretation: Observations are stable or decreasing.";
}

// CAMERA
let stream;
async function startCamera() {
    try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        cameraFeed.srcObject = stream;
        cameraStatus.textContent = "Camera running";
    } catch {
        cameraStatus.textContent = "Camera denied";
    }
}

function stopCamera() {
    if (stream) stream.getTracks().forEach(t => t.stop());
    cameraStatus.textContent = "Camera stopped";
}

// ===================
// CAPTURE PHOTO
// ===================
function capturePhoto() {
    if (!stream) {
        captureStatus.textContent = "⚠ Camera is not running";
        return;
    }

    const video = document.getElementById("cameraFeed");
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);

    const imageData = canvas.toDataURL("image/png"); // Base64 encoded
    document.getElementById("capturedPhoto").src = imageData;
    captureStatus.textContent = "✅ Photo captured";

    // Placeholder to send to AI detection
    console.log("Captured Image Base64:", imageData);

    // Example: send to server (YOLO / Google Vision)
    // sendToAI(imageData);
}

// Placeholder for sending to AI server
async function sendToAI(imageBase64) {
    try {
        const response = await fetch("/detectBird", { // replace with your server endpoint
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ image: imageBase64 })
        });
        const result = await response.json();
        console.log("AI Detection Result:", result);

        alert("AI detected: " + result.birdDetected);
    } catch (error) {
        console.error("AI detection failed:", error);
        alert("AI detection failed. Check console.");
    }
}

// LOGIN SYSTEM
function loginUser() {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    if (!username || !password)
        return alert("Enter username and password");

    let users = JSON.parse(localStorage.getItem("birdboxUsers")) || {};

    if (users[username]) {
        if (users[username] !== password)
            return alert("Incorrect password");
    } else {
        users[username] = password;
        localStorage.setItem("birdboxUsers", JSON.stringify(users));
    }

    localStorage.setItem("birdboxUser", username);
    updateUserDisplay();
    updateLogAccess();
}

function getCurrentUser() { return localStorage.getItem("birdboxUser"); }
function updateUserDisplay() {
    const user = getCurrentUser();
    currentUser.textContent = user ? `Signed in as: ${user}` : "Not signed in";
}

// LOGS
const logInputEl = document.getElementById("logInput");
if (logInputEl) {
    logInputEl.addEventListener("input", function(){
        this.style.height = "auto";
        this.style.height = this.scrollHeight + "px";
    });
}

function updateLogAccess() {
    const user = getCurrentUser();
    const btn = document.getElementById("submitLogBtn");

    if (!user) {
        btn.disabled = true;
        logWarning.textContent = "⚠ Please log in to submit an entry";
    } else {
        btn.disabled = false;
        logWarning.textContent = "";
    }
}

function submitLog() {
    const user = getCurrentUser();
    const text = logInput.value.trim();
    const location = document.getElementById("logLocation").value.trim();
    const photoFile = document.getElementById("logPhoto").files[0];

    if (!user) {
        logWarning.textContent = "⚠ You must log in first";
        showSection(null, "login");
        return;
    }

    if (!text || !location) {
        logWarning.textContent = "⚠ Please enter text and location";
        return;
    } else {
        logWarning.textContent = "";
    }

    const reader = new FileReader();
    reader.onload = function(e){
        const photoData = e.target.result;
        let logs = JSON.parse(localStorage.getItem("birdboxLogs")) || [];

        logs.unshift({ user, text, location, photo: photoData, date: new Date().toLocaleString() });
        localStorage.setItem("birdboxLogs", JSON.stringify(logs));

        logInput.value = "";
        document.getElementById("logLocation").value = "";
        document.getElementById("logPhoto").value = "";
        logInput.style.height = "auto";

        loadLogs();
        addMarkersToMap();
    };
    if (photoFile) reader.readAsDataURL(photoFile);
    else reader.onload({ target: { result: null } });
}

function loadLogs() {
    const logs = JSON.parse(localStorage.getItem("birdboxLogs")) || [];
    logEntries.innerHTML = logs.length ? "" : "<p>No entries yet.</p>";
    const currentUser = getCurrentUser();

    logs.forEach((log, i) => {
        const div = document.createElement("div");
        div.className = "log-entry";
        const deleteBtn = log.user === currentUser ? `<br><button onclick="deleteLog(${i})">Delete</button>` : "";
        div.innerHTML = `
            <strong>${log.user}</strong><br>
            ${log.text}<br>
            <small>${log.date} | ${log.location}</small>
            ${log.photo ? `<br><img src="${log.photo}" style="max-width:100%;border-radius:8px;">` : ""}
            ${deleteBtn}
        `;
        logEntries.appendChild(div);
    });
}

function deleteLog(index){
    const user = getCurrentUser();
    let logs = JSON.parse(localStorage.getItem("birdboxLogs")) || [];
    if (logs[index].user !== user) { alert("You can only delete your own entry"); return; }
    logs.splice(index, 1);
    localStorage.setItem("birdboxLogs", JSON.stringify(logs));
    loadLogs();
    addMarkersToMap();
}

// GOOGLE MAPS
let map;
let mapMarkers = [];

window.initMap = function() {
    const balangaPark = { lat: 14.6965, lng: 120.5258 };

    map = new google.maps.Map(document.getElementById("googleMap"), {
        zoom: 15,
        center: balangaPark,
        mapTypeId: "hybrid"
    });

    const marker = new google.maps.Marker({
        position: balangaPark,
        map: map,
        title: "Balanga Wetland & Nature Park"
    });

    const infoWindow = new google.maps.InfoWindow({
        content: "<strong>Balanga Wetland & Nature Park</strong>"
    });

    marker.addListener("click", () => infoWindow.open(map, marker));

    addMarkersToMap();
};

function addMarkersToMap() {
    if (!map) return;

    mapMarkers.forEach(marker => marker.setMap(null));
    mapMarkers = [];

    const logs = JSON.parse(localStorage.getItem("birdboxLogs")) || [];

    logs.forEach(log => {
        const coords = { lat: 14.6965 + Math.random()*0.01, lng: 120.5258 + Math.random()*0.01 };
        const marker = new google.maps.Marker({ position: coords, map: map, title: log.text });
        const infoContent = `
            <strong>${log.user}</strong><br>
            ${log.text}<br>
            ${log.location}<br>
            ${log.date}
            ${log.photo ? `<br><img src="${log.photo}" style="max-width:100px;border-radius:6px;">` : ""}
        `;
        const infoWindow = new google.maps.InfoWindow({ content: infoContent });
        marker.addListener("click", () => infoWindow.open(map, marker));
        mapMarkers.push(marker);
    });
}

// ONLOAD
document.addEventListener("DOMContentLoaded", () => {
    loadDashboard();
    loadTrendChart();
    loadLogs();
    updateUserDisplay();
    updateLogAccess();
});