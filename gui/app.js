let socket = null;
let currentNickname = "";

// DOM Element References
const loginModal = document.getElementById("login-modal");
const mainApp = document.getElementById("main-app");
const nicknameInput = document.getElementById("nickname-input");
const joinBtn = document.getElementById("join-btn");

const chatBox = document.getElementById("chat-box");
const messageInput = document.getElementById("message-input");
const sendBtn = document.getElementById("send-btn");

const usersBox = document.getElementById("users-box");
const userCount = document.getElementById("user-count");
const statusSelect = document.getElementById("status-select");

const connectionStatus = document.getElementById("connection-status");
const serverIpDisplay = document.getElementById("server-ip-display");

const crtOverlay = document.getElementById("crt-overlay");
const toggleCrtBtn = document.getElementById("toggle-crt");

// ==================================
// UI INTERACTION EVENTS
// ==================================

// Toggle CRT effect
toggleCrtBtn.addEventListener("click", () => {
    crtOverlay.classList.toggle("crt-active");
});

// Submit nickname on Enter
nicknameInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") joinBtn.click();
});

// Send message on Enter
messageInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") sendBtn.click();
});

// Change presence status
statusSelect.addEventListener("change", (e) => {
    if (!socket) return;
    socket.emit("change_status", { status: e.target.value });
});

// Handle Login / Join button click
joinBtn.addEventListener("click", () => {
    let nick = nicknameInput.value.trim();
    if (!nick) {
        nick = "Anonymous";
    }
    
    currentNickname = nick;
    loginModal.classList.add("hidden");
    mainApp.classList.remove("hidden");
    
    // If PyWebView hasn't injected the IP and called connectToServer yet,
    // fallback to connecting to localhost.
    if (!socket) {
        connectToServer("127.0.0.1");
    } else {
        // If already connected, just emit join
        socket.emit("join", { nickname: currentNickname });
    }
});

// Send message via Socket
sendBtn.addEventListener("click", () => {
    const msg = messageInput.value.trim();
    if (!msg || !socket) return;
    
    socket.emit("send_message", { message: msg });
    messageInput.value = "";
    messageInput.focus();
});


// ==================================
// SERVER CONNECTION & SOCKET LOGIC
// ==================================

function connectToServer(ip) {
    if (socket) return; // Prevent multiple connections
    
    const serverUrl = `http://${ip}:5000`;
    serverIpDisplay.innerText = `Connected to: ${serverUrl}`;
    
    // Connect to Flask-SocketIO Backend
    socket = io(serverUrl);

    socket.on("connect", () => {
        connectionStatus.innerText = "Status: Online";
        connectionStatus.classList.add("text-blue-800", "font-bold");
        
        // Only join automatically if the user already passed the nickname screen
        if (currentNickname) {
            socket.emit("join", { nickname: currentNickname });
        }
    });

    socket.on("disconnect", () => {
        connectionStatus.innerText = "Status: Disconnected";
        connectionStatus.classList.remove("text-blue-800", "font-bold");
        connectionStatus.classList.add("text-red-600");
    });

    // Populate initial chat history
    socket.on("chat_history", (history) => {
        chatBox.innerHTML = "";
        history.forEach(appendMessage);
    });

    // Receive a new real-time message
    socket.on("new_message", (msg) => {
        appendMessage(msg);
    });

    // Receive updated list of online users
    socket.on("update_users", (users) => {
        usersBox.innerHTML = "";
        userCount.innerText = users.length;
        
        users.forEach(user => {
            const userDiv = document.createElement("div");
            userDiv.className = "flex items-center gap-2 mb-1 text-sm";
            
            let icon = "🟢";
            if (user.status === "Busy") icon = "🔴";
            if (user.status === "Idle") icon = "🌙";
            
            userDiv.innerHTML = `<span>${icon}</span> <span class="truncate">${escapeHtml(user.nickname)}</span>`;
            usersBox.appendChild(userDiv);
        });
    });
}

// ==================================
// UTILITY FUNCTIONS
// ==================================

function appendMessage(msg) {
    const msgDiv = document.createElement("div");
    msgDiv.className = "text-sm";
    
    let nickClass = "text-blue-800 font-bold";
    if (msg.nickname === "SYSTEM") {
        nickClass = "text-gray-600 italic";
    }
    
    msgDiv.innerHTML = `<span class="text-gray-500">${msg.timestamp}</span> <span class="${nickClass}">${escapeHtml(msg.nickname)}:</span> <span class="break-words">${escapeHtml(msg.message)}</span>`;
    
    chatBox.appendChild(msgDiv);
    
    // Auto scroll to bottom
    chatBox.scrollTop = chatBox.scrollHeight;
}

// Basic HTML escaping to prevent XSS
function escapeHtml(unsafe) {
    return unsafe
         .replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .replace(/"/g, "&quot;")
         .replace(/'/g, "&#039;");
}

// Make `connectToServer` available globally so Python/Pywebview can call it dynamically
window.connectToServer = connectToServer;
