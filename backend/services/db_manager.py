from sqlalchemy import create_engine, text
from pathlib import Path
import os
import sqlite3
import time
import uuid
import json

# Store temporary databases in a 'temp_dbs' directory
TEMP_DB_DIR = Path(__file__).resolve().parents[1] / "temp_dbs"
TEMP_DB_DIR.mkdir(parents=True, exist_ok=True)
TEMP_DB_TTL_SECONDS = 60 * 60 * 24  # 24 hours

class TempDBManager:
    def __init__(self):
        # Maps db_id to SQLAlchemy engine
        self.engines = {}
        self.owners = {}

    def _db_path(self, db_id: str) -> str:
        return str(TEMP_DB_DIR / f"{db_id}.db")

    def _owner_path(self, db_id: str) -> str:
        return str(TEMP_DB_DIR / f"{db_id}.owner.json")

    def _set_owner(self, db_id: str, owner_user_id: str) -> None:
        self.owners[db_id] = owner_user_id
        owner_path = self._owner_path(db_id)
        with open(owner_path, "w", encoding="utf-8") as handle:
            json.dump({"owner_user_id": owner_user_id}, handle)

    def _get_owner(self, db_id: str):
        if db_id in self.owners:
            return self.owners[db_id]

        owner_path = self._owner_path(db_id)
        if not os.path.exists(owner_path):
            return None

        try:
            with open(owner_path, "r", encoding="utf-8") as handle:
                payload = json.load(handle)
            owner_user_id = payload.get("owner_user_id")
            if owner_user_id:
                self.owners[db_id] = owner_user_id
            return owner_user_id
        except (OSError, ValueError, json.JSONDecodeError):
            return None

    def assert_db_owner(self, db_id: str, owner_user_id: str) -> None:
        stored_owner = self._get_owner(db_id)
        if not stored_owner:
            raise ValueError("Database ownership metadata not found")
        if stored_owner != owner_user_id:
            raise PermissionError("Access denied for this database")

    def _cleanup_expired_dbs(self) -> None:
        now = time.time()
        for file_name in os.listdir(TEMP_DB_DIR):
            if not file_name.endswith(".db"):
                continue

            db_path = os.path.join(TEMP_DB_DIR, file_name)
            try:
                age_seconds = now - os.path.getmtime(db_path)
                if age_seconds <= TEMP_DB_TTL_SECONDS:
                    continue

                db_id = file_name[:-3]
                engine = self.engines.pop(db_id, None)
                if engine is not None:
                    engine.dispose()

                os.remove(db_path)
                owner_path = self._owner_path(db_id)
                if os.path.exists(owner_path):
                    os.remove(owner_path)
            except OSError:
                # Ignore cleanup errors and allow request flow to continue.
                continue

    def _get_engine(self, db_id: str):
        self._cleanup_expired_dbs()

        if db_id in self.engines:
            return self.engines[db_id]

        db_path = self._db_path(db_id)
        if not os.path.exists(db_path):
            raise ValueError("Database not found")

        engine = create_engine(f"sqlite:///{db_path}")
        self.engines[db_id] = engine
        return engine

    def _touch_db_file(self, db_id: str) -> None:
        db_path = self._db_path(db_id)
        if os.path.exists(db_path):
            os.utime(db_path, None)

    def create_temp_db(self, sql_content: str, owner_user_id: str) -> str:
        """
        Creates a temporary SQLite database, executes the SQL dump,
        and returns a database ID.
        """
        self._cleanup_expired_dbs()

        db_id = str(uuid.uuid4())
        db_path = self._db_path(db_id)
        db_url = f"sqlite:///{db_path}"

        # Use SQLite's script execution to handle semicolons safely across statements.
        with sqlite3.connect(db_path) as connection:
            connection.executescript(sql_content)
            connection.commit()

        engine = create_engine(db_url)
        self.engines[db_id] = engine
        self._set_owner(db_id, owner_user_id)
        self._touch_db_file(db_id)
            
        return db_id

    def execute_query(self, db_id: str, query: str, owner_user_id: str):
        """
        Executes a SELECT query against the temporary database.
        """
        self.assert_db_owner(db_id, owner_user_id)
        engine = self._get_engine(db_id)
        with engine.connect() as connection:
            result = connection.execute(text(query))
            rows = [dict(row._mapping) for row in result]

        self._touch_db_file(db_id)
        return rows

    def explain_query(self, db_id: str, query: str, owner_user_id: str):
        """
        Returns SQLite EXPLAIN QUERY PLAN rows for a SELECT query.
        """
        self.assert_db_owner(db_id, owner_user_id)
        engine = self._get_engine(db_id)
        with engine.connect() as connection:
            result = connection.execute(text(f"EXPLAIN QUERY PLAN {query}"))
            rows = [dict(row._mapping) for row in result]

        self._touch_db_file(db_id)
        return rows

db_manager = TempDBManager()
