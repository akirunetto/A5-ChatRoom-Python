Python Desktop LAN Chat - Antigravity Agent Prompts

Agent, we are building a Local/LAN Multi-Client Chat application that will be compiled into standalone .exe desktop executables.
We will use Python (Flask-SocketIO) for the server, HTML/CSS/JS (Tailwind) for the UI to achieve a Retro Y2K / Windows 9x Aesthetic, and PyWebView to wrap the HTML into a native desktop window.

Please execute these phases sequentially. Wait for my confirmation after each phase.

🛠️ Phase 1: Server Backend (server.py)

Goal: Build a headless Flask-SocketIO server to run on the host machine over LAN.
Instructions:

Generate requirements.txt: Flask, Flask-SocketIO, eventlet, pywebview, pyinstaller.

Create server.py using Flask and Flask-SocketIO.

LAN Binding: Ensure the server runs on 0.0.0.0 (e.g., socketio.run(app, host='0.0.0.0', port=5000)).

Features to Implement:

Chat History: Maintain a list of the last 50 messages. Emit this history to new clients upon joining.

Timestamps: Append local WIB timestamps [HH:mm] to all broadcasted messages.

Presence & Users: Track connected users and their status (Online, Busy, Idle) using a dictionary mapping request.sid to user data. Broadcast update_users event on join/leave/status change.

🎨 Phase 2: Frontend Retro UI (gui/index.html & gui/app.js)

Goal: Build the Retro Y2K aesthetic UI using standard Web Technologies.
Instructions:

Create a gui folder. Inside, create index.html and app.js. Include TailwindCSS via CDN and Socket.IO client script.

Aesthetic (Tailwind):

Create a main container resembling a Windows 9x window (Title bar, close/minimize buttons, menu bar).

Use 3D bevel borders (bright top/left, dark bottom/right).

Use a retro pixel font (e.g., VT323 or Courier New).

UI Elements: Login Modal (Nickname), Chat Box, Online Users Panel (with 🟢/🔴/🌙 icons), Message Input, "Send" button, and a "Status" <select> dropdown.

CRT Overlay: Add a pointer-events-none full-screen div with CSS scanlines/repeating gradients to simulate a CRT monitor. Include a button to toggle this effect.

Logic (app.js): Implement Socket.IO connection logic to connect to the server's LAN IP. Handle history rendering, new messages, and dynamic updates to the Online Users panel.

💻 Phase 3: Desktop Client Wrapper (client.py)

Goal: Wrap the HTML/JS frontend into a native Python Desktop window.
Instructions:

Create client.py using the webview (pywebview) library.

The script should prompt the user (via CLI or a simple tkinter input box) to enter the Server's LAN IP Address (e.g., 192.168.1.X).

Once the IP is provided, pass this IP dynamically to the webview window or start the webview pointing to the local gui/index.html file.

Configure webview.create_window() to have a fixed size (e.g., 800x600), disable the default browser frame if possible to let our custom HTML Windows 9x title bar shine, and start the window.

🚀 Phase 4: Packaging to Executables (build.md)

Goal: Provide instructions on how to compile the Python scripts into .exe files.
Instructions:

Generate a build.md file.

Provide exact PyInstaller commands to package server.py into Server.exe.

Provide exact PyInstaller commands to package client.py into Client.exe (ensure the command includes adding the gui/ folder as a data asset so the HTML/CSS files are bundled inside the .exe). Provide the --noconsole flag for the client so the command prompt hides when running the app.