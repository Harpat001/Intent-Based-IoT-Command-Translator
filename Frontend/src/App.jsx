import { useState } from "react";
import "./App.css";

const initialDevices = [
  {
    id: "living_room_lamp_1",
    name: "Living Room Lamp",
    room: "Living Room",
    type: "Light",
    status: "ON",
    value: 85,
  },
  {
    id: "bedroom_light_1",
    name: "Bedroom Light",
    room: "Bedroom",
    type: "Light",
    status: "OFF",
    value: 0,
  },
  {
    id: "bedroom_fan_1",
    name: "Bedroom Fan",
    room: "Bedroom",
    type: "Fan",
    status: "ON",
    value: 3,
  },
];

const suggestions = [
  "It's too dark for reading in here",
  "Turn off the bedroom light",
  "Turn on the bedroom fan",
];

function App() {
  const [devices, setDevices] = useState(initialDevices);
  const [command, setCommand] = useState("");
  const [result, setResult] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [showJson, setShowJson] = useState(false);

  const updateDevice = (id, changes) => {
    setDevices((current) =>
      current.map((device) =>
        device.id === id
          ? { ...device, ...changes }
          : device
      )
    );
  };

  const interpretCommand = (text) => {
    const input = text.toLowerCase();

    if (
      input.includes("dark") ||
      input.includes("reading") ||
      input.includes("bright")
    ) {
      updateDevice("living_room_lamp_1", {
        status: "ON",
        value: 85,
      });

      return {
        device: "Living Room Lamp",
        action: "Set Brightness",
        value: "85%",
        message:
          "The system identified a lighting requirement and increased the lamp brightness.",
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
        value: 0,
      });

      return {
        device: "Bedroom Light",
        action: "Turn Off",
        value: "OFF",
        message:
          "The system identified the bedroom light and prepared an OFF command.",
        json: {
          device_id: "bedroom_light_1",
          action: "turn_off",
          value: null,
        },
      };
    }

    if (input.includes("fan")) {
      updateDevice("bedroom_fan_1", {
        status: "ON",
        value: 3,
      });

      return {
        device: "Bedroom Fan",
        action: "Set Speed",
        value: "Level 3",
        message:
          "The system identified the fan command and selected the configured operating level.",
        json: {
          device_id: "bedroom_fan_1",
          action: "set_speed",
          value: 3,
        },
      };
    }

    updateDevice("living_room_lamp_1", {
      status: "ON",
      value: 60,
    });

    return {
      device: "Living Room Lamp",
      action: "Set Brightness",
      value: "60%",
      message:
        "The command was interpreted as a lighting adjustment.",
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

    setProcessing(true);
    setResult(null);

    setTimeout(() => {
      const output = interpretCommand(command.trim());

      setResult(output);
      setProcessing(false);
    }, 700);
  };

  const scrollToSection = (id) => {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="app">

      <header className="navbar">
        <div className="nav-container">

          <button
            className="brand"
            onClick={() => scrollToSection("home")}
          >
            <span className="brand-mark">IoT</span>

            <span className="brand-text">
              <strong>Home</strong>
              <small>Intent Control</small>
            </span>
          </button>

          <nav className="nav-links">
            <button onClick={() => scrollToSection("home")}>
              Home
            </button>

            <button onClick={() => scrollToSection("devices")}>
              Devices
            </button>

            <button onClick={() => scrollToSection("how-it-works")}>
              How it works
            </button>
          </nav>

          <div className="connection-status">
            <span></span>
            System online
          </div>

        </div>
      </header>


      <main>

        {/* HERO */}

        <section
          className="hero"
          id="home"
        >
          <div className="container">

            <div className="hero-content">

              <div className="eyebrow">
                SMART HOME CONTROL
              </div>

              <h1>
                Your home,
                <br />
                understood naturally.
              </h1>

              <p className="hero-description">
                Tell your connected home what you need.
                The system interprets your intent and prepares
                a structured MQTT command for your devices.
              </p>


              <form
                className="command-box"
                onSubmit={handleCommand}
              >

                <div className="command-label">
                  Try a natural language command
                </div>

                <div className="command-input-row">

                  <input
                    value={command}
                    onChange={(event) =>
                      setCommand(event.target.value)
                    }
                    placeholder="It's too dark for reading in here..."
                  />

                  <button
                    type="submit"
                    disabled={processing}
                  >
                    {processing
                      ? "Understanding..."
                      : "Send"}
                  </button>

                </div>

              </form>


              <div className="suggestion-row">

                <span>Examples</span>

                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() =>
                      setCommand(suggestion)
                    }
                  >
                    {suggestion}
                  </button>
                ))}

              </div>

            </div>

          </div>
        </section>


        {/* STATUS */}

        <section className="status-section">
          <div className="container">

            <div className="section-intro">

              <div>
                <span className="eyebrow">
                  HOME STATUS
                </span>

                <h2>
                  Everything connected.
                </h2>
              </div>

              <p>
                A simplified view of the current
                smart home environment.
              </p>

            </div>


            <div className="status-grid">

              <div className="status-card">

                <span className="status-number">
                  {devices.length}
                </span>

                <div>
                  <strong>
                    Connected devices
                  </strong>

                  <p>
                    Available in the emulator
                  </p>
                </div>

              </div>


              <div className="status-card">

                <span className="status-indicator online"></span>

                <div>
                  <strong>
                    MQTT connected
                  </strong>

                  <p>
                    Mosquitto communication path
                  </p>
                </div>

              </div>


              <div className="status-card">

                <span className="status-indicator active"></span>

                <div>
                  <strong>
                    Intent translator
                  </strong>

                  <p>
                    Ready to process commands
                  </p>
                </div>

              </div>

            </div>

          </div>
        </section>


        {/* DEVICES */}

        <section
          className="devices-section"
          id="devices"
        >
          <div className="container">

            <div className="section-heading">

              <div>
                <span className="eyebrow">
                  YOUR HOME
                </span>

                <h2>
                  Devices by room.
                </h2>
              </div>

              <p>
                Current device states are shown here.
                These values are currently controlled
                by the frontend emulator.
              </p>

            </div>


            {/* LIVING ROOM */}

            <div className="room-section">

              <div className="room-header">

                <h3>
                  Living Room
                </h3>

                <span>
                  1 device
                </span>

              </div>


              <div className="device-grid">

                {devices
                  .filter(
                    (device) =>
                      device.room === "Living Room"
                  )
                  .map((device) => (

                    <DeviceCard
                      key={device.id}
                      device={device}
                    />

                  ))}

              </div>

            </div>


            {/* BEDROOM */}

            <div className="room-section">

              <div className="room-header">

                <h3>
                  Bedroom
                </h3>

                <span>
                  2 devices
                </span>

              </div>


              <div className="device-grid">

                {devices
                  .filter(
                    (device) =>
                      device.room === "Bedroom"
                  )
                  .map((device) => (

                    <DeviceCard
                      key={device.id}
                      device={device}
                    />

                  ))}

              </div>

            </div>

          </div>
        </section>


        {/* RESULT */}

        <section className="result-section">
          <div className="container">

            <div className="result-layout">

              <div className="result-intro">

                <span className="eyebrow">
                  COMMAND RESULT
                </span>

                <h2>
                  From intent
                  <br />
                  to instruction.
                </h2>

                <p>
                  This area shows how a natural language
                  request is translated into a structured
                  command before MQTT dispatch.
                </p>

              </div>


              <div className="result-card">

                {!result && !processing && (

                  <div className="result-empty">



                    <h2>
                      Waiting for a command
                    </h2>

                    <p>
                      Enter a request above to see
                      the interpreted device action.
                    </p>

                  </div>

                )}


                {processing && (

                  <div className="result-empty">

                    <div className="processing-ring"></div>

                    <h3>
                      Processing request
                    </h3>

                    <p>
                      Interpreting intent and preparing
                      the structured command.
                    </p>

                  </div>

                )}


                {result && !processing && (

                  <div className="result-content">

                    <div className="result-success">
                      Command understood
                    </div>


                    <div className="result-row">

                      <span>
                        Target device
                      </span>

                      <strong>
                        {result.device}
                      </strong>

                    </div>


                    <div className="result-row">

                      <span>
                        Action
                      </span>

                      <strong>
                        {result.action}
                      </strong>

                    </div>


                    <div className="result-row">

                      <span>
                        Value
                      </span>

                      <strong>
                        {result.value}
                      </strong>

                    </div>


                    <p className="result-message">
                      {result.message}
                    </p>


                    <div className="mqtt-ready">
                      <span></span>
                      Ready for MQTT dispatch
                    </div>


                    <button
                      className="json-toggle"
                      onClick={() =>
                        setShowJson(!showJson)
                      }
                    >
                      {showJson
                        ? "Hide technical payload"
                        : "View technical payload"}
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

            </div>

          </div>
        </section>


        {/* ARCHITECTURE */}

        <section
          className="architecture-section"
          id="how-it-works"
        >
          <div className="container">

            <div className="architecture-heading">

              <span className="eyebrow">
                HOW IT WORKS
              </span>

              <h2>
                A simple path from
                <br />
                human intent to action.
              </h2>

            </div>


            <div className="architecture-flow">

              <ArchitectureStep
                number="01"
                title="Natural language"
                text="The user describes what they want."
              />

              <ArchitectureStep
                number="02"
                title="Intent processing"
                text="LangChain provides context and structured prompting."
              />

              <ArchitectureStep
                number="03"
                title="Gemini API"
                text="The language model interprets the command."
              />

              <ArchitectureStep
                number="04"
                title="Validated JSON"
                text="The backend checks the structured output."
              />

              <ArchitectureStep
                number="05"
                title="MQTT"
                text="The command is published through Mosquitto."
              />

              <ArchitectureStep
                number="06"
                title="Device emulator"
                text="The simulated smart device updates its state."
              />

            </div>


            <div className="architecture-note">

              <span>Project scope</span>

              <p>
                Current implementation focuses on
                natural language interpretation,
                structured JSON generation and MQTT-based
                smart home device control.
              </p>

            </div>

          </div>
        </section>

      </main>


      <footer className="footer">

        <div className="container footer-content">

          <div>
            <strong>
              IoT Home
            </strong>

            <p>
              Intent-Based IoT Command Translator
            </p>
          </div>

          <span>
            Minor Project · Semester 7
          </span>

        </div>

      </footer>

    </div>
  );
}


