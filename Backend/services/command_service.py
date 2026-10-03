
from services.home_service import get_device
from device_registry import get_device_type
from command_schema import IoTCommand


def execute_command(command: IoTCommand, mqtt_service):
    """
    Validate the command and publish it to MQTT.

    The emulator is responsible for updating the stored device state
    after it receives and processes the command.
    """

    device = get_device(command.device_id)

    if device is None:
        raise ValueError(
            f"Device '{command.device_id}' does not exist"
        )

    definition = get_device_type(device["type"])

    if definition is None:
        raise ValueError(
            f"Unsupported device type '{device['type']}'"
        )

    actions = definition.get("actions", {})
    supported_actions = list(actions.keys())

    if command.action not in supported_actions:
        raise ValueError(
            f"Action '{command.action}' is not supported by "
            f"{device['name']}"
        )

    # Publish the command. Do not update SQLite here.
    mqtt_service.publish_command(command)

    return {
        "device_id": command.device_id,
        "device_name": device["name"],
        "action": command.action,
        "value": command.value,
        "state": device["state"],
        "status": "published",
        "message": (
            "Command published to MQTT. The emulator will update "
            "the stored state after processing the command."
        ),
    }
