import { describe, it, expect } from "vitest";
import { computeOutputs, NO_FAULTS, type Faults } from "@/lib/faultLogic";

const f = (p: Partial<Faults>) => ({ ...NO_FAULTS, ...p });

describe("fault logic", () => {
  it("no faults: normal, open, standby, no messages", () => {
    const o = computeOutputs(NO_FAULTS);
    expect(o.normalLights).toBe(true);
    expect(o.backupPower).toBe(false);
    expect(o.generalAlarm).toBe(false);
    expect(Object.values(o.shutters).some(Boolean)).toBe(false);
    expect(o.messages).toEqual([]);
  });
  it("fire closes power room shutter", () => {
    const o = computeOutputs(f({ fire: true }));
    expect(o.shutters.power).toBe(true);
    expect(o.generalAlarm).toBe(false);
    expect(o.messages).toContain("FIRE DETECTED");
  });
  it("power failure: lights off, backup on", () => {
    const o = computeOutputs(f({ power: true }));
    expect(o.normalLights).toBe(false);
    expect(o.backupPower).toBe(true);
    expect(o.emergencyLights).toBe(true);
  });
  it("two faults trigger general alarm and backup", () => {
    const o = computeOutputs(f({ fire: true, pressure: true }));
    expect(o.generalAlarm).toBe(true);
    expect(o.backupPower).toBe(true);
    expect(o.shutters.corridorWest).toBe(true);
    expect(o.fireLeds && o.pressureLeds).toBe(true);
  });
  it("removing one fault keeps shared shutter closed", () => {
    const o = computeOutputs(f({ power: true }));
    expect(o.shutters.power).toBe(true); // fire off, power still requires it
  });
  it("all 32 combinations are deterministic", () => {
    const keys = ["fire", "pressure", "oxygen", "power", "water"] as const;
    for (let i = 0; i < 32; i++) {
      const inp = Object.fromEntries(keys.map((k, b) => [k, !!(i & (1 << b))])) as Faults;
      expect(computeOutputs(inp)).toEqual(computeOutputs(inp));
      expect(computeOutputs(inp).generalAlarm).toBe(computeOutputs(inp).activeCount >= 2);
    }
  });
});
