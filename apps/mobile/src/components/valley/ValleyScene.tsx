import React, { MutableRefObject, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Group, Mesh, MeshStandardMaterial, PointLight } from 'three';
import type {
  DecorationId,
  PlacedValleyProp,
  Season,
  SpiritAccessoryId,
  SpiritColorId,
  TimeOfDay,
  ValleyObject,
  ValleyPropId,
} from '@kac/shared';
import { useFrame, useThree } from './r3f';
import { MountainSpirit } from './MountainSpirit';
import { CustomValleyProps, Decorations } from './Decorations';
import { paletteFor, SpiritMood, ValleyPalette } from './palette';

export type ValleyViewMode = 'world' | 'chat' | 'talk';

export interface ValleySceneProps {
  season: Season;
  time: TimeOfDay;
  newroz: boolean;
  mood: SpiritMood;
  accessory?: SpiritAccessoryId;
  spiritColor?: SpiritColorId;
  mode?: ValleyViewMode;
  objects: ValleyObject[];
  /** Earned decorations to place in the valley. */
  decorations?: DecorationId[];
  /** Custom shop props placed by the user. */
  placedProps?: PlacedValleyProp[];
  /** Target rotation of the valley around its centre, in radians (set by dragging). */
  rotation: MutableRefObject<number>;
  /** Target vertical tilt offset, in radians. */
  pitch?: MutableRefObject<number>;
  /** Target zoom multiplier (0.7..1.45, default 1). */
  zoom?: MutableRefObject<number>;
  /** Optional world coordinates to glance toward when inspecting a memory object. */
  focusTarget?: [number, number, number] | null;
  onSpiritPress?: () => void;
  onObjectPress?: (memoryId: string) => void;
  onDecorationPress?: (id: DecorationId) => void;
  onPropPress?: (id: ValleyPropId) => void;
  spiritPulseTick?: number;
  /** Goes up when the user returns after a long time: the lanterns light again one by one. */
  relightTick?: number;
  vitality?: number;
  storyChapters?: number;
  getVoiceLevel?: () => number;
}

type Press = (e: { stopPropagation: () => void }) => void;
const pressHandler = (fn?: () => void): Press | undefined =>
  fn
    ? (e) => {
        e.stopPropagation();
        fn();
      }
    : undefined;

const SUN: Record<TimeOfDay, [number, number, number]> = {
  dawn: [7, 3.2, 3],
  day: [3, 10, 5],
  dusk: [-7, 3.0, 3],
  night: [-3.5, 7, 4],
};

const MOUNTAINS_NEAR: Array<{ x: number; z: number; r: number; h: number }> = [
  { x: -4.6, z: -4.2, r: 2.1, h: 3.3 },
  { x: -1.9, z: -5.1, r: 2.5, h: 4.5 },
  { x: 1.1, z: -4.8, r: 2.3, h: 3.9 },
  { x: 3.8, z: -4.3, r: 2.2, h: 3.3 },
  { x: 5.8, z: -3.2, r: 1.8, h: 2.5 },
  { x: -5.9, z: -2.8, r: 1.7, h: 2.4 },
];

const MOUNTAINS_FAR: Array<{ x: number; z: number; r: number; h: number }> = [
  { x: -7.5, z: -7.8, r: 3.5, h: 5.4 },
  { x: -3.4, z: -8.6, r: 4.0, h: 6.2 },
  { x: 1.5, z: -8.5, r: 3.8, h: 5.8 },
  { x: 6.2, z: -7.9, r: 3.4, h: 5.0 },
];

const BACK_TREES: Array<[number, number, number]> = [
  [-4.4, -1.6, 0.9],
  [-4.6, -2.2, 1.1],
  [4.3, -1.4, 1.0],
  [4.6, -2.2, 0.85],
  [-0.9, -3.1, 0.92],
  [-5.1, -0.3, 0.8],
  [5.0, -0.2, 0.82],
];

const RIVER_ROCKS: Array<[number, number, number]> = [
  [-3.8, -0.68, 0.85],
  [-2.1, -1.32, 0.7],
  [-1.0, -0.64, 0.9],
  [1.1, -1.34, 0.8],
  [2.5, -0.68, 0.75],
  [4.1, -1.28, 0.95],
];

const VIEW_HALF_WIDTH = 2.65;
const FOV = 42;

// Pre-allocated math helpers (zero GC inside useFrame)
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _lookCurrent = new THREE.Vector3(0, 0.75, 1.1);
const _lookInitialized = { value: false };

