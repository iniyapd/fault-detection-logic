import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { HabitatScene } from "@/components/habitat/HabitatScene";
import { computeOutputs, FAULT_LABELS, NO_FAULTS, type FaultKey, type Faults } from "@/lib/faultLogic";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Deep-Sea Habitat Fault Management Simulation" },
      { name: "description", content: "Digital logic-based fault management simulation for a deep-sea research habitat." },
      { property: "og:title", content: "Deep-Sea Habitat Fault Management Simulation" },
      { property: "og:description", content: "Interactive 3D habitat map reacting to five fault inputs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Simulation,
});

const KEYS = Object.keys(FAULT_LABELS) as FaultKey[];

function Simulation() {
  const [faults, setFaults] = useState<Faults>(NO_FAULTS);
  const outputs = useMemo(() => computeOutputs(faults), [faults]);
  const [idx, setIdx] = useState(0);
  const msgKey = outputs.messages.join("|");

  useEffect(() => {
    setIdx(0);
    if (outputs.messages.length < 2) return;
    const t = setInterval(() => setIdx((i) => i + 1), 1800);
    return () => clearInterval(t);
  }, [msgKey]);

  const msg = outputs.messages.length ? outputs.messages[idx % outputs.messages.length] : "";

  return (
    <div className="sim-root">
      <main className="sim-map">
        <header className="sim-banner" aria-live="polite">
          {msg ? (
            <span key={msg} className="sim-banner__text">⚠ {msg}</span>
          ) : (
            <span className="sim-banner__title">DIGITAL LOGIC-BASED FAULT MANAGEMENT SYSTEM — DEEP-SEA RESEARCH HABITAT</span>
          )}
        </header>
        <div className="sim-canvas">
          <HabitatScene outputs={outputs} />
        </div>
      </main>
      <aside className="sim-panel">
        <h2 className="sim-panel__head">FAULT INPUTS</h2>
        {KEYS.map((k) => (
          <button
            key={k}
            role="switch"
            aria-checked={faults[k]}
            className="fault-switch"
            data-on={faults[k]}
            onClick={() => setFaults((f) => ({ ...f, [k]: !f[k] }))}
          >
            <span className="fault-switch__label">{FAULT_LABELS[k]}</span>
            <span className="fault-switch__track"><span className="fault-switch__knob" /></span>
            <span className="fault-switch__state">{faults[k] ? "ON" : "OFF"}</span>
          </button>
        ))}
        <button className="reset-btn" onClick={() => setFaults(NO_FAULTS)}>RESET ALL</button>
        <p className="sim-panel__status">BACKUP POWER: {outputs.backupPower ? "ACTIVE" : "STANDBY"}</p>
      </aside>
    </div>
  );
}
