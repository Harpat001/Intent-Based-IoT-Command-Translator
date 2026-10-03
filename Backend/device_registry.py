
DEVICE_REGISTRY = {
    "light": {
        "display_name": "Smart Light",
        "category": "lighting",
        "actions": {
            "turn_on": {},
            "turn_off": {},
            "set_brightness": {
                "parameter": "brightness",
                "type": "integer",
                "minimum": 1,
                "maximum": 100,
            },
        },
        "default_state": {
            "power": "OFF",
            "brightness": None,
        },
        "controllable_fields": ["power", "brightness"],
        "read_only_fields": [],
    },

    "fan": {
        "display_name": "Smart Fan",
        "category": "climate",
        "actions": {
            "turn_on": {},
            "turn_off": {},
            "set_speed": {
                "parameter": "speed",
                "type": "integer",
                "minimum": 1,
                "maximum": 5,
            },
        },
        "default_state": {
            "power": "OFF",
            "speed": None,
        },
        "controllable_fields": ["power", "speed"],
        "read_only_fields": [],
    },

    "air_conditioner": {
        "display_name": "Air Conditioner",
        "category": "climate",
        "actions": {
            "turn_on": {},
            "turn_off": {},
            "set_temperature": {
                "parameter": "target_temperature",
                "type": "number",
                "minimum": 16,
                "maximum": 30,
            },
            "set_mode": {
                "parameter": "mode",
                "type": "string",
                "allowed_values": [
                    "cool", "heat", "dry", "fan", "auto"
                ],
            },
            "set_fan_speed": {
                "parameter": "fan_speed",
                "type": "string",
                "allowed_values": [
                    "low", "medium", "high", "auto"
                ],
            },
        },
        "default_state": {
            "power": "OFF",
            "target_temperature": 24,
            "mode": "cool",
            "fan_speed": "auto",
        },
        "controllable_fields": [
            "power",
            "target_temperature",
            "mode",
            "fan_speed",
        ],
        "read_only_fields": [],
    },

    "temperature_sensor": {
        "display_name": "Temperature Sensor",
        "category": "sensors",
        "actions": {
            "read_temperature": {},
        },
        "default_state": {
            "temperature": 25.0,
            "unit": "C",
            "last_updated": None,
        },
        "controllable_fields": [],
        "read_only_fields": [
            "temperature", "unit", "last_updated"
        ],
    },

    "humidity_sensor": {
        "display_name": "Humidity Sensor",
        "category": "sensors",
        "actions": {
            "read_humidity": {},
        },
        "default_state": {
            "humidity": 50.0,
            "unit": "%",
            "last_updated": None,
        },
        "controllable_fields": [],
        "read_only_fields": [
            "humidity", "unit", "last_updated"
        ],
    },

    "motion_sensor": {
        "display_name": "Motion Sensor",
        "category": "sensors",
        "actions": {
            "read_motion": {},
        },
        "default_state": {
            "motion_detected": False,
            "last_updated": None,
        },
        "controllable_fields": [],
        "read_only_fields": [
            "motion_detected", "last_updated"
        ],
    },

    "camera": {
        "display_name": "Security Camera (CCTV)",
        "category": "security",
        "actions": {
            "start_stream": {},
            "stop_stream": {},
        },
        "default_state": {
            "power": "ON",
            "streaming": False,
        },
        "controllable_fields": ["streaming"],
        "read_only_fields": ["power"],
    },

    "door_lock": {
        "display_name": "Smart Door Lock",
        "category": "security",
        "actions": {
            "lock": {},
            "unlock": {},
        },
        "default_state": {
            "lock_state": "LOCKED",
        },
        "controllable_fields": ["lock_state"],
        "read_only_fields": [],
    },

    "smart_curtains": {
        "display_name": "Smart Curtains",
        "category": "window_automation",
        "actions": {
            "open": {},
            "close": {},
            "set_position": {
                "parameter": "position",
                "type": "integer",
                "minimum": 0,
                "maximum": 100,
            },
        },
        "default_state": {
            "position": 0,
        },
        "controllable_fields": ["position"],
        "read_only_fields": [],
    },

    "smart_tv": {
        "display_name": "Smart TV",
        "category": "entertainment",
        "actions": {
            "turn_on": {},
            "turn_off": {},
            "set_volume": {
                "parameter": "volume",
                "type": "integer",
                "minimum": 0,
                "maximum": 100,
            },
            "mute": {},
            "unmute": {},
        },
        "default_state": {
            "power": "OFF",
            "volume": 20,
            "muted": False,
        },
        "controllable_fields": ["power", "volume", "muted"],
        "read_only_fields": [],
    },

    "speaker": {
        "display_name": "Smart Speaker",
        "category": "entertainment",
        "actions": {
            "turn_on": {},
            "turn_off": {},
            "set_volume": {
                "parameter": "volume",
                "type": "integer",
                "minimum": 0,
                "maximum": 100,
            },
            "mute": {},
            "unmute": {},
        },
        "default_state": {
            "power": "OFF",
            "volume": 20,
            "muted": False,
        },
        "controllable_fields": ["power", "volume", "muted"],
        "read_only_fields": [],
    },

    "washing_machine": {
        "display_name": "Smart Washing Machine",
        "category": "appliances",
        "actions": {
            "start": {},
            "pause": {},
            "stop": {},
        },
        "default_state": {
            "power": "OFF",
            "cycle_status": "idle",
        },
        "controllable_fields": ["power", "cycle_status"],
        "read_only_fields": [],
    },

    "refrigerator": {
        "display_name": "Smart Refrigerator",
        "category": "appliances",
        "actions": {
            "set_temperature": {
                "parameter": "target_temperature",
                "type": "number",
                "minimum": -5,
                "maximum": 10,
            },
        },
        "default_state": {
            "power": "ON",
            "target_temperature": 4.0,
        },
        "controllable_fields": ["target_temperature"],
        "read_only_fields": [],
    },
}


def get_device_type(device_type: str) -> dict | None:
    """Return a device type definition, or None if unsupported."""
    return DEVICE_REGISTRY.get(device_type)


def get_supported_device_types() -> list[dict]:
    """Return device types for the frontend's add-device menu."""
    return [
        {
            "type": type_id,
            "display_name": definition["display_name"],
            "category": definition["category"],
        }
        for type_id, definition in DEVICE_REGISTRY.items()
    ]


def get_default_state(device_type: str) -> dict:
    """Return a copy of the default state for a supported type."""
    definition = get_device_type(device_type)

    if definition is None:
        raise ValueError(f"Unsupported device type: {device_type}")

    return definition["default_state"].copy()
