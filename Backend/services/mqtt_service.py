import json
import os

import paho.mqtt.client as mqtt
from dotenv import load_dotenv

from command_schema import IoTCommand


load_dotenv()


class MQTTService:

    def __init__(self):
        self.host = os.getenv("MQTT_HOST", "localhost")
        self.port = int(os.getenv("MQTT_PORT", "1883"))

        self.command_topic = "iot/commands"

        self.client = mqtt.Client(
            mqtt.CallbackAPIVersion.VERSION2
        )

    def connect(self):
        self.client.connect(
            self.host,
            self.port,
            keepalive=60
        )

        self.client.loop_start()

    def publish_command(self, command: IoTCommand):
        payload = json.dumps(command.model_dump())

        result = self.client.publish(
            self.command_topic,
            payload,
            qos=1
        )

        result.wait_for_publish()

        if result.rc != mqtt.MQTT_ERR_SUCCESS:
            raise RuntimeError(
                f"MQTT publish failed with code {result.rc}"
            )

    def disconnect(self):
        self.client.loop_stop()
        self.client.disconnect()