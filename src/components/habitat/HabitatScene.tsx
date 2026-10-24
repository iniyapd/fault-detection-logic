import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, OrthographicCamera } from "@react-three/drei";
import * as THREE from "three";
import type { Outputs, ShutterId } from "@/lib/faultLogic";

const ROOM_W = 5.5;
const ROOM_D = 6;
const COR = 2.6;
const WALL_H = 1.2;
const WALL_T = 0.3;
const DOOR = 1.5;
const COLS = [-8.25, -2.75, 2.75, 8.25] as const;
const TOP_Z = -(COR / 2 + ROOM_D / 2);
const BOT_Z = COR / 2 + ROOM_D / 2;
const HALF_W = ROOM_W * 2;
const HALF_D = COR / 2 + ROOM_D;

type RoomId = "lab" | "control" | "medical" | "living" | "power" | "engineering" | "lifeSupport" | "storage";
interface RoomDef { id: RoomId; name: string; x: number; z: number; tint: string; top: boolean; shutter?: ShutterId }
const ROOMS: RoomDef[] = [
  { id: "lab", name: "LABORATORY", x: COLS[0], z: TOP_Z, tint: "#6fb3d9", top: true, shutter: "lab" },
  { id: "control", name: "CONTROL ROOM", x: COLS[1], z: TOP_Z, tint: "#7fd1c0", top: true },
  { id: "medical", name: "MEDICAL BAY", x: COLS[2], z: TOP_Z, tint: "#e9eef2", top: true },
  { id: "living", name: "LIVING QUARTERS", x: COLS[3], z: TOP_Z, tint: "#e8c98a", top: true },
  { id: "power", name: "POWER ROOM", x: COLS[0], z: BOT_Z, tint: "#e6d36a", top: false, shutter: "power" },
  { id: "engineering", name: "ENGINEERING", x: COLS[1], z: BOT_Z, tint: "#d99a6a", top: false, shutter: "engineering" },
  { id: "lifeSupport", name: "LIFE SUPPORT", x: COLS[2], z: BOT_Z, tint: "#8fd98f", top: false, shutter: "lifeSupport" },
  { id: "storage", name: "STORAGE", x: COLS[3], z: BOT_Z, tint: "#b8a48c", top: false },
];

function useFloorTexture(repeatX: number, repeatY: number) {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = "#c9d2db";
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#b9c3cd";
    g.fillRect(6, 6, 116, 116);
    g.strokeStyle = "#7d8a97";
    g.lineWidth = 4;
    g.strokeRect(2, 2, 124, 124);
    g.fillStyle = "#8c98a4";
    for (const [x = 0, y = 0] of [[14, 14], [114, 14], [14, 114], [114, 114]]) {
      g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [repeatX, repeatY]);
}

function Box({ p, s, c, m = 0.4, r = 0.6, e }: { p: [number, number, number]; s: [number, number, number]; c: string; m?: number; r?: number; e?: string | undefined }) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} metalness={m} roughness={r} emissive={e ?? "#000"} emissiveIntensity={e ? 0.8 : 0} />
    </mesh>
  );
}

function Cyl({ p, r, h, c }: { p: [number, number, number]; r: number; h: number; c: string }) {
  return (
    <mesh position={p} castShadow>
      <cylinderGeometry args={[r, r, h, 20]} />
      <meshStandardMaterial color={c} metalness={0.6} roughness={0.35} />
    </mesh>
  );
}

/** Blinking emissive LED with an optional real point light. */
function Led({ p, color, on, blink = 0, light = false, size = 0.18 }: { p: [number, number, number]; color: string; on: boolean; blink?: number; light?: boolean; size?: number }) {
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const pl = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    const k = !on ? 0 : blink ? 0.25 + 0.75 * (Math.sin(clock.elapsedTime * blink * Math.PI * 2) > 0 ? 1 : 0.15) : 1;
    if (mat.current) mat.current.emissiveIntensity = on ? 0.2 + 3 * k : 0;
    if (pl.current) pl.current.intensity = 6 * k;
  });
  return (
    <group position={p}>
      <mesh>
        <sphereGeometry args={[size, 12, 12]} />
        <meshStandardMaterial ref={mat} color={on ? color : "#2a2f36"} emissive={color} toneMapped={false} />
      </mesh>
      {light && <pointLight ref={pl} color={color} distance={4.5} decay={1.5} position={[0, 0.4, 0]} />}
    </group>
  );
}

