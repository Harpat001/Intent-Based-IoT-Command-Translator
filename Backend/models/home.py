
from typing import Literal

from pydantic import BaseModel, Field, model_validator


class Room(BaseModel):
    room_id: str = Field(min_length=1)
    name: str = Field(min_length=1)


class Device(BaseModel):
    device_id: str = Field(min_length=1)
    name: str = Field(min_length=1)
    type: Literal["light", "fan"]
    room_id: str = Field(min_length=1)


class HomeConfig(BaseModel):
    rooms: list[Room] = Field(default_factory=list)
    devices: list[Device] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_home(self):
        room_ids = [room.room_id for room in self.rooms]
        device_ids = [device.device_id for device in self.devices]

        if len(room_ids) != len(set(room_ids)):
            raise ValueError("Room IDs must be unique")

        if len(device_ids) != len(set(device_ids)):
            raise ValueError("Device IDs must be unique")

        existing_room_ids = set(room_ids)

        for device in self.devices:
            if device.room_id not in existing_room_ids:
                raise ValueError(
                    f"Device '{device.device_id}' references "
                    f"unknown room '{device.room_id}'"
                )

        return self


class DeviceRuntimeState(BaseModel):
    power: Literal["ON", "OFF"] = "OFF"
    brightness: int | None = Field(default=None, ge=1, le=100)
    speed: int | None = Field(default=None, ge=1, le=5)

    @model_validator(mode="after")
    def validate_state(self):
        if self.brightness is not None and self.speed is not None:
            raise ValueError(
                "A device cannot have both brightness and speed"
            )

        return self


class RuntimeState(BaseModel):
    devices: dict[str, DeviceRuntimeState] = Field(
        default_factory=dict
    )
