
from flask import Flask, request, jsonify
from flask_cors import CORS

from database.db import initialize_database
from services.home_service import (
    initialize_home,
    list_rooms,
    add_room,
    rename_room,
    delete_room,
    list_devices,
    get_device,
    add_device,
    update_device,
    delete_device,
)
from services.ai_service import interpret_command
from services.mqtt_service import MQTTService
from services.home_service import update_device_state
from services.command_service import execute_command

app = Flask(__name__)
CORS(app)


# Initialize the database and default home configuration.
initialize_database()
initialize_home()
mqtt_service = MQTTService()
mqtt_connected = False

try:
    mqtt_service.connect()
    mqtt_connected = True
    print("Connected to MQTT broker")
except Exception as error:
    print("MQTT connection failed:", error)

@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "Backend is running"
    })


# -------------------------
# Room endpoints
# -------------------------

@app.route("/rooms", methods=["GET"])
def get_rooms():
    try:
        return jsonify({
            "rooms": list_rooms()
        })

    except Exception as error:
        print("Room retrieval error:", error)
        return jsonify({"error": "Failed to retrieve rooms"}), 500


@app.route("/rooms", methods=["POST"])
def create_room():
    data = request.get_json(silent=True) or {}
    name = data.get("name", "")

    try:
        room = add_room(name)
        return jsonify({
            "message": "Room created successfully",
            "room": room
        }), 201

    except ValueError as error:
        return jsonify({"error": str(error)}), 400

    except Exception as error:
        print("Room creation error:", error)
        return jsonify({"error": "Failed to create room"}), 500


@app.route("/rooms/<room_id>", methods=["PATCH"])
def edit_room(room_id):
    data = request.get_json(silent=True) or {}
    name = data.get("name")

    if name is None:
        return jsonify({
            "error": "Name is required"
        }), 400

    try:
        room = rename_room(room_id, name)
        return jsonify({
            "message": "Room renamed successfully",
            "room": room
        })

    except ValueError as error:
        return jsonify({"error": str(error)}), 400

    except Exception as error:
        print("Room update error:", error)
        return jsonify({"error": "Failed to update room"}), 500


@app.route("/rooms/<room_id>", methods=["DELETE"])
def remove_room(room_id):
    try:
        result = delete_room(room_id)
        return jsonify({
            "message": "Room deleted successfully",
            "result": result
        })

    except ValueError as error:
        return jsonify({"error": str(error)}), 400

    except Exception as error:
        print("Room deletion error:", error)
        return jsonify({"error": "Failed to delete room"}), 500


# -------------------------
# Device endpoints
# -------------------------

@app.route("/devices", methods=["GET"])
def get_devices():
    room_id = request.args.get("room_id")

    try:
        return jsonify({
            "devices": list_devices(room_id=room_id)
        })

    except Exception as error:
        print("Device retrieval error:", error)
        return jsonify({"error": "Failed to retrieve devices"}), 500


@app.route("/devices", methods=["POST"])
def create_device():
    data = request.get_json(silent=True) or {}

    name = data.get("name", "")
    device_type = data.get("type", "")
    room_id = data.get("room_id", "")

    try:
        device = add_device(
            name=name,
            device_type=device_type,
            room_id=room_id
        )

        return jsonify({
            "message": "Device created successfully",
            "device": device
        }), 201

    except ValueError as error:
        return jsonify({"error": str(error)}), 400

    except Exception as error:
        print("Device creation error:", error)
        return jsonify({"error": "Failed to create device"}), 500


@app.route("/devices/<device_id>", methods=["GET"])
def get_device_details(device_id):
    try:
        device = get_device(device_id)

        if device is None:
            return jsonify({"error": "Device not found"}), 404

        return jsonify({
            "device": device
        })

    except Exception as error:
        print("Device retrieval error:", error)
        return jsonify({"error": "Failed to retrieve device"}), 500


@app.route("/devices/<device_id>", methods=["PATCH"])
def edit_device(device_id):
    data = request.get_json(silent=True) or {}

    # Only these configuration fields can be changed here.
    allowed_fields = {"name", "room_id"}
    invalid_fields = set(data.keys()) - allowed_fields

    if invalid_fields:
        return jsonify({
            "error": (
                "Unsupported field(s): "
                + ", ".join(sorted(invalid_fields))
            )
        }), 400

    if not data:
        return jsonify({
            "error": "Provide a name or room_id to update"
        }), 400

    try:
        device = update_device(
            device_id=device_id,
            name=data.get("name"),
            room_id=data.get("room_id")
        )

        return jsonify({
            "message": "Device updated successfully",
            "device": device
        })

    except ValueError as error:
        return jsonify({"error": str(error)}), 400

    except Exception as error:
        print("Device update error:", error)
        return jsonify({"error": "Failed to update device"}), 500


@app.route("/devices/<device_id>", methods=["DELETE"])
def remove_device(device_id):
    try:
        result = delete_device(device_id)

        return jsonify({
            "message": "Device deleted successfully",
            "result": result
        })

    except ValueError as error:
        return jsonify({"error": str(error)}), 400

    except Exception as error:
        print("Device deletion error:", error)
        return jsonify({"error": "Failed to delete device"}), 500


# -------------------------
# AI command interpretation
# -------------------------

@app.route("/interpret", methods=["POST"])
def interpret():
    data = request.get_json(silent=True) or {}
    command = data.get("command", "")

    if not isinstance(command, str) or not command.strip():
        return jsonify({
            "error": "Command is required"
        }), 400

    try:
        result = interpret_command(command.strip())

        if result.status == "needs_clarification":
            return jsonify({
                "status": "needs_clarification",
                "message": result.clarification,
                "json": result.model_dump()
            })

        if not mqtt_connected:
            return jsonify({
                "error": "MQTT broker is unavailable. Command was not published."
            }), 503

        execution = execute_command(result.command, mqtt_service)

        return jsonify({
            "status": "published",
            "device": execution["device_id"],
            "action": execution["action"],
            "value": execution["value"],
            "message": execution["message"],
           "state": execution["state"],
            "json": result.model_dump()
        })

    except Exception as error:
        print("AI interpretation error:", error)

        error_message = str(error)

        if (
            "RESOURCE_EXHAUSTED" in error_message
            or "429" in error_message
        ):
            return jsonify({
                "error": (
                    "Gemini API quota exceeded. "
                    "Please try again later."
                )
            }), 429

        return jsonify({
            "error": "Failed to interpret command"
        }), 500


if __name__ == "__main__":
    app.run(debug=True)