/* DEVICE CARD */

function DeviceCard({ device }) {
  const isOn = device.status === "ON";

  return (
    <article className="device-card">

      <div className="device-card-top">

        <div className="device-type">
          {device.type}
        </div>

        <span
          className={`device-state ${isOn ? "state-on" : "state-off"
            }`}
        >
          {device.status}
        </span>

      </div>


      <h4>
        {device.name}
      </h4>


      <p>
        {device.type === "Light"
          ? isOn
            ? `${device.value}% brightness`
            : "Currently turned off"
          : isOn
            ? `Speed level ${device.value}`
            : "Currently turned off"}
      </p>


      <div className="device-visual">

        {device.type === "Light" ? (

          <div className="brightness-control">

            <div
              className="brightness-fill"
              style={{
                width:
                  isOn
                    ? `${device.value}%`
                    : "0%",
              }}
            ></div>

          </div>

        ) : (

          <div className="fan-levels">

            {[1, 2, 3, 4].map((level) => (

              <span
                key={level}
                className={
                  isOn &&
                    level <= device.value
                    ? "fan-active"
                    : ""
                }
              ></span>

            ))}

          </div>

        )}

      </div>

    </article>
  );
}


/* ARCHITECTURE STEP */

function ArchitectureStep({
  number,
  title,
  text,
}) {
  return (
    <article className="architecture-step">

      <span className="step-number">
        {number}
      </span>

      <h3>
        {title}
      </h3>

      <p>
        {text}
      </p>

    </article>
  );
}

export default App;