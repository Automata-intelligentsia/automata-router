import os, subprocess, sys
src = os.path.join(os.path.dirname(__file__), "lumen.py")
subprocess.Popen(
    [sys.executable, src],
    cwd=os.path.dirname(src),
    creationflags=subprocess.CREATE_NO_WINDOW | subprocess.DETACHED_PROCESS,
    close_fds=True,
)
