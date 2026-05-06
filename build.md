# Build Instructions

This document provides the exact commands required to package the Python scripts into standalone desktop executables (`.exe` files) using **PyInstaller**. Since you are on Windows, these commands are formatted for the Windows command prompt/PowerShell.

## Prerequisites

Before building, ensure you have installed all the necessary dependencies in your environment. You can do this by running:

```bash
pip install -r requirements.txt
```

---

## 1. Building the Server (`Server.exe`)

The Server is a headless application (no UI), so we want the console to remain visible when it runs to view logs and connection status. We will package it as a single executable file.

Run the following command in your terminal:

```bash
pyinstaller --onefile --name "Server" server.py
```

- `--onefile`: Packages everything into a single `.exe` file.
- `--name "Server"`: Names the resulting executable `Server.exe`.

---

## 2. Building the Client (`Client.exe`)

The Client features a Graphical User Interface (GUI), so we want to hide the background console window. Additionally, we must tell PyInstaller to bundle our HTML/JS/CSS files inside the executable so it can be deployed as a single standalone file without breaking.

Run the following command in your terminal:

```bash
pyinstaller --noconsole --onefile --name "Client" --add-data "gui;gui" client.py
```

- `--noconsole`: Hides the background command prompt when the user double-clicks the application.
- `--onefile`: Packages everything into a single `.exe` file.
- `--name "Client"`: Names the resulting executable `Client.exe`.
- `--add-data "gui;gui"`: Instructs PyInstaller to bundle the local `gui` folder into the internal executable path, mapped to a folder named `gui` when extracted at runtime. *(Note: The semicolon `;` separator is specifically required for Windows)*.

---

## Where to find your Executables?

Once the build commands finish executing, PyInstaller will have created a few new folders in your directory. 

You can find your finished `Server.exe` and `Client.exe` inside the **`dist/`** folder. You can safely distribute these `.exe` files to anyone on your LAN network!
