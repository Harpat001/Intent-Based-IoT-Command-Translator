
from typing import Any, Literal

from pydantic import BaseModel, model_validator


class IoTCommand(BaseModel):
    device_id: str
    action: str
    value: Any = None

    @model_validator(mode="after")
    def validate_command(self):
        if not self.device_id.strip():
            raise ValueError("device_id cannot be empty")

        if not self.action.strip():
            raise ValueError("action cannot be empty")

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

        elif self.status == "needs_clarification":
            if not self.clarification or not self.clarification.strip():
                raise ValueError(
                    "Clarification response must contain a question"
                )

            if self.command is not None:
                raise ValueError(
                    "Clarification response cannot contain a command"
                )

        return self
