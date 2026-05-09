let socket = null;
let currentNickname = "";

// DOM Element References
const loginModal = document.getElementById("login-modal");
const mainApp = document.getElementById("main-app");
const nicknameInput = document.getElementById("nickname-input");
const fontInput = document.getElementById("font-input");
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
        const chosenFont = fontInput ? fontInput.value : "'VT323', monospace";
        socket.emit("join", { nickname: currentNickname, font: chosenFont });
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
            const chosenFont = fontInput ? fontInput.value : "'VT323', monospace";
            socket.emit("join", { nickname: currentNickname, font: chosenFont });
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
            
            userDiv.innerHTML = `<span>${icon}</span> <span class="truncate" style="font-family: ${user.font || "'VT323', monospace"}; color: ${user.color || '#1a1a1a'}">${escapeHtml(user.nickname)}</span>`;
            usersBox.appendChild(userDiv);
        });
    });
}

// ==================================
// UTILITY FUNCTIONS
// ==================================

function appendMessage(msg) {
    const isMe = msg.nickname === currentNickname;
    const msgContainer = document.createElement("div");
    msgContainer.className = "flex w-full mb-3";
    
    if (msg.nickname === "SYSTEM") {
        msgContainer.className += " justify-center";
        msgContainer.innerHTML = `<span class="text-gray-500 italic text-xs bg-gray-200 px-3 py-1 rounded-full win95-border">${msg.timestamp} - ${escapeHtml(msg.message)}</span>`;
    } else {
        msgContainer.className += isMe ? " justify-end" : " justify-start";
        
        const bubble = document.createElement("div");
        bubble.className = "max-w-[75%] p-2 rounded-lg border-2 border-gray-400 shadow-sm flex flex-col";
        // Accent color for current user, light gray for others
        bubble.style.backgroundColor = isMe ? "#EEB8C4" : "#f3f4f6";
        bubble.style.color = "#1a1a1a";

        const header = document.createElement("div");
        header.className = "text-xs font-bold mb-1 flex justify-between gap-4 border-b border-gray-400 pb-1";
        header.innerHTML = `<span style="color: ${msg.color || '#1a1a1a'}">${escapeHtml(msg.nickname)}</span> <span class="text-gray-600 font-normal">${msg.timestamp}</span>`;
        
        const body = document.createElement("div");
        body.className = "break-words text-base font-sans";
        body.style.fontFamily = msg.font || "'VT323', monospace";
        body.textContent = msg.message;
        
        bubble.appendChild(header);
        bubble.appendChild(body);
        msgContainer.appendChild(bubble);
    }
    
    chatBox.appendChild(msgContainer);
    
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
