
import json
import random
import time
from datetime import datetime, timezone

import paho.mqtt.client as mqtt
from pydantic import ValidationError

from command_schema import IoTCommand
from device_registry import get_device_type
from services.home_service import (
    get_device,
    update_device_state,
    record_sensor_reading,
)

MQTT_HOST = "localhost"
MQTT_PORT = 1883
COMMAND_TOPIC = "iot/commands"


def get_state_changes(device, command):
    """Translate a validated command into simulated device-state changes."""

    device_type = device["type"]
    action = command.action
    value = command.value
    state = device["state"]

    if action == "turn_on":
        changes = {"power": "ON"}

        if device_type == "light":
            changes["brightness"] = (
                value if value is not None else
                state.get("brightness") or 1
            )
        elif device_type == "fan":
            changes["speed"] = (
                value if value is not None else
                state.get("speed") or 1
            )

        return changes

    if action == "turn_off":
        return {"power": "OFF"}

    if action == "set_brightness":
        return {"brightness": value}

    if action == "set_speed":
        return {"speed": value}

    if action == "set_temperature":
        return {"target_temperature": value}

    if action == "set_mode":
        return {"mode": value}

    if action == "set_fan_speed":
        return {"fan_speed": value}

    if action == "open":
        return {"position": 100}

    if action == "close":
        return {"position": 0}

    if action == "set_position":
        return {"position": value}

    if action == "lock":
        return {"lock_state": "LOCKED"}

    if action == "unlock":
        return {"lock_state": "UNLOCKED"}

    if action == "start_stream":
        return {"streaming": True}

    if action == "stop_stream":
        return {"streaming": False}

    if action == "set_volume":
        return {"volume": value}

    if action == "mute":
        return {"muted": True}

    if action == "unmute":
        return {"muted": False}

    if device_type == "washing_machine":
        if action == "start":
            return {"power": "ON", "cycle_status": "running"}

        if action == "pause":
            return {"cycle_status": "paused"}

        if action == "stop":
            return {"power": "OFF", "cycle_status": "idle"}

    return None


def simulate_sensor_reading(device, action):
    """Generate simulated sensor readings and persist them in SQLite."""

    device_type = device["type"]
    device_id = device["device_id"]

    if device_type == "temperature_sensor" and action == "read_temperature":
        measurement = "temperature"
        value = round(random.uniform(20.0, 32.0), 1)
        unit = "C"

    elif device_type == "humidity_sensor" and action == "read_humidity":
        measurement = "humidity"
        value = round(random.uniform(30.0, 80.0), 1)
        unit = "%"

    elif device_type == "motion_sensor" and action == "read_motion":
        measurement = "motion_detected"
        value = random.choice([0, 1])
        unit = ""

    else:
        raise ValueError(
            f"Unsupported sensor action '{action}' for {device_type}"
        )

    record_sensor_reading(
        device_id=device_id,
        measurement=measurement,
        value=value,
        unit=unit,
    )

    return {
        "measurement": measurement,
        "value": bool(value) if measurement == "motion_detected" else value,
        "unit": unit,
        "recorded_at": datetime.now(timezone.utc).isoformat(),
    }


def process_command(payload):
    """Validate, simulate, and persist one MQTT command."""

    command = IoTCommand.model_validate(payload)

    device = get_device(command.device_id)

    if device is None:
        raise ValueError(f"Device not found: {command.device_id}")

    definition = get_device_type(device["type"])

    if definition is None:
        raise ValueError(f"Unsupported device type: {device['type']}")

    if command.action not in definition["actions"]:
        raise ValueError(
            f"Action '{command.action}' is not supported by "
            f"{definition['display_name']}"
        )

    print(
        f"\nReceived command: {command.action} "
        f"-> {device['name']} ({device['device_id']})"
    )

    if device["type"] in {
        "temperature_sensor",
        "humidity_sensor",
        "motion_sensor",
    }:
        result = simulate_sensor_reading(device, command.action)
        print(f"Sensor reading recorded: {result}")
        return

    changes = get_state_changes(device, command)

    if not changes:
        raise ValueError(
            f"No state-change rule for action '{command.action}'"
        )

    # Persist the state only after the emulator has received and processed
    # the command. The service validates the fields and their values.
    update_device_state(command.device_id, changes)

    updated_device = get_device(command.device_id)

    print("Command executed successfully.")
    print("Updated state:")
    print(json.dumps(updated_device["state"], indent=2))


def on_connect(client, userdata, flags, reason_code, properties):
    if reason_code.is_failure:
        print(f"MQTT connection failed: {reason_code}")
        return

    print(f"Connected to MQTT broker at {MQTT_HOST}:{MQTT_PORT}")

    client.subscribe(COMMAND_TOPIC, qos=1)
    print(f"Subscribed to topic: {COMMAND_TOPIC}")


def on_message(client, userdata, message):
    try:
        payload = json.loads(message.payload.decode("utf-8"))
        process_command(payload)

    except (json.JSONDecodeError, ValidationError, ValueError) as error:
        print(f"Command rejected: {error}")

    except Exception as error:
        print(f"Error processing command: {error}")


def main():
    client = mqtt.Client(
        mqtt.CallbackAPIVersion.VERSION2,
        client_id="smart_home_emulator",
    )

    client.on_connect = on_connect
    client.on_message = on_message

    print("Starting smart-home emulator...")

    while True:
        try:
            client.connect(MQTT_HOST, MQTT_PORT, keepalive=60)
            break
        except OSError as error:
            print(f"Broker unavailable: {error}")
            print("Retrying in 3 seconds...")
            time.sleep(3)

    try:
        client.loop_forever()
    except KeyboardInterrupt:
        print("\nStopping smart-home emulator...")
    finally:
        client.disconnect()


if __name__ == "__main__":
    main()
