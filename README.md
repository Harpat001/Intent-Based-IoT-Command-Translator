# Intent-Based IoT Command Translator

## Minor Project

An Intent-Based IoT Command Translator that allows users to control smart home devices using natural language.

Instead of requiring users to remember specific commands or interact with multiple application buttons, the system accepts simple human language statements and translates the user's intent into structured commands that can be sent to IoT devices.

For example:

> "It's too dark for reading here."

The system should interpret the user's intent and generate a structured command such as:

```json
{
  "device_id": "living_room_lamp_1",
  "action": "set_brightness",
  "value": 85
}
