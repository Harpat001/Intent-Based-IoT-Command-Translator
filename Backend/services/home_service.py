
import json
import uuid
from datetime import datetime, timezone

from database.db import get_connection
from device_registry import (
    get_default_state,
    get_device_type,
)


# Preserve the existing AI service's room and device IDs.
INITIAL_HOME = {
    "rooms": [
        {
            "room_id": "living_room",
            "name": "Living Room",
        },
        {
            "room_id": "bedroom",
            "name": "Bedroom",
        },
    ],
    "devices": [
        {
            "device_id": "living_room_ceiling_light_1",
            "name": "Living Room Ceiling Light 1",
            "type": "light",
            "room_id": "living_room",
            "state": {"power": "ON", "brightness": 85},
        },
        {
            "device_id": "living_room_ceiling_light_2",
            "name": "Living Room Ceiling Light 2",
            "type": "light",
            "room_id": "living_room",
            "state": {"power": "OFF", "brightness": None},
        },
        {
            "device_id": "living_room_floor_lamp_1",
            "name": "Living Room Floor Lamp 1",
            "type": "light",
            "room_id": "living_room",
            "state": {"power": "ON", "brightness": 60},
        },
        {
            "device_id": "living_room_floor_lamp_2",
            "name": "Living Room Floor Lamp 2",
            "type": "light",
            "room_id": "living_room",
            "state": {"power": "OFF", "brightness": None},
        },
        {
            "device_id": "living_room_table_lamp_1",
            "name": "Living Room Table Lamp 1",
            "type": "light",
            "room_id": "living_room",
            "state": {"power": "ON", "brightness": 40},
        },
        {
            "device_id": "living_room_table_lamp_2",
            "name": "Living Room Table Lamp 2",
            "type": "light",
            "room_id": "living_room",
            "state": {"power": "OFF", "brightness": None},
        },
        {
            "device_id": "bedroom_ceiling_light_1",
            "name": "Bedroom Ceiling Light 1",
            "type": "light",
            "room_id": "bedroom",
            "state": {"power": "OFF", "brightness": None},
        },
        {
            "device_id": "bedroom_ceiling_light_2",
            "name": "Bedroom Ceiling Light 2",
            "type": "light",
            "room_id": "bedroom",
            "state": {"power": "OFF", "brightness": None},
        },
        {
            "device_id": "bedroom_bedside_lamp_1",
            "name": "Bedroom Bedside Lamp 1",
            "type": "light",
            "room_id": "bedroom",
            "state": {"power": "ON", "brightness": 50},
        },
        {
            "device_id": "bedroom_bedside_lamp_2",
            "name": "Bedroom Bedside Lamp 2",
            "type": "light",
            "room_id": "bedroom",
            "state": {"power": "OFF", "brightness": None},
        },
        {
            "device_id": "bedroom_floor_lamp_1",
            "name": "Bedroom Floor Lamp 1",
            "type": "light",
            "room_id": "bedroom",
            "state": {"power": "OFF", "brightness": None},
        },
        {
            "device_id": "bedroom_floor_lamp_2",
            "name": "Bedroom Floor Lamp 2",
            "type": "light",
            "room_id": "bedroom",
            "state": {"power": "OFF", "brightness": None},
        },
        {
            "device_id": "bedroom_fan_1",
            "name": "Bedroom Fan 1",
            "type": "fan",
            "room_id": "bedroom",
            "state": {"power": "ON", "speed": 3},
        },
        {
            "device_id": "bedroom_fan_2",
            "name": "Bedroom Fan 2",
            "type": "fan",
            "room_id": "bedroom",
            "state": {"power": "OFF", "speed": None},
        },
    ],
}


def _new_id(prefix: str) -> str:
    """Generate a stable ID for a newly created record."""
    return f"{prefix}_{uuid.uuid4().hex}"


def _clean_name(name: str) -> str:
    if not isinstance(name, str) or not name.strip():
        raise ValueError("Name must be a non-empty string.")

    return name.strip()


def _row_to_dict(row):
    return dict(row) if row is not None else None


def _validate_device_type(device_type: str) -> dict:
    definition = get_device_type(device_type)

    if definition is None:
        raise ValueError(f"Unsupported device type: {device_type}")

    return definition


