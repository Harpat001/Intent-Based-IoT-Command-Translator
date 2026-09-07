import { useState } from "react";
import "./App.css";

const initialDevices = [
  {
    id: "living_room_lamp_1",
    name: "Living Room Lamp",
    type: "Light",
    status: "ON",
    brightness: 10
  },
  {
    id: "bedroom_light_1",
    name: "Bedroom Light",
    type: "Light",
    status: "OFF",
    brightness: 0
  },
  {
    id: "bedroom_fan_1",
    name: "Bedroom Fan",
    type: "Fan",
    status: "OFF",
    speed: 0
  },
  {
    id: "temperature_sensor_1",
    name: "Temperature Sensor",
    type: "Sensor",
    temperature: 26
  }
];

function App() {
  const [command, setCommand] = useState("");
  const [devices, setDevices] = useState(initialDevices);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [processing, setProcessing] = useState(false);

  const updateDevice = (id, changes) => {
    setDevices(devices =>
      devices.map(device =>
        device.id === id ? { ...device, ...changes } : device
      )
    );
  };

  const handleCommand = (e) => {
    e.preventDefault();

    if (!command.trim()) return;

    setProcessing(true);

    setTimeout(() => {
      const text = command.toLowerCase();

      let output;

      if (
        text.includes("dark") ||
        text.includes("reading") ||
        text.includes("bright")
      ) {
        updateDevice("living_room_lamp_1", {
          status: "ON",
          brightness: 85
        });

        output = {
          device: "Living Room Lamp",
          action: "Set Brightness",
          value: "85%",
          json: {
            device_id: "living_room_lamp_1",
            action: "set_brightness",
            value: 85
          },
          summary: "Living Room Lamp brightness set to 85%"
        };
      } else if (
        text.includes("bedroom") &&
        text.includes("light") &&
        text.includes("off")
      ) {
        updateDevice("bedroom_light_1", {
          status: "OFF",
          brightness: 0
        });

        output = {
          device: "Bedroom Light",
          action: "Turn Off",
          value: "OFF",
          json: {
            device_id: "bedroom_light_1",
            action: "turn_off",
            value: null
          },
          summary: "Bedroom Light turned OFF"
        };
      } else if (
        text.includes("fan") &&
        text.includes("off")
      ) {
        updateDevice("bedroom_fan_1", {
          status: "OFF",
          speed: 0
        });

        output = {
          device: "Bedroom Fan",
          action: "Turn Off",
          value: "OFF",
          json: {
            device_id: "bedroom_fan_1",
            action: "turn_off",
            value: 0
          },
          summary: "Bedroom Fan turned OFF"
        };
      } else if (text.includes("fan")) {
        updateDevice("bedroom_fan_1", {
          status: "ON",
          speed: 3
        });

        output = {
          device: "Bedroom Fan",
          action: "Turn On",
          value: "Speed 3",
          json: {
            device_id: "bedroom_fan_1",
            action: "set_speed",
            value: 3
          },
          summary: "Bedroom Fan turned ON at speed 3"
        };
      } else {
        updateDevice("living_room_lamp_1", {
          status: "ON",
          brightness: 60
        });

        output = {
          device: "Living Room Lamp",
          action: "Demo Interpretation",
          value: "60%",
          json: {
            device_id: "living_room_lamp_1",
            action: "set_brightness",
            value: 60
          },
          summary: "Demo command mapped to Living Room Lamp"
        };
      }

      setResult(output);

      setHistory([
        {
          command,
          summary: output.summary,
          time: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
          })
        },
        ...history
      ]);

      setCommand("");
      setProcessing(false);
    }, 600);
  };

  return (
    <main>
      {/* HEADER */}

      <header>
        <p className="eyebrow">SMART HOME CONTROL</p>
        <h1>Intent-Based IoT Command Translator</h1>
        <p>Control your smart home using natural language.</p>
      </header>

      <div className="container">

        {/* COMMAND INPUT */}

        <section className="panel">
          <h2>Natural Language Command</h2>

          <form onSubmit={handleCommand}>
            <textarea
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              placeholder="Describe what you want to happen..."
            />

            <button disabled={processing}>
              {processing ? "Processing..." : "Send Command"}
            </button>
          </form>

          <div className="examples">
            <p>Examples:</p>

            {[
              "It's too dark for reading here",
              "Turn off the bedroom light",
              "Turn on the fan"
            ].map(example => (
              <button
                key={example}
                onClick={() => setCommand(example)}
              >
                {example}
              </button>
            ))}
          </div>
        </section>


        {/* INTERPRETED INTENT */}

        <section className="panel">
          <h2>Interpreted Intent</h2>

          {processing && (
            <p className="center">Understanding the command...</p>
          )}

          {!processing && !result && (
            <p className="center">
              No command processed yet.
            </p>
          )}

          {result && !processing && (
            <>
              <div className="intent">
                <div>
                  <span>Device</span>
                  <strong>{result.device}</strong>
                </div>

                <div>
                  <span>Action</span>
                  <strong>{result.action}</strong>
                </div>

                <div>
                  <span>Value</span>
                  <strong>{result.value}</strong>
                </div>

                <div>
                  <span>Status</span>
                  <strong>Command Processed</strong>
                </div>
              </div>

              <pre>
                {JSON.stringify(result.json, null, 2)}
              </pre>
            </>
          )}
        </section>


        {/* DEVICES */}

        <section className="panel">
          <h2>Smart Home Devices</h2>

          <div className="devices">
            {devices.map(device => (
              <div className="device" key={device.id}>

                <p className="type">{device.type}</p>

                <h3>{device.name}</h3>

                {device.type !== "Sensor" && (
                  <p>
                    Status:
                    <strong> {device.status}</strong>
                  </p>
                )}

                {device.type === "Light" && (
                  <>
                    <p>Brightness: {device.brightness}%</p>

                    <div className="bar">
                      <div
                        style={{
                          width: `${device.brightness}%`
                        }}
                      />
                    </div>
                  </>
                )}

                {device.type === "Fan" && (
                  <>
                    <p>Speed: {device.speed}</p>

                    <div className="bar">
                      <div
                        style={{
                          width: `${device.speed * 20}%`
                        }}
                      />
                    </div>
                  </>
                )}

                {device.type === "Sensor" && (
                  <p>
                    Temperature:
                    <strong> {device.temperature}°C</strong>
                  </p>
                )}

              </div>
            ))}
          </div>
        </section>


        {/* HISTORY */}

        <section className="panel">
          <h2>Command History</h2>

          {history.length === 0 ? (
            <p className="center">
              No commands in this session yet.
            </p>
          ) : (
            history.map((item, index) => (
              <div className="history" key={index}>
                <span>{item.time}</span>

                <div>
                  <strong>"{item.command}"</strong>
                  <p>{item.summary}</p>
                </div>
              </div>
            ))
          )}
        </section>

      </div>
    </main>
  );
}

export default App;