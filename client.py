import webview
import tkinter as tk
from tkinter import simpledialog
import os
import sys

class WindowApi:
    """API exposed to the Javascript frontend to interact with the Desktop Window."""
    def __init__(self):
        self._window = None

    def close_window(self):
        """Called from JS to close the Python application."""
        if self._window:
            self._window.destroy()

def get_server_ip():
    """Prompt the user for the Server IP using a native Tkinter dialog box."""
    root = tk.Tk()
    root.withdraw() # Hide the main empty Tkinter window
    
    ip = simpledialog.askstring(
        title="Connect to LAN Server", 
        prompt="Enter the Server's LAN IP Address:\n(e.g., 192.168.1.100 or 127.0.0.1)",
        parent=root
    )
    
    root.destroy()
    return ip

def on_loaded(window, ip):
    """Callback function executed as soon as the DOM is loaded."""
    
    # 1. Dynamically pass the IP to our app.js to initiate the Socket.IO connection
    window.evaluate_js(f'if (window.connectToServer) {{ window.connectToServer("{ip}"); }}')
    
    # 2. Inject some JS to bind our custom HTML title bar to pywebview functions
    # This allows us to use the frameless=True mode while still being able to close and drag the window!
    js_window_hooks = """
        // Bind the 'X' buttons to close the application natively
        const closeBtns = document.querySelectorAll('button');
        closeBtns.forEach(btn => {
            if(btn.innerText === 'X') {
                btn.addEventListener('click', () => {
                    if (window.pywebview) {
                        pywebview.api.close_window();
                    }
                });
            }
        });
        
        // Add the magic class that tells pywebview this area is draggable
        const titleBars = document.querySelectorAll('.title-bar');
        titleBars.forEach(bar => {
            bar.classList.add('pywebview-drag-region');
        });
    """
    window.evaluate_js(js_window_hooks)

def main():
    # Step 1: Get the Server IP from the user
    ip = get_server_ip()
    if not ip:
        print("No Server IP provided. Exiting...")
        sys.exit(0)
        
    # Step 2: Resolve the absolute path to gui/index.html
    # hasattr(sys, '_MEIPASS') is used to find files when bundled by PyInstaller
    if hasattr(sys, '_MEIPASS'):
        base_path = sys._MEIPASS
    else:
        base_path = os.path.abspath(".")
        
    html_path = os.path.join(base_path, 'gui', 'index.html')
    
    if not os.path.exists(html_path):
        print(f"Error: Could not find UI file at {html_path}")
        sys.exit(1)
        
    # Step 3: Create the PyWebView Window
    api = WindowApi()
    
    window = webview.create_window(
        title='LAN ChatRoom 95',
        url=f'file://{html_path}',
        width=800,
        height=600,
        resizable=True,
        frameless=True, # Disables the OS window borders so our Win95 UI shines!
        js_api=api
    )
    
    api._window = window
    
    # Step 4: Start the application
    webview.start(on_loaded, (window, ip))

if __name__ == '__main__':
    main()
