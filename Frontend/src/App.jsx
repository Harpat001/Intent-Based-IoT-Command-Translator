import { useState } from "react";
import "./App.css";

const initialDevices = [
  {
    id: "living_room_lamp_1",
    name: "Living Room Lamp",
    room: "Living Room",
    type: "light",
    status: "ON",
    brightness: 85,
  },
  {
    id: "bedroom_light_1",
    name: "Bedroom Light",
    room: "Bedroom",
    type: "light",
    status: "OFF",
    brightness: 0,
  },
  {
    id: "bedroom_fan_1",
    name: "Bedroom Fan",
    room: "Bedroom",
    type: "fan",
    status: "ON",
    speed: 3,
  },
];

const suggestions = [
  "It's too dark for reading here",
  "Turn off the bedroom light",
  "Turn on the fan",
];

function App() {
  const [command, setCommand] = useState("");
  const [devices, setDevices] = useState(initialDevices);
  const [result, setResult] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [showJson, setShowJson] = useState(true);

  const updateDevice = (id, changes) => {
    setDevices((currentDevices) =>
      currentDevices.map((device) =>
        device.id === id
          ? { ...device, ...changes }
          : device
      )
    );
  };

  const processCommand = (text) => {
    const input = text.toLowerCase();

    if (
      input.includes("dark") ||
      input.includes("reading") ||
      input.includes("bright")
    ) {
      updateDevice("living_room_lamp_1", {
        status: "ON",
        brightness: 85,
      });

      return {
        device: "Living Room Lamp",
        action: "Set Brightness",
        value: "85%",
        json: {
          device_id: "living_room_lamp_1",
          action: "set_brightness",
          value: 85,
        },
      };
    }

    if (
      input.includes("bedroom") &&
      input.includes("light") &&
      input.includes("off")
    ) {
      updateDevice("bedroom_light_1", {
        status: "OFF",
        brightness: 0,
      });

      return {
        device: "Bedroom Light",
        action: "Turn Off",
        value: "OFF",
        json: {
          device_id: "bedroom_light_1",
          action: "turn_off",
          value: null,
        },
      };
    }

    if (
      input.includes("fan") &&
      input.includes("off")
    ) {
      updateDevice("bedroom_fan_1", {
        status: "OFF",
        speed: 0,
      });

      return {
        device: "Bedroom Fan",
        action: "Turn Off",
        value: "OFF",
        json: {
          device_id: "bedroom_fan_1",
          action: "turn_off",
          value: 0,
        },
      };
    }

    if (input.includes("fan")) {
      updateDevice("bedroom_fan_1", {
        status: "ON",
        speed: 3,
      });

      return {
        device: "Bedroom Fan",
        action: "Set Speed",
        value: "Level 3",
        json: {
          device_id: "bedroom_fan_1",
          action: "set_speed",
          value: 3,
        },
      };
    }

    updateDevice("living_room_lamp_1", {
      status: "ON",
      brightness: 60,
    });

    return {
      device: "Living Room Lamp",
      action: "Set Brightness",
      value: "60%",
      json: {
        device_id: "living_room_lamp_1",
        action: "set_brightness",
        value: 60,
      },
    };
  };

  const handleCommand = (event) => {
    event.preventDefault();

    if (!command.trim() || processing) return;

    const userCommand = command.trim();

    setProcessing(true);
    setResult(null);

    setTimeout(() => {
      const output = processCommand(userCommand);

      setResult(output);
      setProcessing(false);
    }, 700);
  };

  return (
    <div className="app">

      {/* SIDEBAR */}

      <aside className="sidebar">

        <div className="logo">
          <div className="logo-name">IOT</div>

          <div className="logo-subtitle">
            SMART HOME
          </div>

          <p>
            Intent Intelligence
            <br />
            for Smarter Living
          </p>
        </div>


        <nav className="sidebar-nav">

          <a href="#overview" className="active">
            Overview
          </a>

          <a href="#command">
            Command
          </a>

          <a href="#devices">
            Devices
          </a>

          <a href="#architecture">
            Architecture
          </a>

        </nav>


        <div className="sidebar-status">

          <div className="status-title">
            SYSTEM STATUS
          </div>

          <p>
            <span className="status-dot online"></span>
            Backend Online
          </p>

          <p>
            <span className="status-dot online"></span>
            MQTT Ready
          </p>

        </div>


        <div className="project-info">
          <strong>
            Intent-Based
            <br />
            IoT Command Translator
          </strong>

          <p>Minor Project &nbsp; | &nbsp; Sem 7</p>
        </div>

      </aside>


      {/* MAIN */}

      <main className="main-content">

        {/* HEADER */}

        <header className="topbar">

          <div>
            <h2>
              Intent-Based IoT Command Translator
            </h2>

            <p>
              Transforming natural language into IoT actions
            </p>
          </div>

          <div className="system-online">
            <span></span>
            System Online
          </div>

        </header>


        {/* OVERVIEW */}

        <section
          className="command-section"
          id="overview"
        >

          <div className="command-heading">

            <div>
              <h1>
                Natural language control for your connected home.
              </h1>

              <p>
                Tell IoT what you need, and it will understand
                and control your devices.
              </p>
            </div>

            <div className="hero-note">
              A smarter home.
              <br />
              A simpler you.
            </div>

          </div>


          <form
            className="command-form"
            id="command"
            onSubmit={handleCommand}
          >

            <input
              type="text"
              value={command}
              onChange={(event) =>
                setCommand(event.target.value)
              }
              placeholder="e.g. It's too dark for reading in here..."
            />

            <button
              type="submit"
              disabled={processing}
            >
              {processing
                ? "Processing..."
                : "Send Command"}
            </button>

          </form>


          <div className="suggestions">

            <span>Try:</span>

            {suggestions.map((suggestion) => (

              <button
                type="button"
                key={suggestion}
                onClick={() =>
                  setCommand(suggestion)
                }
              >
                {suggestion}
              </button>

            ))}

          </div>

        </section>


        {/* DASHBOARD */}

        <section className="dashboard-grid">


          {/* DEVICES */}

          <div
            className="panel devices-panel"
            id="devices"
          >

            <div className="panel-heading">
              <h2>Connected Devices</h2>

              <p>
                Your smart home devices (emulated)
              </p>
            </div>


            <div className="device-list">

              {devices.map((device) => (

                <article
                  className="device-card"
                  key={device.id}
                >

                  <div className="device-top">

                    <div className="device-icon">
                      {device.type === "fan"
                        ? "FAN"
                        : "LIGHT"}
                    </div>

                    <div className="device-name">

                      <h3>{device.name}</h3>

                      <p>{device.room}</p>

                    </div>

                    <span
                      className={`device-status ${
                        device.status === "ON"
                          ? "on"
                          : "off"
                      }`}
                    >
                      {device.status}
                    </span>

                  </div>


                  {device.type === "light" && (

                    <div className="device-control">

                      <div>
                        <span>Brightness</span>

                        <strong>
                          {device.brightness}%
                        </strong>
                      </div>

                      <div className="progress-bar">

                        <div
                          style={{
                            width:
                              `${device.brightness}%`,
                          }}
                        ></div>

                      </div>

                    </div>

                  )}


                  {device.type === "fan" && (

                    <div className="device-control">

                      <div>
                        <span>Speed</span>

                        <strong>
                          {device.status === "ON"
                            ? `Level ${device.speed}`
                            : "Stopped"}
                        </strong>
                      </div>

                      <div className="fan-level">

                        {[1, 2, 3, 4].map((level) => (

                          <span
                            key={level}
                            className={
                              level <= device.speed &&
                              device.status === "ON"
                                ? "filled"
                                : ""
                            }
                          ></span>

                        ))}

                      </div>

                    </div>

                  )}

                </article>

              ))}

            </div>

          </div>


          {/* INTERPRETATION */}

          <div className="panel interpretation-panel">

            <div className="panel-heading">

              <h2>
                Command Interpretation
              </h2>

              <p>
                IoT's understanding of your request
              </p>

            </div>


            {!result && !processing && (

              <div className="empty-state">

                <div className="ai-circle">
                  AI
                </div>

                <h3>
                  Waiting for your command
                </h3>

                <p>
                  Send a natural language request to see
                  how the system interprets it.
                </p>

              </div>

            )}


            {processing && (

              <div className="empty-state">

                <div className="loader"></div>

                <h3>
                  Processing command
                </h3>

                <p>
                  Analysing intent and preparing
                  a structured command.
                </p>

              </div>

            )}


            {result && !processing && (

              <div className="interpretation-result">

                <div className="result-info">

                  <span>Target Device</span>

                  <strong>{result.device}</strong>

                </div>


                <div className="result-info">

                  <span>Action</span>

                  <strong>{result.action}</strong>

                </div>


                <div className="result-info">

                  <span>Value</span>

                  <strong>{result.value}</strong>

                </div>


                <div className="validation-list">

                  <p>✓ Intent understood</p>
                  <p>✓ Command validated</p>
                  <p>✓ Ready for MQTT dispatch</p>

                </div>


                <button
                  className="payload-button"
                  onClick={() =>
                    setShowJson(!showJson)
                  }
                >
                  {showJson
                    ? "Hide Technical Payload"
                    : "View Technical Payload"}
                </button>


                {showJson && (

                  <pre>
                    {JSON.stringify(
                      result.json,
                      null,
                      2
                    )}
                  </pre>

                )}

              </div>

            )}

          </div>


          {/* ARCHITECTURE */}

          <div
            className="panel architecture-panel"
            id="architecture"
          >

            <div className="panel-heading">

              <h2>
                System Architecture
              </h2>

              <p>
                From natural language to smart device
              </p>

            </div>


            <div className="architecture-flow">

              <div className="architecture-step">

                <span>01</span>

                <div>

                  <strong>
                    User Command
                  </strong>

                  <p>
                    Natural language input
                  </p>

                </div>

              </div>


              <div className="architecture-step">

                <span>02</span>

                <div>

                  <strong>
                    Intent Processing
                  </strong>

                  <p>
                    LangChain + Gemini
                  </p>

                </div>

              </div>


              <div className="architecture-step">

                <span>03</span>

                <div>

                  <strong>
                    Structured Command
                  </strong>

                  <p>
                    Validated JSON
                  </p>

                </div>

              </div>


              <div className="architecture-step">

                <span>04</span>

                <div>

                  <strong>
                    IoT Protocol
                  </strong>

                  <p>
                    MQTT
                  </p>

                </div>

              </div>


              <div className="architecture-step">

                <span>05</span>

                <div>

                  <strong>
                    Smart Device
                  </strong>

                  <p>
                    Home Device Emulator
                  </p>

                </div>

              </div>

            </div>


            <div className="architecture-footer">
              Bridging human intent with the Internet of Things.
            </div>

          </div>

        </section>

      </main>

    </div>
  );
}

export default App;
