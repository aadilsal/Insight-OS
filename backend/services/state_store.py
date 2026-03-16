from __future__ import annotations

from pathlib import Path
import json
from threading import Lock
from typing import Any, Dict


STATE_DIR = Path(__file__).resolve().parents[1] / "runtime_state"
AUTH_SESSIONS_FILE = STATE_DIR / "auth_sessions.json"
JOBS_FILE = STATE_DIR / "jobs.json"


class JsonStateStore:
    def __init__(self) -> None:
        self._lock = Lock()
        STATE_DIR.mkdir(parents=True, exist_ok=True)
        self._ensure_file(AUTH_SESSIONS_FILE)
        self._ensure_file(JOBS_FILE)

    def _ensure_file(self, path: Path) -> None:
        if path.exists():
            return
        path.write_text("{}", encoding="utf-8")

    def _load(self, path: Path) -> Dict[str, Any]:
        try:
            payload = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError, json.JSONDecodeError):
            return {}

        if isinstance(payload, dict):
            return payload
        return {}

    def _save(self, path: Path, payload: Dict[str, Any]) -> None:
        with self._lock:
            path.write_text(json.dumps(payload, ensure_ascii=True), encoding="utf-8")

    def load_auth_sessions(self) -> Dict[str, Dict[str, str]]:
        return self._load(AUTH_SESSIONS_FILE)

    def save_auth_sessions(self, sessions: Dict[str, Dict[str, str]]) -> None:
        self._save(AUTH_SESSIONS_FILE, sessions)

    def load_jobs(self) -> Dict[str, Dict[str, Any]]:
        return self._load(JOBS_FILE)

    def save_jobs(self, jobs: Dict[str, Dict[str, Any]]) -> None:
        self._save(JOBS_FILE, jobs)


state_store = JsonStateStore()