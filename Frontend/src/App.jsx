import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:5000";

// [emoji, label, css-accent-var]
const TYPES = {
  light: ["💡", "Smart Light", "--c-light"],
  fan: ["🌀", "Smart Fan", "--c-fan"],
  air_conditioner: ["❄️", "Air Conditioner", "--c-ac"],
  temperature_sensor: ["🌡️", "Temperature Sensor", "--c-temp"],
  humidity_sensor: ["💧", "Humidity Sensor", "--c-humidity"],
  motion_sensor: ["🏃", "Motion Sensor", "--c-motion"],
  camera: ["📹", "Security Camera", "--c-camera"],
  door_lock: ["🔒", "Door Lock", "--c-lock"],
  smart_curtains: ["🪟", "Smart Curtains", "--c-curtains"],
  smart_tv: ["📺", "Smart TV", "--c-tv"],
  speaker: ["🔊", "Smart Speaker", "--c-speaker"],
  washing_machine: ["🧺", "Washing Machine", "--c-washer"],
  refrigerator: ["🧊", "Refrigerator", "--c-fridge"],
};

const EXAMPLES = [
  "It's too dark for reading in here",
  "Turn off the living room floor lamp",
  "Make the bedroom a bit cooler",
  "Lock the front door",
];

const U = (id, w = 1400) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;
const HERO_IMG = U("1493809842364-78817add7ffb", 2000);
const ROOM_IMG = {
  living: U("1618221195710-dd6b41faaea6"), bed: U("1616594039964-ae9021a400a0"),
  kitchen: U("1556911220-bff31c812dba"), bath: U("1552321554-5fefe8c9ef14"),
  study: U("1524758631624-e2822e304c36"), other: U("1502672260266-1c1ef2d93688"),
};
const roomImg = (n = "") => {
  n = n.toLowerCase();
  if (/bed/.test(n)) return ROOM_IMG.bed;
  if (/kitchen|dining/.test(n)) return ROOM_IMG.kitchen;
  if (/bath|wash/.test(n)) return ROOM_IMG.bath;
  if (/study|office/.test(n)) return ROOM_IMG.study;
  if (/living|hall|lounge|drawing/.test(n)) return ROOM_IMG.living;
  return ROOM_IMG.other;
};

async function api(path, options = {}) {
  const res = await fetch(API + path, { headers: { "Content-Type": "application/json" }, ...options });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function describe(d) {
  const s = d.state || {};
  const on = s.power === "ON";
  switch (d.type) {
    case "light": return { on, text: on ? `${s.brightness ?? 0}% brightness` : "Off", level: on ? s.brightness : 0 };
    case "fan": return { on, text: on ? `Speed ${s.speed} of 5` : "Off", level: on ? (s.speed / 5) * 100 : 0 };
    case "air_conditioner": return { on, text: on ? `${s.target_temperature}°C · ${s.mode} · fan ${s.fan_speed}` : "Off", level: on ? ((s.target_temperature - 16) / 14) * 100 : 0 };
    case "temperature_sensor": return { on: true, text: `${s.temperature}°${s.unit}`, level: null };
    case "humidity_sensor": return { on: true, text: `${s.humidity}${s.unit}`, level: s.humidity };
    case "motion_sensor": return { on: !!s.motion_detected, text: s.motion_detected ? "Motion detected" : "No motion", level: null };
    case "camera": return { on: !!s.streaming, text: s.streaming ? "Streaming live" : "Idle", level: null };
    case "door_lock": return { on: s.lock_state === "UNLOCKED", text: s.lock_state === "LOCKED" ? "Locked" : "Unlocked", level: null };
    case "smart_curtains": return { on: s.position > 0, text: s.position > 0 ? `${s.position}% open` : "Closed", level: s.position };
    case "smart_tv":
    case "speaker": return { on, text: on ? (s.muted ? "Muted" : `Volume ${s.volume}%`) : "Off", level: on ? s.volume : 0 };
    case "washing_machine": return { on: s.cycle_status === "running", text: `Cycle ${s.cycle_status}`, level: null };
    case "refrigerator": return { on: true, text: `${s.target_temperature}°C target`, level: null };
    default: return { on, text: on ? "On" : "Off", level: null };
  }
}

function quickCommand(d) {
  const n = d.name.toLowerCase();
  const s = d.state || {};
  switch (d.type) {
    case "temperature_sensor":
    case "humidity_sensor":
    case "motion_sensor": return `Read the ${n}`;
    case "door_lock": return `${s.lock_state === "LOCKED" ? "Unlock" : "Lock"} the ${n}`;
    case "camera": return `${s.streaming ? "Stop" : "Start"} streaming on the ${n}`;
    case "smart_curtains": return `${s.position > 0 ? "Close" : "Open"} the ${n}`;
    case "washing_machine": return `${s.cycle_status === "running" ? "Stop" : "Start"} the ${n}`;
    case "refrigerator": return `Set the ${n} to 4 degrees`;
    default: return `Turn ${s.power === "ON" ? "off" : "on"} the ${n}`;
  }
}

const WARM_TYPES = new Set(["light", "smart_tv", "speaker", "smart_curtains", "camera"]);

/* ─── Hooks ──────────────────────────────────────────────────────────────── */

function useTilt() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty("--tx", `${-y * 9}deg`);
      el.style.setProperty("--ty", `${x * 9}deg`);
      el.style.setProperty("--sx", `${(x + 0.5) * 100}%`);
      el.style.setProperty("--sy", `${(y + 0.5) * 100}%`);
    };
    const onLeave = () => { el.style.setProperty("--tx", "0deg"); el.style.setProperty("--ty", "0deg"); };
    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    return () => { el.removeEventListener("mousemove", onMove); el.removeEventListener("mouseleave", onLeave); };
  }, []);
  return ref;
}

function useScrollReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add("revealed");
          observer.unobserve(el);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return ref;
}

/* ─── Sub-Components ─────────────────────────────────────────────────────── */

function FloatingParticles() {
  const particles = useMemo(() => {
    return Array.from({ length: 26 }).map((_, i) => ({
      id: i,
      left: `${(i * 3.8 + Math.sin(i * 1.5) * 12 + 50) % 96}%`,
      top: `${(i * 6.7 + Math.cos(i * 1.8) * 18 + 50) % 92}%`,
      size: `${Math.max(2.5, (i % 4) * 1.6 + 2)}px`,
      duration: `${16 + (i % 6) * 3}s`,
      delay: `${-(i % 8) * 2.2}s`,
      opacity: 0.12 + (i % 5) * 0.07,
    }));
  }, []);

  return (
    <div className="particles-field" aria-hidden="true">
      {particles.map((p) => (
        <span
          key={p.id}
          className="particle"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            animationDuration: p.duration,
            animationDelay: p.delay,
            opacity: p.opacity,
          }}
        />
      ))}
    </div>
  );
}

function AuroraBg({ warmN, coolN }) {
  return (
    <div className="aurora" aria-hidden="true">
      <div className="aurora-orb a1" style={{ opacity: Math.min(1, warmN / 4) * 0.65 + 0.12 }} />
      <div className="aurora-orb a2" style={{ opacity: Math.min(1, coolN / 4) * 0.65 + 0.12 }} />
      <div className="aurora-orb a3" />
      <FloatingParticles />
    </div>
  );
}

function LiveClock() {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="live-clock" title="Current system time">
      <span className="live-clock-dot" />
      <span className="live-clock-time">
        {time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
      </span>
    </div>
  );
}

function ConfettiBurst({ active }) {
  if (!active) return null;
  return (
    <div className="confetti-field" aria-hidden="true">
      {Array.from({ length: 42 }).map((_, i) => {
        const x = (i / 42) * 100;
        const color = ["#f0ac4a", "#58c6dc", "#68c48a", "#e86c5a", "#b070f0", "#50bef0", "#ffd166"][i % 7];
        const delay = (i % 6) * 0.06;
        const rot = (i * 47) % 360;
        const size = 6 + (i % 4) * 2.2;
        return (
          <span
            key={i}
            className="confetti-piece"
            style={{
              left: `${x}%`,
              backgroundColor: color,
              width: `${size}px`,
              height: `${size * 1.3}px`,
              animationDelay: `${delay}s`,
              transform: `rotate(${rot}deg)`,
            }}
          />
        );
      })}
    </div>
  );
}

function Sparkline({ data = [2, 5, 3, 8, 6, 9, 7], colorVar = "--warm" }) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const W = 68, H = 18;
  const points = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * W;
      const y = H - ((val - min) / range) * (H - 4) - 2;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg className="sparkline" viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">
      <polyline
        fill="none"
        stroke={`var(${colorVar})`}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

function ArcGauge({ value, max, colorVar }) {
  const pct = Math.min(1, value / Math.max(max, 1));
  const R = 28, C = 2 * Math.PI * R;
  return (
    <svg className="arc-gauge" viewBox="0 0 72 72" width="72" height="72" aria-hidden="true">
      <circle cx="36" cy="36" r={R} className="arc-bg" />
      <circle cx="36" cy="36" r={R} className="arc-fill"
        style={{ strokeDasharray: C, strokeDashoffset: C * (1 - pct), stroke: `var(${colorVar || "--warm"})` }} />
    </svg>
  );
}

