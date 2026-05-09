import threading
import sys
import os
import json
import random
import webview
from flask import Flask, request
from flask_socketio import SocketIO, emit, disconnect
from datetime import datetime, timezone, timedelta

# Fallback to threading mode (no eventlet monkey patch needed)
app = Flask(__name__)
app.config['SECRET_KEY'] = 'retro_chat_secret!'
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='threading')

# Server State Variables
users = {}  # sid -> {"nickname": str, "status": str, "ip": str}
message_history = []
MAX_HISTORY = 50
banned_ips = set()

WIB = timezone(timedelta(hours=7))

CHAT_COLORS = ['#e6194B', '#3cb44b', '#f58231', '#911eb4', '#42d4f4', '#f032e6', '#469990', '#9A6324', '#800000', '#808000', '#000075']

def get_timestamp():
    return datetime.now(WIB).strftime('[%H:%M:%S]')

# ==========================================
# SERVER GUI BRIDGE (PyWebView API)
# ==========================================

class ServerApi:
    def __init__(self):
        self._window = None
        self._server_thread = None

    def close_window(self):
        """Called from JS to close the Python application."""
        if self._window:
            self._window.destroy()
            os._exit(0)

    def stop_server(self):
        """Standard werkzeug doesn't allow clean exits, so we kill the process."""
        self.close_window()

    def start_server(self):
        """Called from JS to spawn the Flask Server Thread."""
        self.log("[SYSTEM] Starting Server Thread on 0.0.0.0:5000...")
        self._server_thread = threading.Thread(target=self.run_flask, daemon=True)
        self._server_thread.start()

    def run_flask(self):
        import logging
        log = logging.getLogger('werkzeug')
        log.setLevel(logging.ERROR)
        try:
            socketio.run(app, host='0.0.0.0', port=5000, allow_unsafe_werkzeug=True)
        except Exception as e:
            self.log(f"[ERROR] Server failed to start: {e}")

    def log(self, msg):
        """Send a log message to the JS frontend."""
        if self._window:
            # Safely escape backticks and slashes for Javascript evaluation
            safe_msg = msg.replace('\\', '\\\\').replace('`', '\\`').replace('$', '\\$')
            self._window.evaluate_js(f"if (window.serverApi) window.serverApi.addLog(`{safe_msg}`);")
        else:
            print(msg)

    def refresh_users(self):
        """Send the active users dictionary to the JS frontend."""
        if not self._window: return
        user_list = [{"sid": sid, "nickname": d["nickname"], "ip": d["ip"]} for sid, d in users.items()]
        # Serialize to JSON array
        self._window.evaluate_js(f"if (window.serverApi) window.serverApi.updateUsers({json.dumps(user_list)});")

    def refresh_bans(self):
        """Send the banned IPs list to the JS frontend."""
        if not self._window: return
        self._window.evaluate_js(f"if (window.serverApi) window.serverApi.updateBans({json.dumps(list(banned_ips))});")

    def kick_user(self, sid):
        if sid in users:
            nickname = users[sid]['nickname']
            self.log(f"[ACTION] Kicked active user: {nickname}")
            socketio.server.disconnect(sid)

    def ban_user(self, sid):
        if sid in users:
            ip = users[sid]['ip']
            nickname = users[sid]['nickname']
            banned_ips.add(ip)
            self.log(f"[ACTION] BANNED IP ADDRESS: {ip} (Used by: {nickname})")
            self.refresh_bans()
            socketio.server.disconnect(sid)

    def unban_ip(self, ip):
        if ip in banned_ips:
            banned_ips.remove(ip)
            self.log(f"[ACTION] UN-BANNED IP ADDRESS: {ip}")
            self.refresh_bans()

# Global API instance
api = ServerApi()

def log_to_gui(msg):
    api.log(msg)


# ==========================================
# FLASK SOCKET-IO BACKEND ROUTES
# ==========================================

@socketio.on('connect')
def handle_connect():
    ip = request.remote_addr
    if ip in banned_ips:
        log_to_gui(f"[REJECTED] Blocked connection from BANNED IP: {ip}")
        return False  # Returning False rejects the connection instantly
        
    log_to_gui(f"[CONNECTED] Client SID: {request.sid} (IP: {ip})")

@socketio.on('disconnect')
def handle_disconnect():
    if request.sid in users:
        nickname = users[request.sid]['nickname']
        ip = users[request.sid]['ip']
        del users[request.sid]
        
        socketio.emit('update_users', list(users.values()))
        
        sys_msg = {
            "nickname": "SYSTEM",
            "message": f"{nickname} has left the chat.",
            "timestamp": get_timestamp()
        }
        message_history.append(sys_msg)
        socketio.emit('new_message', sys_msg)
        
        log_to_gui(f"[DISCONNECTED] {nickname} ({request.sid}) [IP: {ip}]")
        api.refresh_users()

@socketio.on('join')
def handle_join(data):
    ip = request.remote_addr
    nickname = data.get('nickname', 'Anonymous')
    font = data.get('font', "'VT323', monospace")
    user_color = random.choice(CHAT_COLORS)
    users[request.sid] = {"nickname": nickname, "status": "Online", "ip": ip, "color": user_color, "font": font}
    
    emit('chat_history', message_history)
    socketio.emit('update_users', list(users.values()))
    
    sys_msg = {
        "nickname": "SYSTEM",
        "message": f"{nickname} has joined the chat.",
        "timestamp": get_timestamp()
    }
    message_history.append(sys_msg)
    if len(message_history) > MAX_HISTORY:
        message_history.pop(0)
    socketio.emit('new_message', sys_msg)
    
    log_to_gui(f"[JOINED] {nickname} joined the room from IP: {ip}")
    api.refresh_users()

@socketio.on('send_message')
def handle_message(data):
    if request.sid not in users:
        return
    msg_text = data.get('message', '').strip()
    if not msg_text:
        return
    
    nickname = users[request.sid]['nickname']
    color = users[request.sid].get('color', '#000000')
    font = users[request.sid].get('font', "'VT323', monospace")
    msg_obj = {
        "nickname": nickname,
        "message": msg_text,
        "timestamp": get_timestamp(),
        "color": color,
        "font": font
    }
    message_history.append(msg_obj)
    if len(message_history) > MAX_HISTORY:
        message_history.pop(0)
    socketio.emit('new_message', msg_obj)
    
    log_to_gui(f"[CHAT] {nickname}: {msg_text}")

@socketio.on('change_status')
def handle_status(data):
    if request.sid in users:
        new_status = data.get('status', 'Online')
        users[request.sid]['status'] = new_status
        socketio.emit('update_users', list(users.values()))
        log_to_gui(f"[STATUS] {users[request.sid]['nickname']} changed status to {new_status}")


# ==========================================
# PYWEBVIEW WINDOW INITIALIZATION
# ==========================================

def on_loaded(window):
    # Optional logic to run after UI is fully loaded
    pass

def main():
    # Setup PyInstaller compatible path resolution
    if hasattr(sys, '_MEIPASS'):
        base_path = sys._MEIPASS
    else:
        base_path = os.path.abspath(".")
        
    html_path = os.path.join(base_path, 'gui', 'server.html')
    
    if not os.path.exists(html_path):
        print(f"Error: Could not find UI file at {html_path}")
        sys.exit(1)
        
    # Create the Frameless PyWebView Window
    window = webview.create_window(
        title='A5 ChatRoom - Server Admin',
        url=f'file://{html_path}',
        width=850,
        height=600,
        resizable=True,
        frameless=True,
        js_api=api
    )
    
    api._window = window
    webview.start(on_loaded, window)

if __name__ == '__main__':
    main()