def _validate_state(device_type: str, state: dict) -> dict:
    """
    Validate a complete runtime state against the device registry.

    Only fields declared by the registry are accepted.
    Read-only fields cannot be changed through this function.
    """
    if not isinstance(state, dict):
        raise ValueError("Device state must be a dictionary.")

    definition = _validate_device_type(device_type)
    defaults = get_default_state(device_type)

    unknown_fields = set(state) - set(defaults)
    if unknown_fields:
        raise ValueError(
            f"Unsupported state fields for {device_type}: "
            f"{', '.join(sorted(unknown_fields))}"
        )

    read_only = set(definition["read_only_fields"])
    modified_read_only = set(state) & read_only

    if modified_read_only:
        raise ValueError(
            "Read-only fields cannot be changed here: "
            f"{', '.join(sorted(modified_read_only))}"
        )

    validated = defaults.copy()
    validated.update(state)

    # Common power validation.
    if "power" in validated:
        if validated["power"] not in {"ON", "OFF"}:
            raise ValueError("Power must be 'ON' or 'OFF'.")

    # Validate action parameters using registry definitions.
    for action in definition["actions"].values():
        parameter = action.get("parameter")

        if not parameter or parameter not in state:
            continue

        value = state[parameter]
        if value is None:
            continue

        value_type = action.get("type")

        if value_type == "integer":
            if isinstance(value, bool) or not isinstance(value, int):
                raise ValueError(f"{parameter} must be an integer.")

        elif value_type == "number":
            if isinstance(value, bool) or not isinstance(value, (int, float)):
                raise ValueError(f"{parameter} must be a number.")

        elif value_type == "string":
            if not isinstance(value, str):
                raise ValueError(f"{parameter} must be a string.")

        if "minimum" in action and value < action["minimum"]:
            raise ValueError(
                f"{parameter} must be at least {action['minimum']}."
            )

        if "maximum" in action and value > action["maximum"]:
            raise ValueError(
                f"{parameter} must be at most {action['maximum']}."
            )

        if (
            "allowed_values" in action
            and value not in action["allowed_values"]
        ):
            raise ValueError(
                f"Invalid {parameter}. Allowed values: "
                f"{', '.join(action['allowed_values'])}."
            )

    return validated


def initialize_home():
    """
    Insert the initial home only when the database has no rooms and devices.

    This function is safe to call repeatedly. Existing home configuration
    and runtime states are not overwritten.
    """
    connection = get_connection()

    try:
        connection.execute("BEGIN IMMEDIATE")

        room_count = connection.execute(
            "SELECT COUNT(*) AS count FROM rooms"
        ).fetchone()["count"]

        device_count = connection.execute(
            "SELECT COUNT(*) AS count FROM devices"
        ).fetchone()["count"]

        if room_count == 0 and device_count == 0:
            for room in INITIAL_HOME["rooms"]:
                connection.execute(
                    """
                    INSERT INTO rooms (room_id, name)
                    VALUES (?, ?)
                    """,
                    (room["room_id"], room["name"]),
                )

            for device in INITIAL_HOME["devices"]:
                device_type = device["type"]
                _validate_device_type(device_type)

                default_state = get_default_state(device_type)
                initial_state = default_state.copy()
                initial_state.update(device["state"])

                # Validate before saving.
                initial_state = _validate_state(
                    device_type,
                    initial_state,
                )

                connection.execute(
                    """
                    INSERT INTO devices
                        (device_id, name, type, room_id)
                    VALUES (?, ?, ?, ?)
                    """,
                    (
                        device["device_id"],
                        device["name"],
                        device_type,
                        device["room_id"],
                    ),
                )

                connection.execute(
                    """
                    INSERT INTO device_states (device_id, state_json)
                    VALUES (?, ?)
                    """,
                    (
                        device["device_id"],
                        json.dumps(initial_state),
                    ),
                )

        elif room_count == 0 or device_count == 0:
            raise RuntimeError(
                "The database contains a partial home configuration. "
                "Inspect the rooms and devices tables before seeding."
            )

        connection.commit()

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


def list_rooms():
    connection = get_connection()

    try:
        rows = connection.execute(
            """
            SELECT
                r.room_id,
                r.name,
                COUNT(d.device_id) AS device_count
            FROM rooms AS r
            LEFT JOIN devices AS d ON d.room_id = r.room_id
            GROUP BY r.room_id, r.name
            ORDER BY r.name COLLATE NOCASE
            """
        ).fetchall()

        return [dict(row) for row in rows]

    finally:
        connection.close()


def list_devices(room_id: str | None = None):
    connection = get_connection()

    try:
        query = """
            SELECT
                d.device_id,
                d.name,
                d.type,
                d.room_id,
                r.name AS room_name,
                ds.state_json
            FROM devices AS d
            JOIN rooms AS r ON r.room_id = d.room_id
            LEFT JOIN device_states AS ds
                ON ds.device_id = d.device_id
        """

        parameters = ()

        if room_id is not None:
            query += " WHERE d.room_id = ?"
            parameters = (room_id,)

        query += " ORDER BY r.name COLLATE NOCASE, d.name COLLATE NOCASE"

        rows = connection.execute(query, parameters).fetchall()

        devices = []

        for row in rows:
            device = dict(row)
            raw_state = device.pop("state_json", None)
            device["state"] = json.loads(raw_state or "{}")
            devices.append(device)

        return devices

    finally:
        connection.close()