function Shutter({ p, rotY = 0, closed, width = DOOR }: { p: [number, number, number]; rotY?: number; closed: boolean; width?: number }) {
  const g = useRef<THREE.Group>(null);
  const s = useRef(closed ? 1 : 0.06);
  useFrame((_, d) => {
    const target = closed ? 1 : 0.06;
    s.current += (target - s.current) * (1 - Math.exp(-4 * Math.min(d, 0.05)));
    if (g.current) {
      g.current.scale.y = s.current;
    }
  });
  return (
    <group position={p} rotation-y={rotY}>
      {/* header housing */}
      <Box p={[0, WALL_H + 0.08, 0]} s={[width + 0.3, 0.16, WALL_T + 0.1]} c="#3e5a78" m={0.8} r={0.3} />
      <group ref={g} position={[0, WALL_H, 0]}>
        <group position={[0, -WALL_H / 2, 0]}>
          <Box p={[0, 0, 0]} s={[width, WALL_H, 0.14]} c="#6f8aa6" m={0.85} r={0.3} />
          <Box p={[0, WALL_H / 2 - 0.06, 0.08]} s={[width, 0.1, 0.03]} c="#2d4560" />
          <Box p={[0, -WALL_H / 2 + 0.08, 0.08]} s={[width, 0.12, 0.03]} c="#e0a92a" e={closed ? "#e0a92a" : undefined} />
          <Box p={[0, 0, 0.08]} s={[width, 0.05, 0.03]} c="#2d4560" />
        </group>
      </group>
    </group>
  );
}

function Wall({ p, s }: { p: [number, number, number]; s: [number, number, number] }) {
  return (
    <group>
      <Box p={[p[0], p[1], p[2]]} s={s} c="#56708c" m={0.6} r={0.45} />
      {/* top cap trim */}
      <Box p={[p[0], p[1] + s[1] / 2 + 0.03, p[2]]} s={[s[0] + 0.04, 0.06, s[2] + 0.04]} c="#9fb6cc" m={0.8} r={0.3} />
    </group>
  );
}

function RoomShell({ r }: { r: RoomDef }) {
  const y = WALL_H / 2;
  const backZ = r.z + (r.top ? -ROOM_D / 2 : ROOM_D / 2);
  const frontZ = r.z + (r.top ? ROOM_D / 2 : -ROOM_D / 2);
  const seg = (ROOM_W - DOOR) / 2;
  return (
    <group>
      <Wall p={[r.x, y, backZ]} s={[ROOM_W, WALL_H, WALL_T]} />
      <Wall p={[r.x - ROOM_W / 2, y, r.z]} s={[WALL_T, WALL_H, ROOM_D]} />
      <Wall p={[r.x + ROOM_W / 2, y, r.z]} s={[WALL_T, WALL_H, ROOM_D]} />
      <Wall p={[r.x - DOOR / 2 - seg / 2, y, frontZ]} s={[seg, WALL_H, WALL_T]} />
      <Wall p={[r.x + DOOR / 2 + seg / 2, y, frontZ]} s={[seg, WALL_H, WALL_T]} />
    </group>
  );
}

function RoomFloor({ r, tex }: { r: RoomDef; tex: THREE.Texture }) {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[r.x, 0.02, r.z]} receiveShadow>
        <planeGeometry args={[ROOM_W - WALL_T, ROOM_D - WALL_T]} />
        <meshStandardMaterial map={tex} color={r.tint} metalness={0.2} roughness={0.7} />
      </mesh>
      {/* inner border strip */}
      <mesh rotation-x={-Math.PI / 2} position={[r.x, 0.015, r.z]}>
        <planeGeometry args={[ROOM_W, ROOM_D]} />
        <meshStandardMaterial color="#34506d" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  );
}

