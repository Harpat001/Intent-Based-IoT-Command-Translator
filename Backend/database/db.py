
import sqlite3
from pathlib import Path


# Resolve the Backend directory from this file's location.
BACKEND_DIR = Path(__file__).resolve().parent.parent

DATABASE_DIR = BACKEND_DIR / "database"
DATABASE_PATH = DATABASE_DIR / "smart_home.db"


def get_connection():
    """Create a SQLite connection with foreign keys enabled."""
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_database():
    """
    Create the database tables if they do not exist.
    Existing data will be preserved.
    """
    DATABASE_DIR.mkdir(parents=True, exist_ok=True)

    connection = get_connection()

    try:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS rooms (
                room_id TEXT PRIMARY KEY,
                name TEXT NOT NULL
                    CHECK (length(trim(name)) > 0)
            );

            CREATE TABLE IF NOT EXISTS devices (
                device_id TEXT PRIMARY KEY,
                name TEXT NOT NULL
                    CHECK (length(trim(name)) > 0),

                type TEXT NOT NULL,
                room_id TEXT NOT NULL,

                FOREIGN KEY (room_id)
                    REFERENCES rooms(room_id)
                    ON DELETE RESTRICT
                    ON UPDATE RESTRICT
            );

            CREATE INDEX IF NOT EXISTS idx_devices_room_id
                ON devices(room_id);

            CREATE INDEX IF NOT EXISTS idx_devices_type
                ON devices(type);

            CREATE TABLE IF NOT EXISTS device_states (
                device_id TEXT PRIMARY KEY,

                state_json TEXT NOT NULL
                    DEFAULT '{}'
                    CHECK (json_valid(state_json)),

                FOREIGN KEY (device_id)
                    REFERENCES devices(device_id)
                    ON DELETE CASCADE
                    ON UPDATE RESTRICT
            );

            CREATE TABLE IF NOT EXISTS sensor_readings (
                reading_id INTEGER PRIMARY KEY AUTOINCREMENT,

                device_id TEXT NOT NULL,

                measurement TEXT NOT NULL,
                value REAL NOT NULL,
                unit TEXT NOT NULL,

                recorded_at TEXT NOT NULL
                    DEFAULT (
                        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
                    ),

                FOREIGN KEY (device_id)
                    REFERENCES devices(device_id)
                    ON DELETE CASCADE
                    ON UPDATE RESTRICT
            );

            CREATE INDEX IF NOT EXISTS idx_sensor_readings_device_time
                ON sensor_readings(device_id, recorded_at);
            """
        )

        connection.commit()

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()
