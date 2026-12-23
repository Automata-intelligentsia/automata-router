# Lumen — native desktop shell. No browser, no console.
# Close the window and the gateway keeps running; the tray icon brings it back.
import ctypes
import os
import subprocess
import sys
import threading
import time
import urllib.request

import tkinter as tk

PORT = 20130
URL = f"http://127.0.0.1:{PORT}/dashboard"
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
NODE = r"C:\Users\drewd\.hermes\tools\node-26.12.1-win32-x64\node.exe"
gateway = None

SW_HIDE = 0
GWL_EXSTYLE = -20
WS_EX_TOOLWINDOW = 0x00000080
WS_EX_APPWINDOW = 0x00040000


def ready():
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/login", timeout=2) as res:
            return res.status < 500
    except Exception:
        return False


def start_gateway():
    global gateway
    if ready():
        return
    env = {**os.environ, "PORT": str(PORT), "HOSTNAME": "127.0.0.1"}
    gateway = subprocess.Popen(
        [NODE, os.path.join(ROOT, "node_modules", "next", "dist", "bin", "next"), "dev", "--port", str(PORT)],
        cwd=ROOT, env=env,
        creationflags=subprocess.CREATE_NO_WINDOW,
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )


def stop_gateway():
    if gateway and gateway.poll() is None:
        subprocess.run(["taskkill", "/F", "/T", "/PID", str(gateway.pid)],
                       creationflags=subprocess.CREATE_NO_WINDOW,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def hide_console():
    hwnd = ctypes.windll.kernel32.GetConsoleWindow()
    if hwnd:
        ctypes.windll.user32.ShowWindow(hwnd, SW_HIDE)
        style = ctypes.windll.user32.GetWindowLongW(hwnd, GWL_EXSTYLE)
        style = (style | WS_EX_TOOLWINDOW) & ~WS_EX_APPWINDOW
        ctypes.windll.user32.SetWindowLongW(hwnd, GWL_EXSTYLE, style)


class App:
    def __init__(self):
        self.root = tk.Tk()
        self.root.title("Automata Router")
        self.root.geometry("1180x780")
        self.root.configure(bg="#10140f")
        self.status = tk.StringVar(value="Starting Lumen…")
        tk.Label(self.root, textvariable=self.status, fg="#d7e0cf", bg="#10140f",
                 font=("Segoe UI", 14)).pack(expand=True)
        self.root.protocol("WM_DELETE_WINDOW", self.hide)
        self.tray = None
        threading.Thread(target=self.boot, daemon=True).start()
        self.root.after(300, self.add_tray)

    def boot(self):
        start_gateway()
        for _ in range(150):
            if ready():
                self.root.after(0, self.show_dashboard)
                return
            time.sleep(0.4)
        self.status.set("Lumen did not start. See the gateway log.")

    def show_dashboard(self):
        import webview
        self.root.withdraw()
        webview.create_window("Automata Router", URL, width=1180, height=780, text_select=True)
        webview.start()
        self.root.after(0, self.hide)

    def add_tray(self):
        import pystray
        from PIL import Image, ImageDraw
        img = Image.new("RGB", (64, 64), "#10140f")
        draw = ImageDraw.Draw(img)
        draw.ellipse((8, 8, 56, 56), outline="#c6f24e", width=4)
        draw.ellipse((24, 24, 40, 40), fill="#c6f24e")
        menu = pystray.Menu(
            pystray.MenuItem("Open Lumen", lambda: self.root.after(0, self.show)),
            pystray.MenuItem("Quit", lambda: self.root.after(0, self.quit)),
        )
        self.tray = pystray.Icon("Lumen", img, "Lumen", menu)
        threading.Thread(target=self.tray.run, daemon=True).start()

    def show(self):
        self.root.deiconify()
        self.root.lift()

    def hide(self):
        self.root.withdraw()

    def quit(self):
        stop_gateway()
        if self.tray:
            self.tray.stop()
        self.root.destroy()
        os._exit(0)

    def run(self):
        self.root.mainloop()


if __name__ == "__main__":
    hide_console()
    App().run()