function Label({ r, alert }: { r: RoomDef; alert: boolean }) {
  const lz = r.z + (r.top ? -ROOM_D / 2 + 0.75 : ROOM_D / 2 - 0.75);
  return (
    <Html position={[r.x, 1.4, lz]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
      <div className={alert ? "room-label room-label--alert" : "room-label"}>{r.name}</div>
    </Html>
  );
}

function Furniture({ id, x, z, top }: { id: RoomId; x: number; z: number; top: boolean }) {
  const s = top ? 1 : -1; // + towards corridor
  const items: ReactNode[] = [];
  switch (id) {
    case "control":
      items.push(
        <Box key="a" p={[x, 0.4, z - s * 0.6]} s={[3.4, 0.8, 0.9]} c="#3b4b5c" />,
        <Box key="b" p={[x, 0.95, z - s * 0.85]} s={[3, 0.5, 0.1]} c="#163040" e="#2ec4b6" />,
        <Cyl key="c" p={[x, 0.3, z + s * 0.5]} r={0.35} h={0.6} c="#2b3a48" />,
      );
      break;
    case "lab":
      items.push(
        <Box key="a" p={[x - 1.4, 0.45, z]} s={[1, 0.9, 3.4]} c="#e8eef3" m={0.2} />,
        <Box key="b" p={[x + 1.4, 0.45, z]} s={[1, 0.9, 3.4]} c="#e8eef3" m={0.2} />,
        <Cyl key="c" p={[x - 1.4, 1.1, z - 0.8]} r={0.15} h={0.4} c="#4fa3d1" />,
        <Cyl key="d" p={[x + 1.4, 1.1, z + 0.6]} r={0.2} h={0.3} c="#8fd0e8" />,
        <Box key="e" p={[x + 1.4, 1.05, z - 0.8]} s={[0.6, 0.3, 0.5]} c="#2f3e4d" />,
      );
      break;
    case "medical":
      items.push(
        <Box key="a" p={[x - 0.8, 0.35, z]} s={[1.2, 0.7, 2.4]} c="#f4f6f8" m={0.1} />,
        <Box key="b" p={[x - 0.8, 0.75, z - s * 0.9]} s={[1, 0.15, 0.5]} c="#9cc9e8" m={0.1} />,
        <Box key="c" p={[x + 1.6, 0.7, z - s * 1.4]} s={[1, 1.4, 0.8]} c="#dfe7ee" m={0.2} />,
        <Box key="d" p={[x + 1.6, 1.42, z - s * 1.4]} s={[0.4, 0.04, 0.12]} c="#d63b3b" e="#d63b3b" />,
      );
      break;
    case "living":
      for (const dx of [-1.5, 0.2]) items.push(
        <Box key={"b" + dx} p={[x + dx, 0.3, z - s * 0.7]} s={[1.2, 0.6, 2.2]} c="#6b7f95" />,
        <Box key={"p" + dx} p={[x + dx, 0.65, z - s * 1.5]} s={[1, 0.15, 0.5]} c="#f0e6d2" />,
      );
      for (let i = 0; i < 3; i++) items.push(<Box key={"l" + i} p={[x + 2.1, 0.75, z - 1.3 + i * 0.75]} s={[0.6, 1.5, 0.65]} c="#8a98a8" m={0.7} />);
      break;
    case "power":
      items.push(
        <Box key="a" p={[x, 0.6, z - s * 0.4]} s={[2.8, 1.2, 1.8]} c="#4a5866" m={0.7} />,
        <Box key="b" p={[x, 1.25, z - s * 0.4]} s={[2.2, 0.1, 1.2]} c="#e0c341" e="#a88f20" />,
        <Cyl key="c" p={[x - 1.9, 0.6, z + s * 1.2]} r={0.4} h={1.2} c="#7a8896" />,
        <Cyl key="d" p={[x + 1.9, 0.6, z + s * 1.2]} r={0.4} h={1.2} c="#7a8896" />,
      );
      break;
    case "engineering":
      items.push(
        <Box key="a" p={[x - 1, 0.5, z]} s={[1.6, 1, 1.6]} c="#5c6670" m={0.7} />,
        <Cyl key="g" p={[x - 1, 1.05, z]} r={0.5} h={0.12} c="#c48a3c" />,
        <Box key="b" p={[x + 1.4, 0.5, z + s * 0.8]} s={[1.2, 1, 1.2]} c="#5c6670" m={0.7} />,
      );
      for (const dz of [-1.8, -1.4]) items.push(
        <mesh key={"pipe" + dz} position={[x, 0.9, z + dz * s * -1]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.1, 0.1, ROOM_W - 0.6, 12]} />
          <meshStandardMaterial color="#b0703a" metalness={0.8} roughness={0.3} />
        </mesh>,
      );
      break;
    case "lifeSupport":
      for (let i = 0; i < 4; i++) items.push(<Cyl key={"t" + i} p={[x - 1.8 + i * 1.2, 0.7, z + s * 1.4 * -1 + 0]} r={0.38} h={1.4} c="#d8e6ee" />);
      items.push(<Box key="u" p={[x, 0.5, z + s * 0.9]} s={[2.6, 1, 0.9]} c="#4d6a5a" m={0.6} />);
      break;
    case "storage":
      [[-1.6, -1.2], [-0.6, -1.2], [-1.6, -0.2], [1.2, 0.8], [1.9, -0.6], [0.4, 1.4]].forEach(([dx = 0, dz = 0], i) =>
        items.push(<Box key={"c" + i} p={[x + dx, 0.4, z + dz]} s={[0.85, 0.8, 0.85]} c={i % 2 ? "#a9814f" : "#8a6a42"} m={0.1} r={0.8} />),
      );
      items.push(<Cyl key="bar" p={[x + 1.8, 0.5, z + 2]} r={0.35} h={1} c="#3d6f8f" />);
      break;
  }
  return <>{items}</>;
}