function CameraRig({
  mode,
  pitch,
  zoom,
  focusTarget,
}: {
  mode: ValleyViewMode;
  pitch?: MutableRefObject<number>;
  zoom?: MutableRefObject<number>;
  focusTarget?: [number, number, number] | null;
}) {
  const camera = useThree((s) => s.camera);
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));

  useEffect(() => {
    if ('fov' in camera) {
      camera.fov = FOV;
      camera.updateProjectionMatrix();
    }
    if (!_lookInitialized.value) {
      const halfTan = Math.tan(((FOV / 2) * Math.PI) / 180);
      const baseDist = Math.min(13.5, Math.max(6.4, VIEW_HALF_WIDTH / (halfTan * aspect)));
      camera.position.set(0, baseDist * 0.3, baseDist + 1.1);
      _lookCurrent.set(0, 0.75, 1.1);
      camera.lookAt(_lookCurrent);
      _lookInitialized.value = true;
    }
  }, [camera, aspect]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const k = 1 - Math.exp(-5.5 * dt);
    const halfTan = Math.tan(((FOV / 2) * Math.PI) / 180);
    const baseDist = Math.min(13.5, Math.max(6.4, VIEW_HALF_WIDTH / (halfTan * aspect)));
    const zMul = zoom ? THREE.MathUtils.clamp(zoom.current, 0.72, 1.4) : 1;
    const pitchOff = pitch ? THREE.MathUtils.clamp(pitch.current, -0.35, 0.45) : 0;

    if (mode === 'talk') {
      _camGoal.set(0, 1.38, 3.65);
      _lookGoal.set(0, 0.72, 1.2);
    } else if (mode === 'chat') {
      // Frame Hawrê in the upper portion of the viewport above the chat sheet
      const chatDist = Math.min(6.4, Math.max(4.6, baseDist * 0.62));
      _camGoal.set(0, 1.75 + pitchOff * 1.1, chatDist + 0.55);
      _lookGoal.set(0, 0.12, 1.2);
    } else if (focusTarget) {
      _camGoal.set(focusTarget[0] * 0.55, 2.2 + pitchOff * 1.4, focusTarget[2] + 4.3);
      _lookGoal.set(focusTarget[0], focusTarget[1] + 0.35, focusTarget[2]);
    } else {
      const d = baseDist * zMul;
      _camGoal.set(0, d * (0.31 + pitchOff * 0.45), d + 1.1);
      _lookGoal.set(0, 0.68, 1.05);
    }

    camera.position.lerp(_camGoal, k);
    _lookCurrent.lerp(_lookGoal, k);
    camera.lookAt(_lookCurrent);
  });

  return null;
}

function starPositions(count: number): Float32Array {
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = (i * 2.399963) % (Math.PI * 2);
    const h = 0.25 + ((i * 0.618034) % 1) * 0.7;
    const r = 26;
    out[i * 3] = Math.cos(a) * r * Math.sqrt(1 - h * h);
    out[i * 3 + 1] = h * r;
    out[i * 3 + 2] = Math.sin(a) * r * Math.sqrt(1 - h * h) - 6;
  }
  return out;
}

function AmbientParticles({ season, fireflies }: { season: Season; fireflies: boolean }) {
  const count = fireflies ? 34 : season === 'spring' || season === 'autumn' || season === 'winter' ? 28 : 0;
  const pointsRef = useRef<THREE.Points>(null);

  const { initial, seeds } = useMemo(() => {
    const pos = new Float32Array(Math.max(1, count) * 3);
    const s = new Float32Array(Math.max(1, count) * 3);
    for (let i = 0; i < count; i++) {
      const a = (i * 2.399963) % (Math.PI * 2);
      const rad = 1.1 + ((i * 0.618034) % 1) * 3.8;
      pos[i * 3] = Math.cos(a) * rad;
      pos[i * 3 + 1] = 0.4 + ((i * 0.3819) % 1) * 2.4;
      pos[i * 3 + 2] = Math.sin(a) * rad * 0.75;
      s[i * 3] = a;
      s[i * 3 + 1] = pos[i * 3 + 1];
      s[i * 3 + 2] = 0.5 + (i % 5) * 0.15;
    }
    return { initial: pos, seeds: s };
  }, [count]);

  useFrame(({ clock }) => {
    if (!pointsRef.current || count === 0) return;
    const attr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const t = clock.getElapsedTime();
    for (let i = 0; i < count; i++) {
      const phase = seeds[i * 3];
      const baseY = seeds[i * 3 + 1];
      const speed = seeds[i * 3 + 2];
      if (fireflies) {
        arr[i * 3] += Math.sin(t * speed + phase) * 0.0025;
        arr[i * 3 + 1] = baseY + Math.sin(t * 1.4 * speed + phase) * 0.22;
        arr[i * 3 + 2] += Math.cos(t * 0.9 * speed + phase) * 0.002;
      } else {
        // Falling blossoms / autumn leaves / snow
        const fall = ((baseY - t * 0.28 * speed) % 2.8 + 2.8) % 2.8 + 0.1;
        arr[i * 3 + 1] = fall;
        arr[i * 3] += Math.sin(t * 1.2 + phase) * 0.003;
      }
    }
    attr.needsUpdate = true;
  });

  if (count === 0) return null;
  const color = fireflies
    ? '#FFE488'
    : season === 'spring'
      ? '#F7C2D2'
      : season === 'autumn'
        ? '#E6923A'
        : '#F4F8FB';

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[initial, 3]} />
      </bufferGeometry>
      <pointsMaterial color={color} size={fireflies ? 0.085 : 0.07} transparent opacity={0.85} sizeAttenuation />
    </points>
  );
}

const CLOUD_POSITIONS: Array<[number, number, number, number]> = [
  [-7.2, 5.1, -12.5, 1.0],
  [-2.8, 5.8, -14.0, 0.72],
  [3.8, 5.2, -13.2, 0.92],
  [7.1, 6.0, -15.0, 0.68],
];