function Stat({ value, label, icon, max, colorVar, trend = [2, 4, 3, 6, 5, 8] }) {
  const ref = useScrollReveal();
  return (
    <div ref={ref} className="stat scroll-reveal">
      <div className="stat-arc">
        <ArcGauge value={value} max={max || Math.max(value, 1)} colorVar={colorVar} />
        <div className="stat-center"><strong><CountUp value={value} /></strong></div>
      </div>
      <div className="stat-info">
        <span className="stat-icon">{icon}</span>
        <span className="stat-label">{label}</span>
        <Sparkline data={trend} colorVar={colorVar} />
      </div>
    </div>
  );
}

function Dial({ devices, describe, onPick }) {
  const n = Math.max(devices.length, 1);
  const on = devices.filter((d) => describe(d).on).length;
  return (
    <figure className="dial" aria-label={`${on} of ${devices.length} devices on`}>
      <svg viewBox="0 0 320 320">
        <circle cx="160" cy="160" r="118" className="ring" />
        <circle cx="160" cy="160" r="84" className="ring thin" />
        {devices.map((d, i) => {
          const a = (i / n) * Math.PI * 2 - Math.PI / 2;
          const lit = describe(d).on;
          const [, , cv] = TYPES[d.type] || ["", "", "--warm"];
          return (
            <g key={d.device_id} transform={`translate(${160 + 118 * Math.cos(a)} ${160 + 118 * Math.sin(a)})`}>
              <circle r="9" tabIndex="0" role="button" aria-label={`${d.name}: ${describe(d).text}`}
                className={`node ${lit ? "node-on" : ""}`}
                style={lit ? { fill: `var(${cv})`, stroke: "none", filter: `drop-shadow(0 0 8px var(${cv}))`, animationDelay: `${300 + i * 70}ms` }
                  : { animationDelay: `${300 + i * 70}ms` }}
                onClick={() => onPick(d)} onKeyDown={(e) => e.key === "Enter" && onPick(d)}>
                <title>{d.name} · {describe(d).text}</title>
              </circle>
            </g>
          );
        })}
      </svg>
      <figcaption>
        <strong><CountUp value={on} /></strong>
        <span>of {devices.length} on right now</span>
      </figcaption>
    </figure>
  );
}