function WaterPatch({ x, z, on }: { x: number; z: number; on: boolean }) {
  const m = useRef<THREE.Mesh>(null);
  const s = useRef(0);
  useFrame(({ clock }, d) => {
    s.current += ((on ? 1 : 0) - s.current) * (1 - Math.exp(-2 * Math.min(d, 0.05)));
    if (m.current) {
      const w = s.current * (1 + 0.08 * Math.sin(clock.elapsedTime * 3));
      m.current.scale.set(w + 0.001, w + 0.001, 1);
      m.current.visible = s.current > 0.01;
    }
  });
  return (
    <mesh ref={m} rotation-x={-Math.PI / 2} position={[x, 0.05, z]}>
      <circleGeometry args={[1.3, 32]} />
      <meshStandardMaterial color="#3aa0ff" transparent opacity={0.6} emissive="#1d6fd6" emissiveIntensity={0.6} metalness={0.2} roughness={0.1} />
    </mesh>
  );
}

function CeilingLight({ x, z, on }: { x: number; z: number; on: boolean }) {
  return (
    <group>
      <pointLight position={[x, 3.2, z]} intensity={on ? 14 : 0} distance={7} decay={1.4} color="#fff6e6" />
      <Box p={[x, WALL_H + 0.02, z]} s={[1.6, 0.04, 0.25]} c="#dfe7ee" e={on ? "#fff6e6" : undefined} />
    </group>
  );
}

