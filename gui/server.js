const crtOverlay = document.getElementById("crt-overlay");
document.getElementById("toggle-crt").addEventListener("click", () => {
    crtOverlay.classList.toggle("crt-active");
});

document.getElementById("close-btn").addEventListener("click", () => {
    if (window.pywebview) pywebview.api.close_window();
});

const logBox = document.getElementById("log-box");
const statusLbl = document.getElementById("server-status");
const toggleBtn = document.getElementById("toggle-server-btn");
const activeUsers = document.getElementById("active-users");
const bannedIps = document.getElementById("banned-ips");

let serverRunning = false;

// The API exposed to Python PyWebView
window.serverApi = {
    addLog: function(msg) {
        logBox.textContent += msg + "\n";
        logBox.scrollTop = logBox.scrollHeight;
    },
    updateUsers: function(usersArray) {
        activeUsers.innerHTML = "";
        usersArray.forEach(u => {
            const opt = document.createElement("option");
            opt.value = u.sid;
            opt.textContent = `${u.nickname} (${u.ip})`;
            activeUsers.appendChild(opt);
        });
    },
    updateBans: function(bansArray) {
        bannedIps.innerHTML = "";
        bansArray.forEach(ip => {
            const opt = document.createElement("option");
            opt.value = ip;
            opt.textContent = ip;
            bannedIps.appendChild(opt);
        });
    }
};

// Start/Stop Toggle
toggleBtn.addEventListener("click", () => {
    if (serverRunning) {
        if (confirm("WARNING: Stopping the server requires shutting down the entire application window. Are you sure?")) {
            if (window.pywebview) pywebview.api.stop_server();
        }
    } else {
        serverRunning = true;
        statusLbl.textContent = "SERVER: ONLINE (0.0.0.0:5000)";
        statusLbl.className = "text-blue-800 font-bold text-2xl drop-shadow-md";
        toggleBtn.textContent = "STOP SERVER";
        toggleBtn.className = "btn-win95 px-6 py-2 font-bold text-red-800 text-lg shadow-md";
        if (window.pywebview) pywebview.api.start_server();
    }
});

// Kick Button
document.getElementById("kick-btn").addEventListener("click", () => {
    if (!activeUsers.value) return alert("Select an active user from the list to kick.");
    if (window.pywebview) pywebview.api.kick_user(activeUsers.value);
});

// Ban Button
document.getElementById("ban-btn").addEventListener("click", () => {
    if (!activeUsers.value) return alert("Select an active user from the list to ban.");
    if (confirm("Are you sure you want to PERMANENTLY BAN this IP address? They will be unable to reconnect.")) {
        if (window.pywebview) pywebview.api.ban_user(activeUsers.value);
    }
});

// Un-Ban Button
document.getElementById("unban-btn").addEventListener("click", () => {
    if (!bannedIps.value) return alert("Select a banned IP from the list to un-ban.");
    if (confirm(`Are you sure you want to pardon IP: ${bannedIps.value}?`)) {
        if (window.pywebview) pywebview.api.unban_ip(bannedIps.value);
    }
});
