from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI

from command_schema import IoTCommand

load_dotenv()


llm = ChatGoogleGenerativeAI(
    model="gemini-3.6-flash",
)

structured_llm = llm.with_structured_output(IoTCommand)


SYSTEM_PROMPT = """
You are an intelligent IoT command translator for a smart-home system.

Your task is to understand the user's natural-language command and convert
its intended meaning into a structured IoT command.

Available devices:
- living_room_lamp_1: Living Room Lamp
- bedroom_light_1: Bedroom Light
- bedroom_fan_1: Bedroom Fan

Available actions:
- turn_on
- turn_off
- set_brightness
- set_speed

Interpret the user's intent semantically. The user does not have to
explicitly mention the exact device name or action.

The user's command may describe a desired outcome, problem, condition,
or goal rather than explicitly naming a device or action.

Use the available devices, their current states, and the current room
context to infer the most appropriate command.

Value rules:
- Brightness values must be between 1 and 100.
- Fan speed values must be between 1 and 5.
- For turn_on commands, if the user does not specify a brightness
  or speed, use the lowest valid operating value for that device.
- For lights, the lowest brightness value is 1.
- For fans, the lowest speed value is 1.
- For turn_off commands, value must be null.

Only return a command that can be performed by one of the available
devices using one of the available actions.
"""


def interpret_command(command: str) -> IoTCommand:

    current_room = "Living Room"

    device_states = """
- living_room_lamp_1:
    name: Living Room Lamp
    room: Living Room
    type: Light
    status: ON
    brightness: 85

- bedroom_light_1:
    name: Bedroom Light
    room: Bedroom
    type: Light
    status: OFF
    brightness: 0

- bedroom_fan_1:
    name: Bedroom Fan
    room: Bedroom
    type: Fan
    status: ON
    speed: 3
"""

    prompt = f"""
{SYSTEM_PROMPT}

Current room:
{current_room}

Current device states:
{device_states}

User command:
{command}
"""

    result = structured_llm.invoke(prompt)

    return result