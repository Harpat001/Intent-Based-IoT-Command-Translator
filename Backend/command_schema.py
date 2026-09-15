from typing import Literal

from pydantic import BaseModel, model_validator


class IoTCommand(BaseModel):
    device_id: Literal[
        "living_room_lamp_1",
        "bedroom_light_1",
        "bedroom_fan_1",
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
        # Turn off does not require a value.
        if self.action == "turn_off":
            if self.value is not None:
                raise ValueError(
                    "turn_off commands must have value=None"
                )

        # Lights
        if self.device_id in {
            "living_room_lamp_1",
            "bedroom_light_1",
        }:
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

        # Fan
        if self.device_id == "bedroom_fan_1":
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