def get_device(device_id: str):
    connection = get_connection()

    try:
        row = connection.execute(
            """
            SELECT
                d.device_id,
                d.name,
                d.type,
                d.room_id,
                r.name AS room_name,
                ds.state_json
            FROM devices AS d
            JOIN rooms AS r ON r.room_id = d.room_id
            LEFT JOIN device_states AS ds
                ON ds.device_id = d.device_id
            WHERE d.device_id = ?
            """,
            (device_id,),
        ).fetchone()

        if row is None:
            return None

        device = dict(row)
        raw_state = device.pop("state_json", None)
        device["state"] = json.loads(raw_state or "{}")

        return device

    finally:
        connection.close()


def add_room(name: str):
    room_id = _new_id("room")
    name = _clean_name(name)

    connection = get_connection()

    try:
        connection.execute(
            "INSERT INTO rooms (room_id, name) VALUES (?, ?)",
            (room_id, name),
        )
        connection.commit()

        return {
            "room_id": room_id,
            "name": name,
        }

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


def rename_room(room_id: str, name: str):
    name = _clean_name(name)
    connection = get_connection()

    try:
        cursor = connection.execute(
            "UPDATE rooms SET name = ? WHERE room_id = ?",
            (name, room_id),
        )

        if cursor.rowcount == 0:
            raise ValueError(f"Room not found: {room_id}")

        connection.commit()

        return {
            "room_id": room_id,
            "name": name,
        }

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


def delete_room(room_id: str):
    """A room can only be deleted after its devices have been moved/deleted."""
    connection = get_connection()

    try:
        cursor = connection.execute(
            "DELETE FROM rooms WHERE room_id = ?",
            (room_id,),
        )

        if cursor.rowcount == 0:
            raise ValueError(f"Room not found: {room_id}")

        connection.commit()

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


def add_device(
    name: str,
    device_type: str,
    room_id: str,
):
    name = _clean_name(name)
    _validate_device_type(device_type)

    device_id = _new_id("dev")
    initial_state = get_default_state(device_type)

    connection = get_connection()

    try:
        room = connection.execute(
            "SELECT room_id FROM rooms WHERE room_id = ?",
            (room_id,),
        ).fetchone()

        if room is None:
            raise ValueError(f"Room not found: {room_id}")

        connection.execute(
            """
            INSERT INTO devices (device_id, name, type, room_id)
            VALUES (?, ?, ?, ?)
            """,
            (device_id, name, device_type, room_id),
        )

        connection.execute(
            """
            INSERT INTO device_states (device_id, state_json)
            VALUES (?, ?)
            """,
            (device_id, json.dumps(initial_state)),
        )

        connection.commit()

        return get_device(device_id)

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


def update_device(
    device_id: str,
    name: str | None = None,
    room_id: str | None = None,
):
    """Rename or move a device without changing its ID or runtime state."""
    changes = []
    parameters = []

    if name is not None:
        changes.append("name = ?")
        parameters.append(_clean_name(name))

    if room_id is not None:
        changes.append("room_id = ?")
        parameters.append(room_id)

    if not changes:
        raise ValueError("Provide a new name, a room_id, or both.")

    connection = get_connection()

    try:
        existing = connection.execute(
            "SELECT device_id FROM devices WHERE device_id = ?",
            (device_id,),
        ).fetchone()

        if existing is None:
            raise ValueError(f"Device not found: {device_id}")

        if room_id is not None:
            room = connection.execute(
                "SELECT room_id FROM rooms WHERE room_id = ?",
                (room_id,),
            ).fetchone()

            if room is None:
                raise ValueError(f"Room not found: {room_id}")

        parameters.append(device_id)

        connection.execute(
            f"UPDATE devices SET {', '.join(changes)} WHERE device_id = ?",
            parameters,
        )

        connection.commit()

        return get_device(device_id)

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


def delete_device(device_id: str):
    """Delete a device and its associated state/history."""
    connection = get_connection()

    try:
        cursor = connection.execute(
            "DELETE FROM devices WHERE device_id = ?",
            (device_id,),
        )

        if cursor.rowcount == 0:
            raise ValueError(f"Device not found: {device_id}")

        connection.commit()

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