function ValleyClouds({ tint }: { tint: string }) {
  const cloudRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (!cloudRef.current) return;
    const t = clock.getElapsedTime();
    cloudRef.current.children.forEach((cloud, i) => {
      const baseX = CLOUD_POSITIONS[i][0];
      cloud.position.x = baseX + Math.sin(t * 0.035 + i * 1.7) * 0.34;
      cloud.position.y = CLOUD_POSITIONS[i][1] + Math.sin(t * 0.12 + i) * 0.035;
    });
  });

  return (
    <group ref={cloudRef}>
      {CLOUD_POSITIONS.map(([x, y, z, scale], i) => (
        <group key={i} position={[x, y, z]} scale={scale}>
          {[
            [-0.32, 0, 0, 0.48],
            [0, 0.12, 0, 0.62],
            [0.38, 0.02, 0, 0.42],
          ].map(([cx, cy, cz, size], j) => (
            <mesh key={j} position={[cx, cy, cz]}>
              <sphereGeometry args={[size, 10, 8]} />
              <meshBasicMaterial color={tint} transparent opacity={0.2} depthWrite={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

const GRASS_PATCHES: Array<[number, number, number]> = [
  [-3.15, 0.04, 2.25],
  [-2.65, 0.04, 3.05],
  [3.05, 0.04, 2.35],
  [2.62, 0.04, 3.0],
  [-3.55, 0.04, 0.85],
  [3.5, 0.04, 0.9],
];

function ValleyGrass({ p }: { p: ValleyPalette }) {
  const grassRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (!grassRef.current) return;
    const t = clock.getElapsedTime();
    grassRef.current.children.forEach((patch, i) => {
      patch.rotation.z = Math.sin(t * 0.75 + i * 1.4) * 0.035;
    });
  });

  return (
    <group ref={grassRef}>
      {GRASS_PATCHES.map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]}>
          {[-1, 0, 1].map((blade) => (
            <mesh
              key={blade}
              position={[blade * 0.075, 0.13 + (blade === 0 ? 0.035 : 0), 0]}
              rotation={[0, 0, blade * 0.28]}
            >
              <coneGeometry args={[0.045, 0.3, 5]} />
              <meshStandardMaterial color={blade === 0 ? p.foliage : p.foliageSecondary} roughness={0.95} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

const MEADOW_BLOOMS: Array<[number, number, number, number]> = [
  [-4.25, 0.03, 1.45, 0.85],
  [-3.75, 0.03, 2.05, 0.68],
  [4.05, 0.03, 1.55, 0.78],
  [4.42, 0.03, 2.2, 0.92],
];

function MeadowBlooms({ p }: { p: ValleyPalette }) {
  const bloomRef = useRef<Group>(null);
  const petalColor = p.blossoms ? '#F3B8C8' : p.snowCaps ? '#E7EEF3' : '#E9C86F';

  useFrame(({ clock }) => {
    if (!bloomRef.current) return;
    const t = clock.getElapsedTime();
    bloomRef.current.children.forEach((flower, i) => {
      flower.rotation.z = Math.sin(t * 0.8 + i * 1.6) * 0.045;
    });
  });

  return (
    <group ref={bloomRef}>
      {MEADOW_BLOOMS.map(([x, y, z, scale], i) => (
        <group key={i} position={[x, y, z]} scale={scale}>
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.012, 0.018, 0.32, 5]} />
            <meshStandardMaterial color={p.foliageSecondary} roughness={1} />
          </mesh>
          <mesh position={[-0.045, 0.12, 0.015]} rotation={[0, 0, -0.55]}>
            <coneGeometry args={[0.045, 0.13, 5]} />
            <meshStandardMaterial color={p.foliage} roughness={1} />
          </mesh>
          <mesh position={[0.045, 0.2, -0.01]} rotation={[0, 0, 0.55]}>
            <coneGeometry args={[0.04, 0.12, 5]} />
            <meshStandardMaterial color={p.foliage} roughness={1} />
          </mesh>
          {[-1, 0, 1].map((petal) => (
            <mesh key={petal} position={[petal * 0.045, 0.34 + (petal === 0 ? 0.018 : 0), 0.015]}>
              <sphereGeometry args={[0.038, 7, 6]} />
              <meshStandardMaterial color={petalColor} roughness={0.82} />
            </mesh>
          ))}
          <mesh position={[0, 0.35, 0.045]}>
            <sphereGeometry args={[0.022, 7, 6]} />
            <meshStandardMaterial color="#D99A45" roughness={0.72} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Mountains({ p }: { p: ValleyPalette }) {
  return (
    <group>
      {MOUNTAINS_FAR.map((m, i) => (
        <group key={`far-${i}`} position={[m.x, -0.1, m.z]}>
          <mesh position={[0, m.h / 2, 0]}>
            <coneGeometry args={[m.r, m.h, 18]} />
            <meshStandardMaterial color={p.mountainFar} roughness={1} />
          </mesh>
          {p.snowCaps && (
            <mesh position={[0, m.h * 0.84, 0]}>
              <coneGeometry args={[m.r * 0.34, m.h * 0.34, 18]} />
              <meshStandardMaterial color="#EFF4F6" roughness={0.9} />
            </mesh>
          )}
        </group>
      ))}
      {MOUNTAINS_NEAR.map((m, i) => (
        <group key={`near-${i}`} position={[m.x, 0, m.z]}>
          <mesh position={[0, m.h / 2, 0]} receiveShadow>
            <coneGeometry args={[m.r, m.h, 16]} />
            <meshStandardMaterial color={p.mountain} roughness={0.98} />
          </mesh>
          {p.snowCaps && (
            <mesh position={[0, m.h * 0.84, 0]}>
              <coneGeometry args={[m.r * 0.33, m.h * 0.33, 16]} />
              <meshStandardMaterial color="#F7F9FA" roughness={0.85} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

/** Terraced hills tucked against the mountains, in soft stacked tiers. */
const TERRACES: Array<{ x: number; z: number; r: number }> = [
  { x: -3.7, z: -3.2, r: 1.1 },
  { x: 3.7, z: -3.2, r: 1.05 },
];

function TerracedHills({ p }: { p: ValleyPalette }) {
  return (
    <group>
      {TERRACES.map((t, i) => (
        <group key={i} position={[t.x, 0, t.z]}>
          {[0, 1, 2].map((tier) => (
            <mesh key={tier} position={[0, 0.11 + tier * 0.22, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[t.r * (1 - tier * 0.3), t.r * (1 - tier * 0.3) + 0.06, 0.22, 32]} />
              <meshStandardMaterial color={tier % 2 === 0 ? p.grassTint : p.ground} roughness={1} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function House({ p, position }: { p: ValleyPalette; position: [number, number, number] }) {
  const glow = p.lightsOn ? 1.45 : 0.05;
  return (
    <group position={position}>
      {/* Stone foundation plinth */}
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[1.68, 0.12, 1.38]} />
        <meshStandardMaterial color="#9C9588" roughness={0.95} />
      </mesh>
      {/* Mud-brick walls */}
      <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.5, 0.94, 1.2]} />
        <meshStandardMaterial color="#E2CFA9" roughness={0.9} />
      </mesh>
      {/* Exposed cedar roof beams (kârîte) */}
      {[-0.5, -0.17, 0.17, 0.5].map((x) => (
        <mesh key={x} position={[x, 1.0, 0]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 1.42, 6]} />
          <meshStandardMaterial color="#6D4B2F" roughness={0.85} />
        </mesh>
      ))}
      {/* Flat earthen roof */}
      <mesh position={[0, 1.07, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.68, 0.1, 1.38]} />
        <meshStandardMaterial color="#9C7A52" roughness={0.92} />
      </mesh>
      {/* Carved timber door + arch lintel */}
      <mesh position={[0.35, 0.39, 0.61]} castShadow>
        <boxGeometry args={[0.32, 0.62, 0.03]} />
        <meshStandardMaterial color="#68472C" roughness={0.82} />
      </mesh>
      <mesh position={[0.35, 0.72, 0.61]}>
        <boxGeometry args={[0.38, 0.06, 0.05]} />
        <meshStandardMaterial color="#8A6442" roughness={0.85} />
      </mesh>
      {/* Glowing window + sill */}
      <mesh position={[-0.34, 0.64, 0.61]}>
        <boxGeometry args={[0.32, 0.28, 0.025]} />
        <meshStandardMaterial
          color={p.lightsOn ? '#FFE08A' : '#8BA4B0'}
          emissive="#F6A83A"
          emissiveIntensity={glow}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[-0.34, 0.49, 0.63]}>
        <boxGeometry args={[0.38, 0.04, 0.06]} />
        <meshStandardMaterial color="#7C5A3B" roughness={0.85} />
      </mesh>
    </group>
  );
}

function TeaHouse({ p, position }: { p: ValleyPalette; position: [number, number, number] }) {
  const glow = p.lightsOn ? 1.55 : 0.05;
  const steamRef = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!steamRef.current) return;
    const t = clock.getElapsedTime();
    steamRef.current.children.forEach((child, i) => {
      const cycle = ((t * 0.55 + i * 0.35) % 1);
      child.position.y = 0.04 + cycle * 0.34;
      const s = 0.7 + cycle * 0.7;
      child.scale.set(s, s, s);
    });
  });

  return (
    <group position={position}>
      {/* Stone patio */}
      <mesh position={[0, 0.04, 0.22]} receiveShadow>
        <boxGeometry args={[1.65, 0.08, 1.75]} />
        <meshStandardMaterial color="#A39B8D" roughness={0.95} />
      </mesh>
      {/* Tea house walls */}
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.32, 0.88, 1.02]} />
        <meshStandardMaterial color="#D9C29A" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.97, 0]} castShadow>
        <boxGeometry args={[1.46, 0.1, 1.16]} />
        <meshStandardMaterial color="#8A6A45" roughness={0.9} />
      </mesh>
      {/* Veranda awning + wooden posts */}
      <mesh position={[0, 0.79, 0.78]} rotation={[0.35, 0, 0]} castShadow>
        <boxGeometry args={[1.36, 0.045, 0.62]} />
        <meshStandardMaterial color="#2F6B5A" roughness={0.82} />
      </mesh>
      {[-0.58, 0.58].map((x) => (
        <mesh key={x} position={[x, 0.39, 0.98]} castShadow>
          <cylinderGeometry args={[0.028, 0.032, 0.7, 6]} />
          <meshStandardMaterial color="#6B4A2E" roughness={0.85} />
        </mesh>
      ))}
      {/* Glowing tea house window */}
      <mesh position={[0, 0.46, 0.52]}>
        <boxGeometry args={[0.72, 0.36, 0.02]} />
        <meshStandardMaterial
          color={p.lightsOn ? '#FFE08A' : '#8BA4B0'}
          emissive="#F6A83A"
          emissiveIntensity={glow}
          roughness={0.3}
        />
      </mesh>
      {/* Woven kilim rug on patio */}
      <mesh position={[0, 0.09, 1.24]} receiveShadow>
        <boxGeometry args={[1.1, 0.02, 0.55]} />
        <meshStandardMaterial color="#B54935" roughness={0.9} />
      </mesh>
      {/* Stools, tea table, teapot & tea glass with rising steam */}
      {[-0.42, 0.42].map((x) => (
        <mesh key={x} position={[x, 0.15, 1.24]} castShadow>
          <cylinderGeometry args={[0.1, 0.1, 0.18, 8]} />
          <meshStandardMaterial color="#6B4A2E" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 0.19, 1.24]} castShadow>
        <cylinderGeometry args={[0.19, 0.19, 0.04, 12]} />
        <meshStandardMaterial color="#B98B57" roughness={0.75} />
      </mesh>
      <mesh position={[-0.06, 0.26, 1.24]} castShadow>
        <sphereGeometry args={[0.05, 10, 8]} />
        <meshStandardMaterial color="#C89E4A" metalness={0.55} roughness={0.35} />
      </mesh>
      <mesh position={[0.06, 0.25, 1.24]}>
        <cylinderGeometry args={[0.03, 0.022, 0.08, 8]} />
        <meshStandardMaterial color="#B53826" transparent opacity={0.85} roughness={0.2} />
      </mesh>
      <group ref={steamRef} position={[0.06, 0.29, 1.24]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[i % 2 === 0 ? 0.01 : -0.01, 0, 0]}>
            <sphereGeometry args={[0.022, 6, 6]} />
            <meshBasicMaterial color="#FFFFFF" transparent opacity={0.38} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** The stream's centre line: a gentle S-curve that crosses z = -1 under the bridge. */
const STREAM_Z = -1.0;
function streamZ(x: number): number {
  return STREAM_Z + 0.32 * Math.sin(x * 0.75);
}

/** A flat ribbon that follows the stream's curve, lying on the ground. */
function streamRibbon(width: number, y: number): THREE.BufferGeometry {
  const steps = 64;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = -6.6 + (13.2 * i) / steps;
    const z = streamZ(x);
    // Offset across the curve so the width stays even where it bends.
    const slope = 0.32 * 0.75 * Math.cos(x * 0.75);
    const len = Math.hypot(1, slope);
    const nx = (-slope / len) * (width / 2);
    const nz = (1 / len) * (width / 2);
    positions.push(x - nx, y, z - nz, x + nx, y, z + nz);
    if (i < steps) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function Stream({ p, season }: { p: ValleyPalette; season: Season }) {
  const glintRef = useRef<Group>(null);
  const bank = useMemo(() => streamRibbon(0.72, 0.008), []);
  const water = useMemo(() => streamRibbon(0.56, 0.02), []);
  useEffect(
    () => () => {
      bank.dispose();
      water.dispose();
    },
    [bank, water],
  );
  useFrame(({ clock }) => {
    if (!glintRef.current || season === 'winter') return;
    const t = clock.getElapsedTime();
    glintRef.current.children.forEach((child, i) => {
      const x = ((t * 0.45 + i * 1.9) % 10) - 5;
      child.position.x = x;
      child.position.z = streamZ(x) + (i % 2 === 0 ? 1 : -1) * 0.1;
    });
  });

  return (
    <group>
      {/* Riverbed bank */}
      <mesh geometry={bank} receiveShadow>
        <meshStandardMaterial color="#7C7768" roughness={0.95} />
      </mesh>
      {/* Water surface */}
      <mesh geometry={water} receiveShadow>
        <meshStandardMaterial color={p.water} roughness={0.18} metalness={0.22} />
      </mesh>
      {/* Animated water glints */}
      {season !== 'winter' && (
        <group ref={glintRef} position={[0, 0.028, 0]}>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[i * 2 - 4, 0, (i % 2 === 0 ? 1 : -1) * 0.1]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.35, 0.04]} />
              <meshBasicMaterial color="#FFFFFF" transparent opacity={0.38} depthWrite={false} />
            </mesh>
          ))}
        </group>
      )}
      {/* River rocks */}
      {RIVER_ROCKS.map(([x, z, s], i) => (
        <mesh
          key={i}
          position={[x, 0.04, streamZ(x) + (z - STREAM_Z)]}
          scale={[s * 1.1, s * 0.65, s * 0.9]}
          castShadow
        >
          <sphereGeometry args={[0.12, 16, 12]} />
          <meshStandardMaterial color="#9A9589" roughness={0.92} />
        </mesh>
      ))}
      {/* Arched wooden bridge with handrails */}
      <group position={[0, 0.08, streamZ(0)]} rotation={[0, -Math.atan(0.32 * 0.75), 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.62, 0.06, 0.92]} />
          <meshStandardMaterial color="#8A6A45" roughness={0.85} />
        </mesh>
        {[-0.28, 0.28].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            {[-0.36, 0.36].map((z) => (
              <mesh key={z} position={[0, 0.15, z]} castShadow>
                <boxGeometry args={[0.04, 0.26, 0.04]} />
                <meshStandardMaterial color="#6B4A2E" roughness={0.85} />
              </mesh>
            ))}
            <mesh position={[0, 0.26, 0]} castShadow>
              <boxGeometry args={[0.035, 0.035, 0.78]} />
              <meshStandardMaterial color="#7C5939" roughness={0.85} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/** Canopy puffs as [x, y, z, radius], from the bottom up. */
const CANOPY_PUFFS: Array<[number, number, number, number]> = [
  [0, 0.66, 0, 0.34],
  [0.2, 0.78, 0.08, 0.24],
  [-0.19, 0.8, -0.05, 0.25],
  [0.02, 0.98, 0.02, 0.26],
];
const BLOSSOM_CANOPY = ['#F4B6C8', '#F9D0DC'];

function Tree({
  p,
  x,
  z,
  scale,
  sprout,
  onPress,
}: {
  p: ValleyPalette;
  x: number;
  z: number;
  scale: number;
  sprout?: boolean;
  onPress?: Press;
}) {
  const groupRef = useRef<Group>(null);
  const currentScale = useRef(sprout ? 0.08 : scale);
  // In spring about half the trees are in pink blossom, always the same ones.
  const inBlossom = p.blossoms && Math.abs(Math.sin(x * 12.9898 + z * 78.233)) > 0.45;
  const canopy = inBlossom ? BLOSSOM_CANOPY : [p.foliage, p.foliageSecondary];

  useFrame(({ clock }, delta) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    currentScale.current += (scale - currentScale.current) * Math.min(1, delta * 5);
    groupRef.current.scale.setScalar(currentScale.current);
    groupRef.current.rotation.z = Math.sin(t * 1.1 + x * 1.7) * 0.03;
  });

  return (
    <group ref={groupRef} position={[x, 0, z]} scale={sprout ? 0.08 : scale} onClick={onPress}>
      {/* Trunk + root flare */}
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.1, 0.48, 12]} />
        <meshStandardMaterial color="#8A6448" roughness={0.9} />
      </mesh>
      {/* Plump clay canopy: a few soft puffs */}
      {CANOPY_PUFFS.map(([cx, cy, cz, r], i) => (
        <mesh key={i} position={[cx, cy, cz]} castShadow>
          <sphereGeometry args={[r, 20, 16]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? canopy[0] : canopy[1]}
            roughness={0.85}
          />
        </mesh>
      ))}
      {p.snowCaps && !p.blossoms && (
        <mesh position={[0, 1.15, 0.02]} scale={[1, 0.5, 1]}>
          <sphereGeometry args={[0.23, 20, 12]} />
          <meshStandardMaterial color="#F7F9FA" roughness={0.85} />
        </mesh>
      )}
    </group>
  );
}

/** Cairn pebbles from the bottom up: [y, radius, squash, colour]. */
const CAIRN: Array<[number, number, number, string]> = [
  [0.05, 0.17, 0.55, '#D9C7A8'],
  [0.15, 0.13, 0.6, '#E7C4B6'],
  [0.235, 0.095, 0.65, '#CFC8C0'],
  [0.3, 0.065, 0.7, '#EFE3D0'],
];

/** A memory stone: a small clay cairn of pebbles, each a little tilted. */
function Stone({ x, z, scale, onPress }: { x: number; z: number; scale: number; onPress?: Press }) {
  const ref = useRef<Group>(null);
  const cur = useRef(0.1);
  // A stable lean per cairn, so no two look the same and none moves between visits.
  const lean = Math.sin(x * 7.13 + z * 3.71);
  useFrame((_, delta) => {
    if (!ref.current) return;
    cur.current += (scale - cur.current) * Math.min(1, delta * 5);
    ref.current.scale.setScalar(cur.current);
  });
  return (
    <group ref={ref} position={[x, 0, z]} rotation={[0, lean * 1.2, 0]} scale={0.1} onClick={onPress}>
      {CAIRN.map(([y, r, squash, color], i) => (
        <mesh
          key={i}
          position={[(i % 2 === 0 ? 1 : -1) * 0.012 * (i + lean), y, 0]}
          rotation={[0, 0, (i % 2 === 0 ? 1 : -1) * 0.08 * (1 + lean * 0.5)]}
          scale={[1.15, squash, 1]}
          castShadow
          receiveShadow
        >
          <sphereGeometry args={[r, 20, 14]} />
          <meshStandardMaterial color={color} roughness={0.9} />
        </mesh>
      ))}
      {/* A soft patch of moss at the foot */}
      <mesh position={[0.13, 0.015, 0.08]} scale={[1.3, 0.3, 1]}>
        <sphereGeometry args={[0.07, 14, 10]} />
        <meshStandardMaterial color="#9CC184" roughness={0.95} />
      </mesh>
    </group>
  );
}

const FLOWER_COLORS = ['#E04F5F', '#F2C14E', '#F6F1E7', '#B86BD1', '#F08A4B'];

function Flowers({
  x,
  z,
  scale,
  season,
  onPress,
}: {
  x: number;
  z: number;
  scale: number;
  season: Season;
  onPress?: Press;
}) {
  const winter = season === 'winter';
  const ref = useRef<Group>(null);
  const cur = useRef(0.1);
  useFrame(({ clock }, delta) => {
    if (!ref.current) return;
    cur.current += (scale - cur.current) * Math.min(1, delta * 5);
    ref.current.scale.setScalar(cur.current);
    ref.current.rotation.z = Math.sin(clock.getElapsedTime() * 1.7 + x * 2) * 0.06;
  });

  return (
    <group ref={ref} position={[x, 0, z]} scale={0.1} onClick={onPress}>
      {FLOWER_COLORS.map((c, i) => {
        const a = (i / FLOWER_COLORS.length) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16]}>
            <mesh position={[0, 0.1, 0]}>
              <cylinderGeometry args={[0.012, 0.014, 0.21, 5]} />
              <meshStandardMaterial color="#4F7D3A" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.22, 0]}>
              <dodecahedronGeometry args={[0.056, 0]} />
              <meshStandardMaterial color={winter ? '#E8EEF0' : c} roughness={0.6} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Lantern({
  p,
  x,
  z,
  scale,
  relightTick = 0,
  onPress,
}: {
  p: ValleyPalette;
  x: number;
  z: number;
  scale: number;
  relightTick?: number;
  onPress?: Press;
}) {
  const ref = useRef<Group>(null);
  const glass = useRef<MeshStandardMaterial>(null);
  const cur = useRef(0.1);
  // 0..1 share of full glow; a relight starts dark and lights up, left to right.
  const glow = useRef(1);
  const relightWait = useRef(0);
  useEffect(() => {
    if (relightTick === 0) return;
    glow.current = 0;
    relightWait.current = 0.6 + (x + 4) * 0.25;
  }, [relightTick, x]);
  useFrame((_, delta) => {
    if (!ref.current) return;
    cur.current += (scale - cur.current) * Math.min(1, delta * 5);
    ref.current.scale.setScalar(cur.current);
    if (relightWait.current > 0) {
      relightWait.current -= delta;
    } else if (glow.current < 1) {
      glow.current = Math.min(1, glow.current + delta * 0.8);
    }
    if (glass.current) {
      glass.current.emissiveIntensity = (p.lightsOn ? 1.8 : 0.35) * (0.15 + 0.85 * glow.current);
    }
  });
  return (
    <group ref={ref} position={[x, 0, z]} scale={0.1} onClick={onPress}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.032, 0.62, 6]} />
        <meshStandardMaterial color="#4A3A2A" roughness={0.85} />
      </mesh>
      <mesh position={[0.05, 0.59, 0]}>
        <boxGeometry args={[0.14, 0.025, 0.025]} />
        <meshStandardMaterial color="#4A3A2A" roughness={0.8} />
      </mesh>
      <mesh position={[0.1, 0.48, 0]} castShadow>
        <boxGeometry args={[0.13, 0.18, 0.13]} />
        <meshStandardMaterial
          ref={glass}
          color="#FFE18F"
          emissive="#F6A83A"
          emissiveIntensity={p.lightsOn ? 1.8 : 0.35}
          roughness={0.25}
        />
      </mesh>
      <mesh position={[0.1, 0.59, 0]}>
        <coneGeometry args={[0.1, 0.06, 4]} />
        <meshStandardMaterial color="#7C5E3E" metalness={0.35} roughness={0.5} />
      </mesh>
    </group>
  );
}

function NewrozFires() {
  const lights = useRef<Array<PointLight | null>>([]);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    lights.current.forEach((l, i) => {
      if (l) l.intensity = 2.2 + Math.sin(t * 9 + i * 2) * 0.6 + Math.sin(t * 23 + i) * 0.3;
    });
  });
  const spots: Array<[number, number, number]> = [
    [-3.1, 1.3, -3.2],
    [2.3, 1.2, -3.3],
    [4.6, 0.9, -2.4],
  ];
  return (
    <group>
      {spots.map((s, i) => (
        <group key={i} position={s}>
          <mesh>
            <coneGeometry args={[0.16, 0.44, 6]} />
            <meshStandardMaterial color="#FF8A2A" emissive="#FF6A00" emissiveIntensity={2.2} />
          </mesh>
          <pointLight
            ref={(l) => {
              lights.current[i] = l;
            }}
            color="#FF8A2A"
            distance={3.5}
            intensity={2.2}
          />
        </group>
      ))}
    </group>
  );
}

const WISP_SLOTS: Array<[number, number, number]> = [
  [-1.35, 0.24, 1.9],
  [1.45, 0.3, 1.85],
  [0.1, 0.28, 2.55],
  [-1.95, 0.35, 0.9],
  [2.05, 0.32, 0.85],
  [-0.95, 0.38, 0.3],
  [1.05, 0.4, 0.25],
  [-1.6, 0.28, 2.5],
  [1.65, 0.34, 2.45],
];

function VitalityWisps({ vitality }: { vitality: number }) {
  const wispsRef = useRef<Group>(null);
  const ringRef = useRef<Mesh>(null);
  const activeCount = Math.round(THREE.MathUtils.clamp(vitality, 0, 1) * WISP_SLOTS.length);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const k = 1 - Math.exp(-5 * dt);
    const t = clock.getElapsedTime();

    if (wispsRef.current) {
      wispsRef.current.children.forEach((child, i) => {
        const [, baseY] = WISP_SLOTS[i];
        const target = i < activeCount ? 1 : 0.001;
        const nextScale = child.scale.x + (target - child.scale.x) * k;
        child.scale.setScalar(nextScale);
        child.position.y = baseY + Math.sin(t * 1.5 + i * 0.9) * 0.09;
      });
    }

    if (ringRef.current) {
      const targetRing = vitality >= 0.99 ? 1 : 0.001;
      const s = ringRef.current.scale.x + (targetRing - ringRef.current.scale.x) * k;
      ringRef.current.scale.setScalar(s);
    }
  });

  return (
    <group>
      <group ref={wispsRef}>
        {WISP_SLOTS.map(([x, y, z], i) => (
          <mesh key={i} position={[x, y, z]} scale={0.001}>
            <octahedronGeometry args={[0.065, 0]} />
            <meshStandardMaterial
              color="#FFE488"
              emissive="#F6C344"
              emissiveIntensity={1.65}
              roughness={0.2}
            />
          </mesh>
        ))}
      </group>
      <mesh
        ref={ringRef}
        position={[0, 0.015, 1.2]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={0.001}
      >
        <ringGeometry args={[1.05, 1.16, 32]} />
        <meshBasicMaterial color="#F7D36A" transparent opacity={0.42} depthWrite={false} />
      </mesh>
    </group>
  );
}

const KEEPSAKE_COLORS = ['#E85D75', '#DFB158', '#5D9C7E', '#FFE488', '#F28F52', '#7BA1C7'];

function StoryKeepsakes({ chapters }: { chapters: number }) {
  const count = Math.min(6, Math.max(0, chapters));
  const gemsRef = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!gemsRef.current) return;
    const t = clock.getElapsedTime();
    gemsRef.current.rotation.y = t * 0.45;
    gemsRef.current.children.forEach((child, i) => {
      child.position.y = 0.48 + Math.sin(t * 1.8 + i * 1.1) * 0.06;
    });
  });

  if (count === 0) return null;
  return (
    <group position={[-1.55, 0, 1.45]}>
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.16, 0.21, 0.28, 7]} />
        <meshStandardMaterial color="#9E978B" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.29, 0]} castShadow>
        <cylinderGeometry args={[0.19, 0.17, 0.04, 7]} />
        <meshStandardMaterial color="#C8AE7D" roughness={0.5} metalness={0.35} />
      </mesh>
      <group ref={gemsRef}>
        {Array.from({ length: count }, (_, i) => {
          const angle = (i / count) * Math.PI * 2;
          const r = count === 1 ? 0 : 0.18;
          return (
            <mesh key={i} position={[Math.cos(angle) * r, 0.48, Math.sin(angle) * r]}>
              <octahedronGeometry args={[0.055, 0]} />
              <meshStandardMaterial
                color={KEEPSAKE_COLORS[i % KEEPSAKE_COLORS.length]}
                emissive={KEEPSAKE_COLORS[i % KEEPSAKE_COLORS.length]}
                emissiveIntensity={0.65}
                roughness={0.25}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

/**
 * Soft clay finish for the whole valley: matte, non-metallic surfaces. Water,
 * glass and glowing parts keep their shine. Objects appear as memories grow,
 * so new materials are picked up every so often.
 */
function ClayFinish() {
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    const apply = () =>
      scene.traverse((object) => {
        const material = (object as Mesh).material;
        if (!material) return;
        for (const m of Array.isArray(material) ? material : [material]) {
          if (!(m instanceof THREE.MeshStandardMaterial) || m.userData.clay) continue;
          m.userData.clay = true;
          const glows = m.emissive.getHex() !== 0 && m.emissiveIntensity > 0.05;
          if (m.transparent || m.roughness < 0.3 || glows) continue;
          m.roughness = Math.max(m.roughness, 0.78);
          m.metalness = Math.min(m.metalness, 0.05);
        }
      });
    apply();
    const timer = setInterval(apply, 1500);
    return () => clearInterval(timer);
  }, [scene]);
  return null;
}

export function ValleyScene({
  season,
  time,
  newroz,
  mood,
  accessory = 'none',
  spiritColor = 'sage',
  mode = 'world',
  objects,
  decorations = [],
  placedProps = [],
  rotation,
  pitch,
  zoom,
  focusTarget,
  onSpiritPress,
  onObjectPress,
  onDecorationPress,
  onPropPress,
  spiritPulseTick = 0,
  relightTick = 0,
  vitality = 0,
  storyChapters = 0,
  getVoiceLevel,
}: ValleySceneProps) {
  const p = paletteFor(season, time);
  const world = useRef<Group>(null);
  const stars = useMemo(() => starPositions(160), []);

  useFrame((_, delta) => {
    if (!world.current) return;
    const k = 1 - Math.exp(-9 * Math.min(delta, 0.05));
    world.current.rotation.y += (rotation.current - world.current.rotation.y) * k;
  });

  return (
    <>
      <CameraRig mode={mode} pitch={pitch} zoom={zoom} focusTarget={focusTarget} />
      <color attach="background" args={[p.sky]} />
      <fog attach="fog" args={[p.fog, 14, 34]} />
      <ambientLight intensity={p.ambient} />
      <hemisphereLight args={[p.sky, p.ground, 0.7]} />
      <ClayFinish />
      <directionalLight
        position={SUN[time]}
        color={p.sunColor}
        intensity={p.sunIntensity}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={25}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-4, 5, -6]} color={p.rimColor} intensity={0.45} />
      <ValleyClouds tint={p.rimColor} />

      {p.stars && (
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[stars, 3]} />
          </bufferGeometry>
          <pointsMaterial color="#FFFFFF" size={0.12} sizeAttenuation fog={false} />
        </points>
      )}

      <AmbientParticles season={season} fireflies={p.fireflies} />

      <group ref={world}>
        {/* Extended outer valley perimeter */}
        <mesh position={[0, -0.32, -1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[14, 36]} />
          <meshStandardMaterial color={p.ground} roughness={1} />
        </mesh>
        {/* Central elevated valley clearing */}
        <mesh position={[0, -0.2, 0]} receiveShadow>
          <cylinderGeometry args={[6.2, 6.6, 0.4, 32]} />
          <meshStandardMaterial color={p.ground} roughness={1} />
        </mesh>
        <mesh position={[0, 0.006, 1.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[3.3, 28]} />
          <meshStandardMaterial color={p.grassTint} roughness={1} />
        </mesh>

        <Mountains p={p} />
        <ValleyGrass p={p} />
        <MeadowBlooms p={p} />
        <Stream p={p} season={season} />
        <TerracedHills p={p} />
        <House p={p} position={[-2.6, 0, -2.2]} />
        <TeaHouse p={p} position={[2.6, 0, -2.2]} />
        {BACK_TREES.map(([x, z, s], i) => (
          <Tree key={i} p={p} x={x} z={z} scale={s} />
        ))}
        {newroz && <NewrozFires />}
        <Decorations earned={decorations} onPress={onDecorationPress} />
        <CustomValleyProps placed={placedProps} onPropPress={onPropPress} />

        {objects.map((o) => {
          const press = pressHandler(onObjectPress ? () => onObjectPress(o.memoryId) : undefined);
          switch (o.kind) {
            case 'tree':
              return (
                <Tree
                  key={o.memoryId}
                  p={p}
                  x={o.x}
                  z={o.z}
                  scale={0.55 + o.growth * 0.48}
                  sprout
                  onPress={press}
                />
              );
            case 'stone':
              return <Stone key={o.memoryId} x={o.x} z={o.z} scale={0.85 + o.growth * 0.4} onPress={press} />;
            case 'flowers':
              return (
                <Flowers
                  key={o.memoryId}
                  x={o.x}
                  z={o.z}
                  season={season}
                  scale={0.75 + o.growth * 0.45}
                  onPress={press}
                />
              );
            case 'lantern':
              return (
                <Lantern
                  key={o.memoryId}
                  p={p}
                  x={o.x}
                  z={o.z}
                  scale={0.82 + o.growth * 0.3}
                  relightTick={relightTick}
                  onPress={press}
                />
              );
          }
        })}

        <VitalityWisps vitality={vitality} />
        <StoryKeepsakes chapters={storyChapters} />

        <MountainSpirit
          mood={mood}
          accessory={accessory}
          spiritColor={spiritColor}
          pulseTick={spiritPulseTick}
          getVoiceLevel={getVoiceLevel}
          position={[0, 0, 1.2]}
          onPress={onSpiritPress}
        />
      </group>
    </>
  );
}