function CameraFit() {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.OrthographicCamera;
    cam.zoom = Math.min(size.width / 25, size.height / 19);
    cam.lookAt(0, 0, 0.6);
    cam.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

function Habitat({ o }: { o: Outputs }) {
  const totalW = HALF_W * 2 + 1.2;
  const totalD = HALF_D * 2 + 1.2;
  const baseTex = useFloorTexture(totalW, totalD);
  const roomTex = useFloorTexture(ROOM_W - WALL_T, ROOM_D - WALL_T);
  const corTex = useFloorTexture(HALF_W * 2, COR);
  const ambient = o.normalLights ? 0.9 : 0.45;

  const doorZ = (r: RoomDef) => r.z + (r.top ? ROOM_D / 2 : -ROOM_D / 2);
  const roomAlert = (id: RoomId) =>
    (id === "power" && (o.fireLeds || o.shutters.power)) ||
    (id === "engineering" && o.pressureLeds) ||
    ((id === "lifeSupport" || id === "living") && o.oxygenLeds) ||
    (id === "lab" && o.leakLeds);

  return (
    <>
      <ambientLight intensity={ambient} color={o.normalLights ? "#ffffff" : "#c9b8ff"} />
      <hemisphereLight intensity={o.normalLights ? 0.8 : 0.4} color="#dfeaff" groundColor="#3a4a5a" />
      <directionalLight position={[8, 20, 10]} intensity={o.normalLights ? 1.4 : 0.35} castShadow shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={12} shadow-camera-bottom={-12} />

      {/* base deck with grid panels */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[totalW + 6, totalD + 6]} />
        <meshStandardMaterial map={useFloorTexture(totalW + 6, totalD + 6)} color="#6b7a8a" metalness={0.3} roughness={0.7} />
      </mesh>
      {/* layered hull borders */}
      <Box p={[0, -0.01, 0]} s={[totalW + 1.2, 0.02, totalD + 1.2]} c="#2c4460" m={0.7} r={0.4} />
      <Box p={[0, 0, 0]} s={[totalW + 0.6, 0.02, totalD + 0.6]} c="#4f7399" m={0.7} r={0.4} />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.012, 0]} receiveShadow>
        <planeGeometry args={[totalW, totalD]} />
        <meshStandardMaterial map={baseTex} color="#9aa6b2" metalness={0.3} roughness={0.7} />
      </mesh>
      {/* outer hull wall */}
      <Wall p={[0, WALL_H / 2, -totalD / 2]} s={[totalW + 0.5, WALL_H, 0.5]} />
      <Wall p={[0, WALL_H / 2, totalD / 2]} s={[totalW + 0.5, WALL_H, 0.5]} />
      <Wall p={[-totalW / 2, WALL_H / 2, 0]} s={[0.5, WALL_H, totalD]} />
      <Wall p={[totalW / 2, WALL_H / 2, 0]} s={[0.5, WALL_H, totalD]} />

      {/* corridor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 0]} receiveShadow>
        <planeGeometry args={[HALF_W * 2, COR - 0.3]} />
        <meshStandardMaterial map={corTex} color="#b4c2d0" metalness={0.3} roughness={0.6} />
      </mesh>
      {[-1, 1].map((sg) => (
        <Box key={sg} p={[0, 0.035, sg * (COR / 2 - 0.12)]} s={[HALF_W * 2, 0.02, 0.18]} c="#3d6189" m={0.8} r={0.3} />
      ))}
      <Box p={[0, 0.04, 0]} s={[HALF_W * 2, 0.02, 0.08]} c="#e0b23a" m={0.3} />
      {/* structural strips */}
      {[-5.5, 0, 5.5].map((x) => (
        <Box key={x} p={[x, 0.04, 0]} s={[0.25, 0.02, COR - 0.3]} c="#3a4c5e" m={0.7} />
      ))}

      {ROOMS.map((r) => (
        <group key={r.id}>
          <RoomFloor r={r} tex={roomTex} />
          <RoomShell r={r} />
          <Furniture id={r.id} x={r.x} z={r.z} top={r.top} />
          <CeilingLight x={r.x} z={r.z} on={o.normalLights} />
          <Label r={r} alert={roomAlert(r.id)} />
          {/* status LED: green when room unaffected */}
          <Led p={[r.x + ROOM_W / 2 - 0.45, WALL_H + 0.1, doorZ(r)]} color={roomAlert(r.id) ? "#ff3030" : "#2ee6a0"} on blink={roomAlert(r.id) ? 2 : 0} size={0.16} />
          {r.shutter && <Shutter p={[r.x, 0, doorZ(r)]} closed={o.shutters[r.shutter]} />}
        </group>
      ))}

      {/* corridor shutter between Power/Engineering block and the rest */}
      <Shutter p={[0, 0, 0]} rotY={Math.PI / 2} closed={o.shutters.corridorWest} width={COR - 0.3} />

      {/* FIRE: power room + adjacent corridor */}
      {[[-1.8, -1.6], [1.8, -1.6], [-1.8, 1.6], [1.8, 1.6]].map(([dx = 0, dz = 0], i) => (
        <Led key={"f" + i} p={[COLS[0] + dx, 0.9, BOT_Z + dz]} color="#ff2a1a" on={o.fireLeds} blink={2.5} light={i < 2} size={0.22} />
      ))}
      {[-10, -7.5, -5].map((x, i) => (
        <Led key={"fc" + i} p={[x, 0.3, 0.9]} color="#ff2a1a" on={o.fireLeds} blink={2.5} light={i === 1} size={0.2} />
      ))}

      {/* PRESSURE: engineering amber + red */}
      {[[-2, -2.2, "#ffaa1a"], [2, -2.2, "#ff3b2a"], [-2, 2.2, "#ff3b2a"], [2, 2.2, "#ffaa1a"]].map(([dx = 0, dz = 0, c], i) => (
        <Led key={"p" + i} p={[COLS[1] + (dx as number), 1.0, BOT_Z + (dz as number)]} color={c as string} on={o.pressureLeds} blink={1.6} light={i === 0 || i === 3} size={0.22} />
      ))}

      {/* OXYGEN: life support + living quarters */}
      {[[COLS[2], BOT_Z], [COLS[3], TOP_Z]].flatMap(([x = 0, z = 0], j) =>
        [[-2, 0], [2, 0]].map(([dx = 0], i) => (
          <Led key={"o" + j + i} p={[x + dx, 1.0, z + (j ? 1.2 : -0.2)]} color="#ffb020" on={o.oxygenLeds} blink={1.2} light={i === 0} size={0.22} />
        )),
      )}

      {/* WATER: laboratory */}
      {[-2.1, 0, 2.1].map((dz, i) => (
        <Led key={"w" + i} p={[COLS[0] + (i === 1 ? 0 : -2.3), 1.0, TOP_Z + dz]} color="#2a8cff" on={o.leakLeds} blink={1.4} light={i === 1} size={0.22} />
      ))}
      <WaterPatch x={COLS[0]} z={TOP_Z + 1.2} on={o.leakLeds} />

      {/* EMERGENCY lighting strips along corridor (power failure / general alarm) */}
      {[-9, -3, 3, 9].map((x, i) => (
        <Led key={"e" + i} p={[x, 0.25, -0.9]} color={o.generalAlarm ? "#ff2a1a" : "#ffd27a"} on={o.emergencyLights} blink={o.generalAlarm ? 1 : 0} light size={0.2} />
      ))}
      {ROOMS.map((r) => (
        <pointLight key={"em" + r.id} position={[r.x, 2.5, r.z]} intensity={o.emergencyLights ? 4 : 0} distance={6} color="#ffd9a0" />
      ))}
      {/* general alarm beacons on hull corners */}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx = 0, sz = 0], i) => (
        <Led key={"g" + i} p={[sx * (totalW / 2), WALL_H + 0.3, sz * (totalD / 2)]} color="#ff1a1a" on={o.generalAlarm} blink={1} size={0.32} />
      ))}
    </>
  );
}

export function HabitatScene({ outputs }: { outputs: Outputs }) {
  return (
    <Canvas shadows dpr={[1, 2]} gl={{ antialias: true }}>
      <color attach="background" args={["#2b3743"]} />
      <OrthographicCamera makeDefault position={[0, 30, 13]} near={0.1} far={100} zoom={40} />
      <CameraFit />
      <Habitat o={outputs} />
    </Canvas>
  );
}