def update_device_state(device_id: str, changes: dict):
    """
    Update controllable state fields only.

    Sensor values and other registry read-only fields must be written
    through the sensor-reading path, not through this function.
    """
    if not isinstance(changes, dict) or not changes:
        raise ValueError("Provide at least one state change.")

    connection = get_connection()

    try:
        row = connection.execute(
            """
            SELECT d.type, ds.state_json
            FROM devices AS d
            LEFT JOIN device_states AS ds
                ON ds.device_id = d.device_id
            WHERE d.device_id = ?
            """,
            (device_id,),
        ).fetchone()

        if row is None:
            raise ValueError(f"Device not found: {device_id}")

        device_type = row["type"]
        definition = _validate_device_type(device_type)

        allowed_fields = set(definition["controllable_fields"])
        invalid_fields = set(changes) - allowed_fields

        if invalid_fields:
            raise ValueError(
                "These fields cannot be changed directly: "
                f"{', '.join(sorted(invalid_fields))}"
            )

        current_state = json.loads(row["state_json"] or "{}")
        current_state.update(changes)

        validated_state = _validate_state(
            device_type,
            current_state,
        )

        connection.execute(
            """
            INSERT INTO device_states (device_id, state_json)
            VALUES (?, ?)
            ON CONFLICT(device_id)
            DO UPDATE SET state_json = excluded.state_json
            """,
            (device_id, json.dumps(validated_state)),
        )

        connection.commit()

        return {
            "device_id": device_id,
            "state": validated_state,
        }

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


def record_sensor_reading(
    device_id: str,
    measurement: str,
    value: float,
    unit: str,
):
    """Record a sensor reading without allowing arbitrary device types."""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError("Sensor reading value must be numeric.")

    if not isinstance(measurement, str) or not measurement.strip():
        raise ValueError("Measurement must be a non-empty string.")

    if not isinstance(unit, str) or not unit.strip():
        raise ValueError("Unit must be a non-empty string.")

    connection = get_connection()

    try:
        row = connection.execute(
            "SELECT type FROM devices WHERE device_id = ?",
            (device_id,),
        ).fetchone()

        if row is None:
            raise ValueError(f"Device not found: {device_id}")

        definition = _validate_device_type(row["type"])
        read_only_fields = set(definition["read_only_fields"])

        # Map each supported sensor type to its permitted measurement.
        allowed_measurements = {
            "temperature_sensor": {"temperature": "C"},
            "humidity_sensor": {"humidity": "%"},
            "motion_sensor": {"motion_detected": ""},
        }

        allowed = allowed_measurements.get(row["type"])

        if not allowed or measurement not in allowed:
            raise ValueError(
                f"'{measurement}' is not a supported reading for "
                f"{row['type']}."
            )

        expected_unit = allowed[measurement]

        if unit != expected_unit:
            raise ValueError(
                f"Unit for {measurement} must be '{expected_unit}'."
            )

        if row["type"] == "motion_sensor" and value not in (0, 1):
            raise ValueError("Motion value must be 0 or 1.")

        if measurement not in read_only_fields:
            raise ValueError("Measurement is not a read-only sensor field.")

        recorded_at = datetime.now(timezone.utc).isoformat()

        connection.execute(
            """
            INSERT INTO sensor_readings
                (device_id, measurement, value, unit, recorded_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                device_id,
                measurement,
                value,
                unit,
                recorded_at,
            ),
        )

        # Keep the latest reading in the device's display state as well.
        current_row = connection.execute(
            """
            SELECT state_json
            FROM device_states
            WHERE device_id = ?
            """,
            (device_id,),
        ).fetchone()

        current_state = json.loads(
            current_row["state_json"] if current_row else "{}"
        )
        current_state[measurement] = (
            bool(value) if row["type"] == "motion_sensor" else value
        )
        current_state["last_updated"] = recorded_at

        connection.execute(
            """
            INSERT INTO device_states (device_id, state_json)
            VALUES (?, ?)
            ON CONFLICT(device_id)
            DO UPDATE SET state_json = excluded.state_json
            """,
            (device_id, json.dumps(current_state)),
        )

        connection.commit()

        return {
            "device_id": device_id,
            "measurement": measurement,
            "value": value,
            "unit": unit,
            "recorded_at": recorded_at,
        }

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


def list_sensor_readings(
    device_id: str,
    limit: int = 50,
):
    if isinstance(limit, bool) or not isinstance(limit, int) or limit < 1:
        raise ValueError("Limit must be a positive integer.")

    connection = get_connection()

    try:
        rows = connection.execute(
            """
            SELECT
                reading_id,
                device_id,
                measurement,
                value,
                unit,
                recorded_at
            FROM sensor_readings
            WHERE device_id = ?
            ORDER BY recorded_at DESC, reading_id DESC
            LIMIT ?
            """,
            (device_id, limit),
        ).fetchall()

        return [dict(row) for row in rows]

    finally:
        connection.close()
