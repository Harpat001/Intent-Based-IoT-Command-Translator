from typing import Literal

from pydantic import BaseModel, model_validator


class IoTCommand(BaseModel):
    device_id: Literal[
        "living_room_ceiling_light_1",
        "living_room_ceiling_light_2",
        "living_room_floor_lamp_1",
        "living_room_floor_lamp_2",
        "living_room_table_lamp_1",
        "living_room_table_lamp_2",
        "bedroom_ceiling_light_1",
        "bedroom_ceiling_light_2",
        "bedroom_bedside_lamp_1",
        "bedroom_bedside_lamp_2",
        "bedroom_floor_lamp_1",
        "bedroom_floor_lamp_2",
        "bedroom_fan_1",
        "bedroom_fan_2",
    ]

    action: Literal[
        "turn_on",
        "turn_off",
        "set_brightness",
        "set_speed",
    ]

    value: int | None = None

    @model_validator(mode="after")
    def validate_command(self):
        if self.action == "turn_off":
            if self.value is not None:
                raise ValueError(
                    "turn_off commands must have value=None"
                )

        light_devices = {
            "living_room_ceiling_light_1",
            "living_room_ceiling_light_2",
            "living_room_floor_lamp_1",
            "living_room_floor_lamp_2",
            "living_room_table_lamp_1",
            "living_room_table_lamp_2",
            "bedroom_ceiling_light_1",
            "bedroom_ceiling_light_2",
            "bedroom_bedside_lamp_1",
            "bedroom_bedside_lamp_2",
            "bedroom_floor_lamp_1",
            "bedroom_floor_lamp_2",
        }

        fan_devices = {
            "bedroom_fan_1",
            "bedroom_fan_2",
        }

        if self.device_id in light_devices:
            if self.action == "set_speed":
                raise ValueError(
                    "Lights cannot use set_speed"
                )

            if self.action in {"turn_on", "set_brightness"}:
                if self.value is None:
                    raise ValueError(
                        "Light brightness value is required"
                    )

                if not 1 <= self.value <= 100:
                    raise ValueError(
                        "Light brightness must be between 1 and 100"
                    )

        if self.device_id in fan_devices:
            if self.action == "set_brightness":
                raise ValueError(
                    "Fans cannot use set_brightness"
                )

            if self.action in {"turn_on", "set_speed"}:
                if self.value is None:
                    raise ValueError(
                        "Fan speed value is required"
                    )

                if not 1 <= self.value <= 5:
                    raise ValueError(
                        "Fan speed must be between 1 and 5"
                    )

        return self


class IntentResponse(BaseModel):
    status: Literal[
        "complete",
        "needs_clarification",
    ]

    command: IoTCommand | None = None

    clarification: str | None = None

    @model_validator(mode="after")
    def validate_response(self):
        if self.status == "complete":
            if self.command is None:
                raise ValueError(
                    "Complete response must contain a command"
                )

            if self.clarification is not None:
                raise ValueError(
                    "Complete response cannot contain clarification"
                )

        if self.status == "needs_clarification":
            if not self.clarification:
                raise ValueError(
                    "Clarification response must contain a question"
                )

            if self.command is not None:
                raise ValueError(
                    "Clarification response cannot contain a command"
                )

        return self