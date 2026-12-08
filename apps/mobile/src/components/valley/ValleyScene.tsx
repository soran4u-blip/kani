import React, { MutableRefObject, useEffect, useMemo, useRef } from 'react';
import type { Group, PointLight } from 'three';
import type { DecorationId, Season, TimeOfDay, ValleyObject } from '@kac/shared';
import { useFrame, useThree } from './r3f';
import { MountainSpirit } from './MountainSpirit';
import { Decorations } from './Decorations';
import { paletteFor, SpiritMood, ValleyPalette } from './palette';

export interface ValleySceneProps {
  season: Season;
  time: TimeOfDay;
  newroz: boolean;
  mood: SpiritMood;
  objects: ValleyObject[];
  /** Earned decorations to place in the valley. */
  decorations?: DecorationId[];
  /** Target rotation of the valley around its centre, in radians (set by dragging). */
  rotation: MutableRefObject<number>;
  onSpiritPress?: () => void;
  onObjectPress?: (memoryId: string) => void;
  onDecorationPress?: (id: DecorationId) => void;
}

type Press = (e: { stopPropagation: () => void }) => void;
const pressHandler = (fn?: () => void): Press | undefined =>
  fn
    ? (e) => {
        e.stopPropagation();
        fn();
      }
    : undefined;

/** Sun or moon position for the time of day. */
const SUN: Record<TimeOfDay, [number, number, number]> = {
  dawn: [6, 2.5, 2],
  day: [2, 9, 4],
  dusk: [-6, 2.5, 2],
  night: [-3, 6, 3],
};

const MOUNTAINS: Array<{ x: number; z: number; r: number; h: number }> = [
  { x: -4.2, z: -4.0, r: 2.0, h: 3.4 },
  { x: -1.8, z: -4.8, r: 2.4, h: 4.4 },
  { x: 1.0, z: -4.5, r: 2.2, h: 3.8 },
  { x: 3.6, z: -4.2, r: 2.1, h: 3.2 },
  { x: 5.4, z: -3.0, r: 1.6, h: 2.4 },
  { x: -5.6, z: -2.6, r: 1.5, h: 2.2 },
];

const BACK_TREES: Array<[number, number, number]> = [
  [-4.4, -1.6, 0.9],
  [-3.6, -2.9, 1.1],
  [4.3, -1.4, 1.0],
  [3.7, -2.9, 0.8],
  [-0.9, -2.9, 0.9],
];

/** Half the valley width the camera keeps in view, in scene units. */
const VIEW_HALF_WIDTH = 2.7;
const FOV = 42;

/**
 * Backs the camera off on narrow (portrait) screens so the whole valley fits,
 * and keeps it close on wide ones so the spirit stays large.
 */
function CameraRig() {
  const camera = useThree((s) => s.camera);
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  useEffect(() => {
    const halfTan = Math.tan(((FOV / 2) * Math.PI) / 180);
    const distance = Math.min(14, Math.max(6.5, VIEW_HALF_WIDTH / (halfTan * aspect)));
    camera.position.set(0, distance * 0.3, distance + 1.2);
    if ('fov' in camera) {
      camera.fov = FOV;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(0, 0.75, 1.1);
  }, [camera, aspect]);
  return null;
}

/** Deterministic star positions on the upper half of a dome. */
function starPositions(count: number): Float32Array {
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = (i * 2.399963) % (Math.PI * 2); // golden angle
    const h = 0.25 + ((i * 0.618034) % 1) * 0.7;
    const r = 26;
    out[i * 3] = Math.cos(a) * r * Math.sqrt(1 - h * h);
    out[i * 3 + 1] = h * r;
    out[i * 3 + 2] = Math.sin(a) * r * Math.sqrt(1 - h * h) - 6;
  }
  return out;
}

