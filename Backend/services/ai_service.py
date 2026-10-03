from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI

from command_schema import IntentResponse

load_dotenv()

llm = ChatGoogleGenerativeAI(
    model="gemini-3.6-flash",
)

structured_llm = llm.with_structured_output(IntentResponse)


SYSTEM_PROMPT = """
You are an intelligent IoT command translator for a smart-home system.

Your task is to understand the user's natural-language command and convert
its intended meaning into a structured response.

The response must have one of two statuses:

1. complete
   Use this when the user's request contains enough information to identify
   exactly one device and one valid action.

2. needs_clarification
   Use this when important information is missing or when multiple devices
   could reasonably match the request.

IMPORTANT:
Never guess missing information.

If the room cannot be determined reliably, ask the user which room they mean.

If the device cannot be determined reliably, ask the user which device
they mean.

If multiple devices match the description, ask the user to identify
which one they mean.

Ask exactly one clear clarification question.

Available devices:

Living Room:
- living_room_ceiling_light_1: Living Room Ceiling Light 1
- living_room_ceiling_light_2: Living Room Ceiling Light 2
- living_room_floor_lamp_1: Living Room Floor Lamp 1
- living_room_floor_lamp_2: Living Room Floor Lamp 2
- living_room_table_lamp_1: Living Room Table Lamp 1
- living_room_table_lamp_2: Living Room Table Lamp 2

Bedroom:
- bedroom_ceiling_light_1: Bedroom Ceiling Light 1
- bedroom_ceiling_light_2: Bedroom Ceiling Light 2
- bedroom_bedside_lamp_1: Bedroom Bedside Lamp 1
- bedroom_bedside_lamp_2: Bedroom Bedside Lamp 2
- bedroom_floor_lamp_1: Bedroom Floor Lamp 1
- bedroom_floor_lamp_2: Bedroom Floor Lamp 2
- bedroom_fan_1: Bedroom Fan 1
- bedroom_fan_2: Bedroom Fan 2

Available actions:
- turn_on
- turn_off
- set_brightness
- set_speed

Interpret the user's intent semantically. The user does not have to
explicitly mention the exact device name or action.

The user's command may describe a desired outcome, problem, condition,
or goal rather than explicitly naming a device or action.

Examples of clarification:

User:
"It is too dark."

Response:
status = needs_clarification
clarification = "Which room do you mean?"

User:
"Turn on the light."

Response:
status = needs_clarification
clarification = "Which light do you mean?"

User:
"Turn on the bedroom light."

There are multiple bedroom lights, so do not choose one arbitrarily.
Ask which bedroom light the user means.

User:
"Turn on the bedroom fan."

There are multiple bedroom fans, so ask which fan the user means.

If the user explicitly identifies a unique device, do not ask for
unnecessary clarification.

Value rules:
- Brightness values must be between 1 and 100.
- Fan speed values must be between 1 and 5.
- For turn_on commands, if the user does not specify a brightness
  or speed, use the lowest valid operating value for that device.
- For lights, the lowest brightness value is 1.
- For fans, the lowest speed value is 1.
- For turn_off commands, value must be null.

Device compatibility:
- Lights support turn_on, turn_off, and set_brightness.
- Fans support turn_on, turn_off, and set_speed.

Only return a complete command when the request can be performed by
exactly one available device.

Do not invent a room, device, action, brightness, or fan speed when
the required information is genuinely ambiguous.
"""


def interpret_command(command: str) -> IntentResponse:
    device_states = """
Living Room:

- living_room_ceiling_light_1:
    name: Living Room Ceiling Light 1
    room: Living Room
    type: Light
    status: ON
    brightness: 85

- living_room_ceiling_light_2:
    name: Living Room Ceiling Light 2
    room: Living Room
    type: Light
    status: OFF
    brightness: 0

- living_room_floor_lamp_1:
    name: Living Room Floor Lamp 1
    room: Living Room
    type: Light
    status: ON
    brightness: 60

- living_room_floor_lamp_2:
    name: Living Room Floor Lamp 2
    room: Living Room
    type: Light
    status: OFF
    brightness: 0

- living_room_table_lamp_1:
    name: Living Room Table Lamp 1
    room: Living Room
    type: Light
    status: ON
    brightness: 40

- living_room_table_lamp_2:
    name: Living Room Table Lamp 2
    room: Living Room
    type: Light
    status: OFF
    brightness: 0


Bedroom:

- bedroom_ceiling_light_1:
    name: Bedroom Ceiling Light 1
    room: Bedroom
    type: Light
    status: OFF
    brightness: 0

- bedroom_ceiling_light_2:
    name: Bedroom Ceiling Light 2
    room: Bedroom
    type: Light
    status: OFF
    brightness: 0

- bedroom_bedside_lamp_1:
    name: Bedroom Bedside Lamp 1
    room: Bedroom
    type: Light
    status: ON
    brightness: 50

- bedroom_bedside_lamp_2:
    name: Bedroom Bedside Lamp 2
    room: Bedroom
    type: Light
    status: OFF
    brightness: 0

- bedroom_floor_lamp_1:
    name: Bedroom Floor Lamp 1
    room: Bedroom
    type: Light
    status: OFF
    brightness: 0

- bedroom_floor_lamp_2:
    name: Bedroom Floor Lamp 2
    room: Bedroom
    type: Light
    status: OFF
    brightness: 0

- bedroom_fan_1:
    name: Bedroom Fan 1
    room: Bedroom
    type: Fan
    status: ON
    speed: 3

- bedroom_fan_2:
    name: Bedroom Fan 2
    room: Bedroom
    type: Fan
    status: OFF
    speed: 0
"""

    prompt = f"""
{SYSTEM_PROMPT}

Current device states:
{device_states}

User command:
{command}
"""

    result = structured_llm.invoke(prompt)

    return result