/* JSON syntax highlighter */
function JsonBlock({ data }) {
  const raw = JSON.stringify(data, null, 2);
  const html = raw
    .replace(/("(?:\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*")\s*:/g, '<span class="jk">$1</span>:')
    .replace(/:\s*("(?:\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*")/g, ': <span class="jv-s">$1</span>')
    .replace(/\b(true|false)\b/g, '<span class="jv-b">$1</span>')
    .replace(/\b(null)\b/g, '<span class="jv-n">$1</span>')
    .replace(/(?<!["\w])(-?\d+\.?\d*)/g, '<span class="jv-num">$1</span>');
  return <pre className="json-block" dangerouslySetInnerHTML={{ __html: html }} />;
}

const timeOf = (iso) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

function LogEntry({ l, openLog, setOpenLog }) {
  const isOpen = openLog === l.id;
  const meta = { published: { label: "Sent", cls: "ok" }, clarify: { label: "Needs info", cls: "warn" }, error: { label: "Error", cls: "bad" } };
  const { label, cls } = meta[l.status] || meta.error;
  return (
    <article className={`log log-${l.status}`}>
      <div className="log-timeline">
        <span className={`log-dot log-dot-${cls}`} />
        <span className="log-line" />
      </div>
      <div className="log-body">
        <div className="log-top">
          <time>{timeOf(l.time)}</time>
          <em className={`log-badge log-badge-${cls}`}>{label}</em>
        </div>
        <p className="log-text">"{l.text}"</p>
        {l.status === "published" && (
          <p className="log-meta">
            <span className="log-device">{l.device}</span>
            <span className="log-arrow">→</span>
            <span className="log-action">{l.action}</span>
            {l.value !== null && l.value !== undefined && <span className="log-value">({l.value})</span>}
          </p>
        )}
        {l.status !== "published" && <p className="log-msg">{l.message}</p>}
        {l.json && (
          <div className="log-json-wrap">
            <button className={`log-json-toggle ${isOpen ? "open" : ""}`} onClick={() => setOpenLog(isOpen ? null : l.id)}>
              <span>{isOpen ? "Hide" : "View"} payload</span>
              <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d={isOpen ? "M2 8l4-4 4 4" : "M2 4l4 4 4-4"} />
              </svg>
            </button>
            {isOpen && <JsonBlock data={l.json} />}
          </div>
        )}
      </div>
    </article>
  );
}

const PIPELINE_STEPS = [
  { icon: "🗣️", label: "You speak or type", desc: "Natural language input" },
  { icon: "🧠", label: "LangChain + Gemini", desc: "Intent understanding" },
  { icon: "✅", label: "Validated JSON", desc: "Schema-checked payload" },
  { icon: "📡", label: "MQTT publish", desc: "IoT message broker" },
  { icon: "🏠", label: "Device updates", desc: "Real-time state change" },
];

function Pipeline() {
  const ref = useScrollReveal();
  return (
    <section ref={ref} className="pipeline scroll-reveal">
      <h2>How it works</h2>
      <div className="steps">
        {PIPELINE_STEPS.map((s, i) => (
          <div key={s.label} className="step" style={{ animationDelay: `${i * 110}ms` }}>
            <div className="step-icon">{s.icon}</div>
            <div className="step-body"><b>{s.label}</b><small>{s.desc}</small></div>
            {i < PIPELINE_STEPS.length - 1 && (
              <svg className="step-arrow" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M4 10h12M11 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function DeviceCard({ device, flash, onQuick, onRename, onDelete }) {
  const [icon, label, colorVar] = TYPES[device.type] || ["🔧", device.type, "--warm"];
  const info = describe(device);
  const ref = useTilt();
  return (
    <article ref={ref} className={`card ${info.on ? "card-on" : ""} ${flash ? "flash" : ""}`}
      style={{ "--accent": `var(${colorVar})` }}>
      <div className="card-shine" aria-hidden="true" />
      <div className="card-holo" aria-hidden="true" />
      <div className="card-top">
        <span className={`device-icon anim-${device.type}`} style={{ "--lvl": (info.level ?? 50) / 100 }}>{icon}</span>
        <div className="device-actions">
          <button className="del edit-action" onClick={onRename} title="Rename device" aria-label={`Rename ${device.name}`}>
            <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7.8 2.1l2.1 2.1M2 10l2.5-.5 5.8-5.8a1.5 1.5 0 0 0-2.1-2.1L2.4 7.4 2 10z" />
            </svg>
          </button>
          <button className="del" onClick={onDelete} title="Delete device" aria-label={`Delete ${device.name}`}>
            <svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M2 2l8 8M10 2l-8 8" />
            </svg>
          </button>
        </div>
      </div>
      <h3>{device.name}</h3>
      <p className="card-type">{label}</p>
      <p className="card-state">{info.text}</p>
      {info.level !== null && (
        <div className="bar" role="progressbar" aria-valuenow={Math.round(info.level)} aria-valuemin={0} aria-valuemax={100}>
          <div style={{ width: `${Math.max(0, Math.min(100, info.level))}%` }} />
        </div>
      )}
      <button className="quick" onClick={onQuick}>
        <svg viewBox="0 0 14 14" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <path d="M7 1v6M4 4l3-3 3 3M2 10h10M4 13h6" />
        </svg>
        {quickCommand(device)}
      </button>
    </article>
  );
}

function Photo({ src, className }) {
  const [ok, setOk] = useState(false);
  const [bad, setBad] = useState(false);
  if (bad) return null;
  return <img className={`${className} ${ok ? "in" : ""}`} src={src} alt="" loading="lazy" onLoad={() => setOk(true)} onError={() => setBad(true)} />;
}

function CountUp({ value }) {
  const [v, setV] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const a = from.current, t0 = performance.now();
    let raf;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / 700);
      setV(Math.round(a + (value - a) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick); else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return v;
}

function Typed({ text }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    const t = setInterval(() => setN((x) => (x >= text.length ? (clearInterval(t), x) : x + 1)), 22);
    return () => clearInterval(t);
  }, [text]);
  return <>{text.slice(0, n)}<span className="caret" /></>;
}

function Wave() {
  const ref = useRef(null);
  useEffect(() => {
    let raf, stream, ctx, dead = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (dead) return stream.getTracks().forEach((t) => t.stop());
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        const an = ctx.createAnalyser(); an.fftSize = 64;
        ctx.createMediaStreamSource(stream).connect(an);
        const d = new Uint8Array(an.frequencyBinCount);
        const loop = () => {
          if (!ref.current) return;
          an.getByteFrequencyData(d);
          [...ref.current.children].forEach((b, i) => (b.style.transform = `scaleY(${0.12 + (d[i + 1] / 255) * 0.9})`));
          raf = requestAnimationFrame(loop);
        };
        loop();
      } catch { }
    })();
    return () => { dead = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); ctx?.close(); };
  }, []);
  return <div className="wave" ref={ref} aria-hidden="true">{Array.from({ length: 20 }, (_, i) => <i key={i} />)}</div>;
}

function Palette({ items, onRun, onClose }) {
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const list = items.filter((x) => x.toLowerCase().includes(q.toLowerCase())).slice(0, 8);
  const go = (t) => { onRun(t); onClose(); };
  const onKey = (e) => {
    if (e.key === "Escape") onClose();
    if (e.key === "ArrowDown") { e.preventDefault(); setI((x) => Math.min(x + 1, list.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setI((x) => Math.max(x - 1, 0)); }
    if (e.key === "Enter") { e.preventDefault(); go(list[i] || q.trim()); }
  };
  return (
    <div className="overlay palette-wrap" onClick={onClose}>
      <div className="palette" role="dialog" aria-label="Command palette" onClick={(e) => e.stopPropagation()}>
        <div className="palette-header">
          <svg viewBox="0 0 18 18" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="8" cy="8" r="5.5" /><path d="M12.5 12.5L16 16" />
          </svg>
          <input autoFocus value={q} placeholder="Type a command…" aria-label="Command"
            onChange={(e) => { setQ(e.target.value); setI(0); }} onKeyDown={onKey} />
          <kbd onClick={onClose}>Esc</kbd>
        </div>
        {list.length > 0 && (
          <ul>
            {list.map((t, k) => (
              <li key={t}>
                <button className={k === i ? "on" : ""} onMouseEnter={() => setI(k)} onClick={() => go(t)}>
                  <svg viewBox="0 0 14 14" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                    <path d="M7 1v6M4 4l3-3 3 3M2 10h10M4 13h6" />
                  </svg>
                  {t}
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="palette-footer">
          <span><kbd>↑↓</kbd>Navigate</span>
          <span><kbd>↵</kbd>Run</span>
          <span><kbd>⌘K</kbd>Toggle</span>
        </div>
      </div>
    </div>
  );
}

/* ─── Main App ───────────────────────────────────────────────────────────── */

export default function App() {
  const [devices, setDevices] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [online, setOnline] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [flash, setFlash] = useState({});
  const [roomFilter, setRoomFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || "dark");
  const [command, setCommand] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(null);
  const [toast, setToast] = useState(null);
  const [listening, setListening] = useState(false);
  const [modal, setModal] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState({ name: "", type: "light", room_id: "" });
  const [openLog, setOpenLog] = useState(null);
  const [log, setLog] = useState(() => { try { return JSON.parse(localStorage.getItem("iot-log")) || []; } catch { return []; } });
  const [palette, setPalette] = useState(false);
  const [reply, setReply] = useState("");
  const [ind, setInd] = useState(null);
  const [confetti, setConfetti] = useState(false);
  const prev = useRef({});
  const inputRef = useRef(null);
  const tabsRef = useRef(null);

  useLayoutEffect(() => {
    const el = tabsRef.current?.querySelector(".tab.on");
    if (el) setInd({ left: el.offsetLeft, width: el.offsetWidth });
  }, [roomFilter, rooms, loaded]);

  useEffect(() => {
    const onKey = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((p) => !p); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const notify = (message, kind = "ok") => setToast({ message, kind, id: Date.now() });

  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3500); return () => clearTimeout(t); }, [toast]);
  useEffect(() => { document.documentElement.dataset.theme = theme; try { localStorage.setItem("iot-theme", theme); } catch { } }, [theme]);
  useEffect(() => { try { localStorage.setItem("iot-log", JSON.stringify(log.slice(0, 25))); } catch { } }, [log]);

  const refresh = useCallback(async () => {
    try {
      const [d, r] = await Promise.all([api("/devices"), api("/rooms")]);
      const changed = {};
      d.devices.forEach((x) => {
        const snap = JSON.stringify(x.state);
        if (prev.current[x.device_id] !== undefined && prev.current[x.device_id] !== snap) changed[x.device_id] = true;
        prev.current[x.device_id] = snap;
      });
      if (Object.keys(changed).length) { setFlash(changed); setTimeout(() => setFlash({}), 1800); }
      setDevices(d.devices); setRooms(r.rooms); setOnline(true);
    } catch { setOnline(false); }
    setLoaded(true);
  }, []);

  useEffect(() => { refresh(); const t = setInterval(() => !document.hidden && refresh(), 3000); return () => clearInterval(t); }, [refresh]);

  const triggerConfetti = () => {
    setConfetti(true);
    setTimeout(() => setConfetti(false), 2600);
  };

  const send = async (event, override) => {
    event?.preventDefault();
    const text = (override ?? command).trim();
    if (!text || busy) return;
    const full = pending ? `${pending.original}. ${text}` : text;
    const entry = { id: Date.now(), time: new Date().toISOString(), text: full };
    setBusy(true);
    try {
      const data = await api("/interpret", { method: "POST", body: JSON.stringify({ command: full }) });
      if (data.status === "needs_clarification") {
        setPending({ original: full, question: data.message });
        setReply("");
        setLog((l) => [{ ...entry, status: "clarify", message: data.message, json: data.json }, ...l]);
        setTimeout(() => inputRef.current?.focus(), 50);
      } else {
        const name = devices.find((d) => d.device_id === data.device)?.name || data.device;
        setPending(null);
        setLog((l) => [{ ...entry, status: "published", device: name, action: data.action, value: data.value, message: data.message, json: data.json }, ...l]);
        notify(`✓ Sent "${data.action}" to ${name}`);
        setReply(data.message || `Done. Sent "${data.action}" to ${name}.`);
        triggerConfetti();
        setTimeout(refresh, 800); setTimeout(refresh, 2200);
      }
      setCommand("");
    } catch (err) {
      setLog((l) => [{ ...entry, status: "error", message: err.message }, ...l]);
      notify(err.message, "error");
    } finally { setBusy(false); }
  };

  const listen = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return notify("Voice input isn't supported in this browser. Try Chrome.", "error");
    const rec = new SR(); rec.lang = "en-IN";
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.onresult = (e) => setCommand(e.results[0][0].transcript);
    rec.start();
  };

  const submitModal = async (event) => {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) return notify("Name cannot be empty", "error");
    try {
      if (modal === "room") {
        await api("/rooms", { method: "POST", body: JSON.stringify({ name }) });
        notify("Room added");
      } else if (modal === "device") {
        await api("/devices", { method: "POST", body: JSON.stringify({ name, type: form.type, room_id: form.room_id || rooms[0]?.room_id }) });
        notify("Device added");
      } else if (modal === "rename-device") {
        await api(`/devices/${editTarget.device_id}`, { method: "PATCH", body: JSON.stringify({ name }) });
        notify("Device renamed");
      } else if (modal === "rename-room") {
        await api(`/rooms/${editTarget.room_id}`, { method: "PATCH", body: JSON.stringify({ name }) });
        if (roomFilter === editTarget.room_id) setRoomFilter(editTarget.room_id);
        notify("Room renamed");
      }
      setModal(null); setEditTarget(null); setForm({ name: "", type: "light", room_id: "" }); await refresh();
    } catch (err) { notify(err.message, "error"); }
  };

  const openRenameDevice = (device) => {
    setEditTarget(device); setForm({ name: device.name, type: device.type, room_id: device.room_id }); setModal("rename-device");
  };

  const openRenameRoom = (room) => {
    setEditTarget(room); setForm({ name: room.name, type: "light", room_id: "" }); setModal("rename-room");
  };

  const removeRoom = async (room) => {
    if (room.device_count > 0) return notify("Move or delete this room's devices before deleting the room.", "error");
    if (!window.confirm(`Delete the empty room "${room.name}"?`)) return;
    try {
      await api(`/rooms/${room.room_id}`, { method: "DELETE" });
      if (roomFilter === room.room_id) setRoomFilter("all");
      notify("Room deleted"); await refresh();
    } catch (err) { notify(err.message, "error"); }
  };

  const removeDevice = async (d) => {
    if (!window.confirm(`Delete "${d.name}"?`)) return;
    try { await api(`/devices/${d.device_id}`, { method: "DELETE" }); notify("Device deleted"); refresh(); }
    catch (err) { notify(err.message, "error"); }
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return devices.filter((d) => (roomFilter === "all" || d.room_id === roomFilter) && (!q || `${d.name} ${d.room_name} ${d.type}`.toLowerCase().includes(q)));
  }, [devices, roomFilter, query]);

  const grouped = useMemo(() => {
    return rooms
      .filter((room) => roomFilter === "all" || room.room_id === roomFilter)
      .map((room) => [room.name, visible.filter((device) => device.room_id === room.room_id), room])
      .filter(([, list]) => !query.trim() || list.length > 0);
  }, [rooms, visible, roomFilter, query]);

  const litDevices = devices.filter((d) => describe(d).on);
  const activeCount = litDevices.length;
  const warmN = litDevices.filter((d) => WARM_TYPES.has(d.type)).length;
  const coolN = activeCount - warmN;

  return (
    <div className="app"
      onPointerMove={(e) => { const st = e.currentTarget.style; st.setProperty("--mx", e.clientX + "px"); st.setProperty("--my", e.clientY + "px"); }}>

      {/* Tactile Noise Texture Overlay */}
      <div className="noise-texture" aria-hidden="true" />

      {/* Ambient Aurora Gradient Field with Particles */}
      <AuroraBg warmN={warmN} coolN={coolN} />
      <div className="aurora-torch" aria-hidden="true" />

      {/* Celebratory Confetti Burst */}
      <ConfettiBurst active={confetti} />

      {/* ── Topbar ── */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <div className="brand-ring" />
            <i />
          </div>
          <div>
            <strong>Intent Home</strong>
            <small>Natural-language smart home</small>
          </div>
        </div>
        <div className="topbar-actions">
          <LiveClock />
          <span className={`pill ${online ? "pill-ok" : "pill-bad"}`}><i />{online ? "Connected" : "Offline"}</span>
          <button className="icon-btn wide" onClick={() => setPalette(true)}>
            <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5L14 14" />
            </svg>
            Commands
            <kbd>⌘K</kbd>
          </button>
          <button className="icon-btn" onClick={() => setModal("device")} title="Add device" aria-label="Add device">
            <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M8 3v10M3 8h10" />
            </svg>
            Add New Device
          </button>
          <button className="icon-btn" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} title="Toggle theme" aria-label="Toggle theme">
            {theme === "dark" ? (
              <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <circle cx="8" cy="8" r="3.5" /><path d="M8 1.5v1M8 13.5v1M1.5 8h1M13.5 8h1M3.6 3.6l.7.7M11.7 11.7l.7.7M11.7 3.6l-.7.7M3.6 11.7l.7-.7" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="M13 9.5A5.5 5.5 0 017 3.5a5.5 5.5 0 100 9 5.5 5.5 0 006-3z" />
              </svg>
            )}
          </button>
        </div>
      </header>

      <main className="shell">
        {/* ── Hero ── */}
        <section className="hero">
          {/* Subtle Ambient Smart Home Photography */}
          <div className="hero-backdrop" aria-hidden="true">
            <Photo src={HERO_IMG} className="hero-backdrop-img" />
            <div className="hero-backdrop-mask" />
          </div>

          <div className="hero-main">
            <div className="hero-badge">
              <span className="hero-badge-dot" />
              AI-Powered IoT Control
            </div>
            <h1>
              Just say what<br />
              <span className="text-gradient">you need.</span>
            </h1>
            <p className="sub">
              Describe it in plain language — the AI picks the right device,
              builds a validated command and sends it over MQTT instantly.
            </p>

            {pending && (
              <div className="clarify" role="status">
                <span className="q">?</span>
                <div>
                  <strong>One quick question</strong>
                  <p><Typed text={pending.question} /></p>
                </div>
                <button className="link" onClick={() => setPending(null)}>Cancel</button>
              </div>
            )}

            <form className="command" onSubmit={send}>
              <input ref={inputRef} value={command} onChange={(e) => setCommand(e.target.value)}
                placeholder={pending ? "Type your answer…" : "e.g. It's too dark for reading in here"}
                aria-label="Command" autoFocus />
              {listening && <Wave />}
              <button type="button" className={`mic ${listening ? "mic-live" : ""}`} onClick={listen} aria-label="Voice input">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                </svg>
              </button>
              <button className="primary" disabled={busy || !command.trim()}>
                {busy ? <span className="spinner" /> : pending ? "Answer" : "Send"}
              </button>
            </form>

            {reply && <p className="reply" key={reply}><Typed text={reply} /></p>}

            <div className="chips">
              {EXAMPLES.map((e) => (
                <button key={e} onClick={() => { setCommand(e); inputRef.current?.focus(); }}>{e}</button>
              ))}
            </div>
          </div>

          <Dial devices={devices} describe={describe}
            onPick={(d) => { setCommand(quickCommand(d)); inputRef.current?.focus(); }} />
        </section>

        {/* ── Stats ── */}
        <section className="stats">
          <Stat value={devices.length} label="Devices" icon="🔌" max={20} colorVar="--c-fan" trend={[4, 6, 8, 7, 10, 12, 13]} />
          <Stat value={activeCount} label="Active now" icon="⚡" max={devices.length || 1} colorVar="--c-light" trend={[1, 3, 2, 5, 4, 6, activeCount]} />
          <Stat value={rooms.length} label="Rooms" icon="🛋️" max={10} colorVar="--c-lock" trend={[2, 3, 3, 4, 4, 5, 5]} />
          <Stat value={log.filter((l) => l.status === "published").length} label="Commands sent" icon="📨" max={50} colorVar="--c-motion" trend={[2, 5, 8, 12, 18, 24, 30]} />
        </section>

        {/* ── Device Grid + Activity ── */}
        <div className="layout">
          <section>
            <div className="toolbar">
              <div className="tabs" role="tablist" ref={tabsRef}>
                {ind && <i className="tab-ind" style={{ transform: `translateX(${ind.left}px)`, width: ind.width }} />}
                <button className={roomFilter === "all" ? "tab on" : "tab"} onClick={() => setRoomFilter("all")}>All</button>
                {rooms.map((r) => (
                  <button key={r.room_id} className={roomFilter === r.room_id ? "tab on" : "tab"} onClick={() => setRoomFilter(r.room_id)}>
                    {r.name} <small>{r.device_count}</small>
                  </button>
                ))}
                <button className="tab ghost" onClick={() => setModal("room")}>＋ Room</button>
              </div>
              <input className="search" value={query} onChange={(e) => setQuery(e.target.value)}
                placeholder="Search devices…" aria-label="Search devices" />
            </div>

            {!loaded && (
              <div className="grid">
                {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="card skeleton" style={{ animationDelay: `${i * 70}ms` }} />)}
              </div>
            )}
            {loaded && !online && devices.length === 0 && (
              <div className="empty">
                <span className="empty-icon">⚡</span>
                <h3>Can't reach the backend</h3>
                <p>Start the Flask server on port 5000 — this page will reconnect automatically.</p>
              </div>
            )}
            {loaded && online && grouped.length === 0 && (
              <div className="empty">
                <span className="empty-icon">🏠</span>
                <h3>No devices found</h3>
                <p>Try another search or add your first device.</p>
                <button className="primary" onClick={() => setModal("device")}>Add device</button>
              </div>
            )}
            {grouped.map(([room, list, roomData]) => (
              <div key={roomData.room_id} className="room">
                <div className="room-head">
                  <Photo src={roomImg(room)} className="room-img" />
                  <h2>{room}<small>{list.length} device{list.length !== 1 ? "s" : ""}</small></h2>
                  <div className="room-actions">
                    <button className="room-action" onClick={() => openRenameRoom(roomData)} title={`Rename ${room}`} aria-label={`Rename ${room}`}>Rename</button>
                    <button className="room-action room-delete" onClick={() => removeRoom(roomData)} title={`Delete ${room}`} aria-label={`Delete ${room}`}>Delete</button>
                  </div>
                </div>
                {list.length > 0 ? (
                  <div className="grid">
                    {list.map((d) => (
                      <DeviceCard key={d.device_id} device={d} flash={flash[d.device_id]}
                        onQuick={() => { setCommand(quickCommand(d)); inputRef.current?.focus(); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                        onRename={() => openRenameDevice(d)} onDelete={() => removeDevice(d)} />
                    ))}
                  </div>
                ) : <p className="muted">No devices in this room yet.</p>}
              </div>
            ))}
          </section>

          {/* ── Activity Sidebar ── */}
          <aside className="activity">
            <div className="activity-head">
              <h2>Activity</h2>
              {log.length > 0 && <button className="link" onClick={() => setLog([])}>Clear</button>}
            </div>
            {log.length === 0 && <p className="muted">Your commands and the system's replies will appear here.</p>}
            {log.slice(0, 12).map((l) => (
              <LogEntry key={l.id} l={l} openLog={openLog} setOpenLog={setOpenLog} />
            ))}
          </aside>
        </div>

        <Pipeline />
      </main>

      {/* ── Overlays ── */}
      {palette && (
        <Palette items={[...new Set([...EXAMPLES, ...devices.map(quickCommand)])]}
          onRun={(t) => send(null, t)}
          onClose={() => { setPalette(false); inputRef.current?.focus(); }} />
      )}

      {modal && (
        <div className="overlay" onClick={() => setModal(null)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={submitModal}>
            <h3>{modal === "room" ? "Add a room" : modal === "device" ? "Add a device" : modal === "rename-device" ? "Rename device" : "Rename room"}</h3>
            <label>
              Name
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={modal === "room" ? "Kitchen" : "Desk Lamp"} required autoFocus />
            </label>
            {modal === "device" && (
              <>
                <label>
                  Type
                  <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                    {Object.entries(TYPES).map(([k, [icon, label]]) => <option key={k} value={k}>{icon} {label}</option>)}
                  </select>
                </label>
                <label>
                  Room
                  <select value={form.room_id || rooms[0]?.room_id || ""} onChange={(e) => setForm({ ...form, room_id: e.target.value })}>
                    {rooms.map((r) => <option key={r.room_id} value={r.room_id}>{r.name}</option>)}
                  </select>
                </label>
              </>
            )}
            <div className="modal-actions">
              <button type="button" className="ghost-btn" onClick={() => { setModal(null); setEditTarget(null); }}>Cancel</button>
              <button className="primary">{modal === "rename-device" || modal === "rename-room" ? "Save" : "Add"}</button>
            </div>
          </form>
        </div>
      )}

      {toast && (
        <div key={toast.id} className={`toast toast-${toast.kind}`} role="status">
          <span className="toast-icon">{toast.kind === "ok" ? "✓" : "✕"}</span>
          {toast.message}
        </div>
      )}
    </div>
  );
}
