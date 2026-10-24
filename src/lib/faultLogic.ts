// Single source of truth: five binary fault inputs -> derived outputs.
export type FaultKey = "fire" | "pressure" | "oxygen" | "power" | "water";
export type Faults = Record<FaultKey, boolean>;

export const FAULT_LABELS: Record<FaultKey, string> = {
  fire: "FIRE",
  pressure: "PRESSURE LOSS",
  oxygen: "OXYGEN DEPLETION",
  power: "POWER FAILURE",
  water: "WATER LEAKAGE",
};

export const NO_FAULTS: Faults = { fire: false, pressure: false, oxygen: false, power: false, water: false };

export type ShutterId = "power" | "engineering" | "lifeSupport" | "lab" | "corridorWest";

export interface Outputs {
  activeCount: number;
  generalAlarm: boolean;
  backupPower: boolean; // false = standby
  normalLights: boolean;
  emergencyLights: boolean;
  fireLeds: boolean;
  pressureLeds: boolean;
  oxygenLeds: boolean;
  leakLeds: boolean;
  shutters: Record<ShutterId, boolean>; // true = closed
  isolationActive: boolean;
  messages: string[];
}

export function computeOutputs(f: Faults): Outputs {
  const activeCount = Object.values(f).filter(Boolean).length;
  const generalAlarm = activeCount >= 2;
  const powerRoomIsolated = f.fire || f.power;
  const shutters: Record<ShutterId, boolean> = {
    power: powerRoomIsolated,
    engineering: f.pressure,
    lifeSupport: f.oxygen,
    lab: f.water,
    // Power Room and Engineering share the west corridor section.
    corridorWest: powerRoomIsolated && f.pressure,
  };
  const isolationActive = Object.values(shutters).some(Boolean);
  const backupPower = f.power || generalAlarm;

  const messages: string[] = [];
  if (f.fire) messages.push("FIRE DETECTED");
  if (f.pressure) messages.push("PRESSURE LOSS DETECTED");
  if (f.oxygen) messages.push("OXYGEN LEVEL CRITICAL");
  if (backupPower) messages.push("BACKUP POWER ACTIVATED");
  if (f.water) messages.push("WATER LEAK DETECTED");
  if (generalAlarm) messages.push("GENERAL EMERGENCY ALARM");
  if (isolationActive) messages.push("COMPARTMENT ISOLATION ACTIVE");

  return {
    activeCount,
    generalAlarm,
    backupPower,
    normalLights: !f.power,
    emergencyLights: f.power || generalAlarm,
    fireLeds: f.fire,
    pressureLeds: f.pressure,
    oxygenLeds: f.oxygen,
    leakLeds: f.water,
    shutters,
    isolationActive,
    messages,
  };
}
