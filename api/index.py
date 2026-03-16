from pathlib import Path
import sys


ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.append(str(BACKEND_DIR))

from main import app as fastapi_app


async def app(scope, receive, send):
    if scope["type"] == "http":
        path = scope.get("path", "")
        if path.startswith("/api"):
            trimmed_path = path[4:] or "/"
            scope = {
                **scope,
                "path": trimmed_path,
                "root_path": "/api",
            }

    await fastapi_app(scope, receive, send)