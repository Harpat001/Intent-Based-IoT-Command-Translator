from command_schema import IoTCommand
from services.mqtt_service import MQTTService


mqtt = MQTTService()
mqtt.connect()

command = IoTCommand(
    device_id="bedroom_fan_2",
    action="turn_on",
    value=1
)

mqtt.publish_command(command)

print("MQTT COMMAND PUBLISHED")

mqtt.disconnect()