
import json

from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI

from command_schema import IntentResponse
from services.home_service import list_devices
from device_registry import get_device_type


load_dotenv()

llm = ChatGoogleGenerativeAI(
    model="gemini-3.6-flash",
)

structured_llm = llm.with_structured_output(IntentResponse)


SYSTEM_PROMPT = """
You are an intelligent IoT command translator for a smart-home system.

Convert the user's natural-language request into an IntentResponse.

The response must have one of two statuses:

1. complete
   Use this only when the request identifies exactly one available device
   and one action supported by that device.

2. needs_clarification
   Use this when information is missing, the request is ambiguous, or
   multiple devices could reasonably match.

Rules:
- Never invent a device, room, device ID, or action.
- Use only the device IDs and actions listed in the current home inventory.
- If multiple devices match, ask which one the user means.
- If the room cannot be determined reliably, ask which room they mean.
- Ask exactly one clear clarification question.
- Do not ask unnecessary questions when the user has identified a unique
  device and a valid action.
- Interpret intent semantically. The user does not need to use exact
  device names or action names.
- Consider the current device state when interpreting requests.
- A sensor's measured readings are read-only. Do not treat a sensor reading
  as a value the user can set.
- Do not claim that a command has been executed. You are only interpreting it.

For a complete response:
- Set status to "complete".
- Provide command.device_id, command.action, and command.value.
- Use value=null for actions that do not require a value.

For a clarification response:
- Set status to "needs_clarification".
- Provide one question in clarification.
- Do not provide a command.

Value rules:
- set_brightness: integer from 1 to 100.
- set_speed for a fan: integer from 1 to 5.
- set_temperature for an air conditioner: number from 16 to 30.
- set_temperature for a refrigerator: number from -5 to 10.
- set_position: integer from 0 to 100.
- set_volume: integer from 0 to 100.
- set_mode: one of cool, heat, dry, fan, auto.
- set_fan_speed: one of low, medium, high, auto.
- turn_off, lock, unlock, open, close, start_stream, stop_stream,
  mute, unmute, start, pause, and stop use value=null unless the inventory
  explicitly indicates otherwise.
- For turn_on on a light, use brightness 1 if the user does not specify
  a brightness.
- For turn_on on a fan, use speed 1 if the user does not specify a speed.
- Do not invent a value when the required information is genuinely
  ambiguous.

Only return a complete command when it is compatible with the selected
device's type and supported actions.
"""


def _get_action_names(device_definition: dict) -> list[str]:
    """Return supported action names from a registry definition."""
    actions = device_definition.get("actions", [])

    if isinstance(actions, dict):
        return list(actions.keys())

    return list(actions)


def _validate_interpreted_command(result: IntentResponse) -> IntentResponse:
    """Validate the AI's command against the current database and registry."""
    if result.status != "complete":
        return result

    command = result.command

    device = next(
        (
            item
            for item in list_devices()
            if item["device_id"] == command.device_id
        ),
        None,
    )

    if device is None:
        raise ValueError(
            f"AI selected a device that is not in the home: "
            f"{command.device_id}"
        )

    definition = get_device_type(device["type"])

    if definition is None:
        raise ValueError(
            f"Unsupported device type: {device['type']}"
        )

    supported_actions = _get_action_names(definition)

    if command.action not in supported_actions:
        raise ValueError(
            f"Action '{command.action}' is not supported by "
            f"device '{device['name']}'"
        )

    # Validate common numeric action values.
    value = command.value
    action = command.action
    device_type = device["type"]

    if action == "turn_off" and value is not None:
        raise ValueError("turn_off must have value=null")

    if action == "set_brightness":
        if (
            isinstance(value, bool)
            or not isinstance(value, int)
            or not 1 <= value <= 100
        ):
            raise ValueError(
                "Brightness must be an integer from 1 to 100"
            )

    elif action == "set_speed" and device_type == "fan":
        if (
            isinstance(value, bool)
            or not isinstance(value, int)
            or not 1 <= value <= 5
        ):
            raise ValueError(
                "Fan speed must be an integer from 1 to 5"
            )

    elif action == "set_temperature":
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            raise ValueError("Temperature must be numeric")

        if device_type == "air_conditioner" and not 16 <= value <= 30:
            raise ValueError(
                "Air-conditioner temperature must be from 16 to 30"
            )

        if device_type == "refrigerator" and not -5 <= value <= 10:
            raise ValueError(
                "Refrigerator temperature must be from -5 to 10"
            )

    elif action == "set_position":
        if (
            isinstance(value, bool)
            or not isinstance(value, int)
            or not 0 <= value <= 100
        ):
            raise ValueError(
                "Position must be an integer from 0 to 100"
            )

    elif action == "set_volume":
        if (
            isinstance(value, bool)
            or not isinstance(value, int)
            or not 0 <= value <= 100
        ):
            raise ValueError(
                "Volume must be an integer from 0 to 100"
            )

    elif action == "set_mode":
        if value not in {"cool", "heat", "dry", "fan", "auto"}:
            raise ValueError("Invalid air-conditioner mode")

    elif action == "set_fan_speed":
        if value not in {"low", "medium", "high", "auto"}:
            raise ValueError("Invalid air-conditioner fan speed")

    return result


def interpret_command(command: str) -> IntentResponse:
    # Fetch current inventory and state from SQLite on every request.
    devices = list_devices()

    inventory = []

    for device in devices:
        definition = get_device_type(device["type"])

        if definition is None:
            continue

        inventory.append({
            "device_id": device["device_id"],
            "name": device["name"],
            "room": device["room_name"],
            "type": device["type"],
            "supported_actions": _get_action_names(definition),
            "state": device["state"],
        })

    prompt = f"""
{SYSTEM_PROMPT}

Current home inventory:
{json.dumps(inventory, indent=2, ensure_ascii=False)}

User command:
{command}
"""

    result = structured_llm.invoke(prompt)

    return _validate_interpreted_command(result)