function Mountains({ p }: { p: ValleyPalette }) {
  return (
    <group>
      {MOUNTAINS.map((m, i) => (
        <group key={i} position={[m.x, 0, m.z]}>
          <mesh position={[0, m.h / 2, 0]}>
            <coneGeometry args={[m.r, m.h, 6]} />
            <meshStandardMaterial color={p.mountain} flatShading roughness={1} />
          </mesh>
          {p.snowCaps && (
            <mesh position={[0, m.h * 0.84, 0]}>
              <coneGeometry args={[m.r * 0.33, m.h * 0.33, 6]} />
              <meshStandardMaterial color="#F7F9FA" flatShading />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

function House({ p, position }: { p: ValleyPalette; position: [number, number, number] }) {
  const glow = p.lightsOn ? 1.2 : 0;
  return (
    <group position={position}>
      {/* Mud-brick walls and the flat roof of a mountain village house */}
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[1.5, 1, 1.2]} />
        <meshStandardMaterial color="#E4D2B0" flatShading />
      </mesh>
      <mesh position={[0, 1.04, 0]}>
        <boxGeometry args={[1.66, 0.1, 1.36]} />
        <meshStandardMaterial color="#9C7A52" flatShading />
      </mesh>
      <mesh position={[0.35, 0.32, 0.61]}>
        <boxGeometry args={[0.3, 0.62, 0.02]} />
        <meshStandardMaterial color="#6B4A2E" />
      </mesh>
      <mesh position={[-0.35, 0.6, 0.61]}>
        <boxGeometry args={[0.3, 0.26, 0.02]} />
        <meshStandardMaterial color="#F6D27A" emissive="#F6B24A" emissiveIntensity={glow} />
      </mesh>
    </group>
  );
}

function TeaHouse({ p, position }: { p: ValleyPalette; position: [number, number, number] }) {
  const glow = p.lightsOn ? 1.4 : 0;
  return (
    <group position={position}>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[1.3, 0.9, 1.0]} />
        <meshStandardMaterial color="#D9C29A" flatShading />
      </mesh>
      <mesh position={[0, 0.94, 0]}>
        <boxGeometry args={[1.44, 0.1, 1.14]} />
        <meshStandardMaterial color="#8A6A45" flatShading />
      </mesh>
      {/* Striped awning over the tea house door */}
      <mesh position={[0, 0.78, 0.72]} rotation={[0.45, 0, 0]}>
        <boxGeometry args={[1.3, 0.04, 0.5]} />
        <meshStandardMaterial color="#8B1E3F" flatShading />
      </mesh>
      <mesh position={[0, 0.4, 0.51]}>
        <boxGeometry args={[0.7, 0.36, 0.02]} />
        <meshStandardMaterial color="#F6D27A" emissive="#F6B24A" emissiveIntensity={glow} />
      </mesh>
      {/* Two stools and a low table outside */}
      {[-0.42, 0.42].map((x) => (
        <mesh key={x} position={[x, 0.1, 1.15]}>
          <cylinderGeometry args={[0.1, 0.1, 0.2, 8]} />
          <meshStandardMaterial color="#6B4A2E" />
        </mesh>
      ))}
      <mesh position={[0, 0.14, 1.15]}>
        <cylinderGeometry args={[0.18, 0.18, 0.04, 10]} />
        <meshStandardMaterial color="#B98B57" />
      </mesh>
      {/* A small tea glass on the table */}
      <mesh position={[0, 0.21, 1.15]}>
        <cylinderGeometry args={[0.03, 0.025, 0.08, 8]} />
        <meshStandardMaterial color="#B5402A" transparent opacity={0.85} />
      </mesh>
    </group>
  );
}

function Stream({ season }: { season: Season }) {
  const color = season === 'winter' ? '#BFD9E6' : '#5FA8C9';
  return (
    <group>
      <mesh position={[0, 0.015, -1.0]} rotation={[-Math.PI / 2, 0, 0.06]}>
        <planeGeometry args={[11, 0.55]} />
        <meshStandardMaterial color={color} roughness={0.25} metalness={0.1} />
      </mesh>
      {/* Wooden bridge */}
      <mesh position={[0, 0.07, -1.0]}>
        <boxGeometry args={[0.55, 0.06, 0.8]} />
        <meshStandardMaterial color="#8A6A45" flatShading />
      </mesh>
    </group>
  );
}

function Tree({ p, x, z, scale, onPress }: { p: ValleyPalette; x: number; z: number; scale: number; onPress?: Press }) {
  return (
    <group position={[x, 0, z]} scale={scale} onClick={onPress}>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.06, 0.09, 0.5, 6]} />
        <meshStandardMaterial color="#6B4A2E" flatShading />
      </mesh>
      <mesh position={[0, 0.85, 0]}>
        <coneGeometry args={[0.42, 0.95, 7]} />
        <meshStandardMaterial color={p.foliage} flatShading />
      </mesh>
      {p.blossoms &&
        [
          [0.2, 0.8, 0.22],
          [-0.22, 0.68, 0.15],
          [0.05, 1.05, -0.2],
          [-0.12, 0.95, 0.25],
        ].map(([bx, by, bz], i) => (
          <mesh key={i} position={[bx, by, bz]}>
            <sphereGeometry args={[0.06, 6, 6]} />
            <meshStandardMaterial color="#F6B9C9" />
          </mesh>
        ))}
      {p.snowCaps && !p.blossoms && (
        <mesh position={[0, 1.2, 0]}>
          <coneGeometry args={[0.18, 0.3, 7]} />
          <meshStandardMaterial color="#F7F9FA" flatShading />
        </mesh>
      )}
    </group>
  );
}

function Stone({ x, z, scale, onPress }: { x: number; z: number; scale: number; onPress?: Press }) {
  return (
    <group position={[x, 0.05, z]} scale={scale} onClick={onPress}>
      <mesh scale={[1, 0.45, 1]}>
        <dodecahedronGeometry args={[0.2, 0]} />
        <meshStandardMaterial color="#B5B1A6" flatShading />
      </mesh>
    </group>
  );
}

const FLOWER_COLORS = ['#E04F5F', '#F2C14E', '#F6F1E7', '#B86BD1', '#F08A4B'];

function Flowers({ x, z, scale, season, onPress }: { x: number; z: number; scale: number; season: Season; onPress?: Press }) {
  const winter = season === 'winter';
  return (
    <group position={[x, 0, z]} scale={scale} onClick={onPress}>
      {FLOWER_COLORS.map((c, i) => {
        const a = (i / FLOWER_COLORS.length) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16]}>
            <mesh position={[0, 0.1, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.2, 4]} />
              <meshStandardMaterial color="#4F7D3A" />
            </mesh>
            <mesh position={[0, 0.22, 0]}>
              <sphereGeometry args={[0.055, 6, 6]} />
              <meshStandardMaterial color={winter ? '#E8EEF0' : c} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Lantern({ p, x, z, scale, onPress }: { p: ValleyPalette; x: number; z: number; scale: number; onPress?: Press }) {
  return (
    <group position={[x, 0, z]} scale={scale} onClick={onPress}>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.025, 0.03, 0.6, 6]} />
        <meshStandardMaterial color="#4A3A2A" />
      </mesh>
      <mesh position={[0, 0.66, 0]}>
        <boxGeometry args={[0.16, 0.2, 0.16]} />
        <meshStandardMaterial
          color="#F6D27A"
          emissive="#F6B24A"
          emissiveIntensity={p.lightsOn ? 1.6 : 0.3}
        />
      </mesh>
    </group>
  );
}

/** Fires on the hills for Newroz, flickering. */
function NewrozFires() {
  const lights = useRef<Array<PointLight | null>>([]);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    lights.current.forEach((l, i) => {
      if (l) l.intensity = 2 + Math.sin(t * 9 + i * 2) * 0.6 + Math.sin(t * 23 + i) * 0.3;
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
            <coneGeometry args={[0.14, 0.4, 5]} />
            <meshStandardMaterial color="#FF8A2A" emissive="#FF6A00" emissiveIntensity={2} />
          </mesh>
          <pointLight
            ref={(l) => {
              lights.current[i] = l;
            }}
            color="#FF8A2A"
            distance={3}
            intensity={2}
          />
        </group>
      ))}
    </group>
  );
}

export function ValleyScene({
  season,
  time,
  newroz,
  mood,
  objects,
  decorations = [],
  rotation,
  onSpiritPress,
  onObjectPress,
  onDecorationPress,
}: ValleySceneProps) {
  const p = paletteFor(season, time);
  const world = useRef<Group>(null);
  const stars = useMemo(() => starPositions(140), []);

  useFrame(() => {
    if (!world.current) return;
    world.current.rotation.y += (rotation.current - world.current.rotation.y) * 0.12;
  });

  return (
    <>
      <CameraRig />
      <color attach="background" args={[p.sky]} />
      <fog attach="fog" args={[p.sky, 14, 30]} />
      <ambientLight intensity={p.ambient} />
      <hemisphereLight args={[p.sky, p.ground, 0.5]} />
      <directionalLight position={SUN[time]} color={p.sunColor} intensity={p.sunIntensity} />

      {p.stars && (
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[stars, 3]} />
          </bufferGeometry>
          <pointsMaterial color="#FFFFFF" size={0.12} sizeAttenuation fog={false} />
        </points>
      )}

      <group ref={world}>
        {/* Valley floor */}
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[6, 6.3, 0.4, 28]} />
          <meshStandardMaterial color={p.ground} flatShading roughness={1} />
        </mesh>
        <mesh position={[0, 0.005, 1.4]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[3.2, 24]} />
          <meshStandardMaterial color={p.grassTint} roughness={1} />
        </mesh>

        <Mountains p={p} />
        <Stream season={season} />
        <House p={p} position={[-2.6, 0, -2.2]} />
        <TeaHouse p={p} position={[2.6, 0, -2.2]} />
        {BACK_TREES.map(([x, z, s], i) => (
          <Tree key={i} p={p} x={x} z={z} scale={s} />
        ))}
        {newroz && <NewrozFires />}
        <Decorations earned={decorations} onPress={onDecorationPress} />

        {objects.map((o) => {
          const press = pressHandler(onObjectPress ? () => onObjectPress(o.memoryId) : undefined);
          switch (o.kind) {
            case 'tree':
              return <Tree key={o.memoryId} p={p} x={o.x} z={o.z} scale={0.5 + o.growth * 0.5} onPress={press} />;
            case 'stone':
              return <Stone key={o.memoryId} x={o.x} z={o.z} scale={0.8 + o.growth * 0.4} onPress={press} />;
            case 'flowers':
              return <Flowers key={o.memoryId} x={o.x} z={o.z} season={season} scale={0.7 + o.growth * 0.5} onPress={press} />;
            case 'lantern':
              return <Lantern key={o.memoryId} p={p} x={o.x} z={o.z} scale={0.8 + o.growth * 0.3} onPress={press} />;
          }
        })}

        <MountainSpirit mood={mood} position={[0, 0, 1.2]} onPress={onSpiritPress} />
      </group>
    </>
  );
}
