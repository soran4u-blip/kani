import React, { useRef } from 'react';
import type { Group } from 'three';
import type { DecorationId } from '@kac/shared';
import { useFrame } from './r3f';

type Press = (e: { stopPropagation: () => void }) => void;

const WOOD = '#8A6A45';
const WOOD_DARK = '#65462B';
const STONE = '#A49E93';

function Bench({ onPress }: { onPress?: Press }) {
  return (
    <group position={[-1.25, 0, -1.8]} rotation={[0, 0.28, 0]} onClick={onPress}>
      {/* Slatted seat */}
      {[-0.06, 0.06].map((z) => (
        <mesh key={z} position={[0, 0.23, z]} castShadow receiveShadow>
          <boxGeometry args={[0.84, 0.04, 0.1]} />
          <meshStandardMaterial color={WOOD} roughness={0.8} />
        </mesh>
      ))}
      {/* Backrest slats */}
      {[0.36, 0.47].map((y) => (
        <mesh key={y} position={[0, y, -0.12]} castShadow>
          <boxGeometry args={[0.84, 0.06, 0.035]} />
          <meshStandardMaterial color={WOOD} roughness={0.8} />
        </mesh>
      ))}
      {/* Armrests and legs */}
      {[-0.36, 0.36].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.11, 0]} castShadow>
            <boxGeometry args={[0.055, 0.22, 0.24]} />
            <meshStandardMaterial color={WOOD_DARK} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.33, -0.11]} castShadow>
            <boxGeometry args={[0.05, 0.28, 0.045]} />
            <meshStandardMaterial color={WOOD_DARK} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.31, 0]} castShadow>
            <boxGeometry args={[0.06, 0.035, 0.24]} />
            <meshStandardMaterial color={WOOD_DARK} roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Well({ onPress }: { onPress?: Press }) {
  return (
    <group position={[1.28, 0, -1.8]} onClick={onPress}>
      {/* Stone rim + stepped base */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[0.38, 0.42, 0.08, 12]} />
        <meshStandardMaterial color="#8F8A80" flatShading roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.28, 0.31, 0.34, 12]} />
        <meshStandardMaterial color={STONE} flatShading roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.37, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.22, 12]} />
        <meshStandardMaterial color="#386B85" roughness={0.2} metalness={0.15} />
      </mesh>
      {/* Roof posts + crossbar + small hanging bucket */}
      {[-0.27, 0.27].map((x) => (
        <mesh key={x} position={[x, 0.56, 0]} castShadow>
          <boxGeometry args={[0.045, 0.54, 0.045]} />
          <meshStandardMaterial color={WOOD_DARK} roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 0.68, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 0.54, 8]} />
        <meshStandardMaterial color={WOOD} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.56, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 0.24, 4]} />
        <meshStandardMaterial color="#E6DEC8" />
      </mesh>
      <mesh position={[0, 0.44, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.042, 0.09, 8]} />
        <meshStandardMaterial color={WOOD} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.9, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.45, 0.28, 4]} />
        <meshStandardMaterial color="#2F6B5A" flatShading roughness={0.85} />
      </mesh>
    </group>
  );
}

function Swing({ onPress }: { onPress?: Press }) {
  const seat = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (seat.current) seat.current.rotation.x = Math.sin(clock.getElapsedTime() * 1.4) * 0.32;
  });
  return (
    <group position={[-0.55, 0, -2.9]} onClick={onPress}>
      {/* A-frame timber supports */}
      {[-0.42, 0.42].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.54, 0.14]} rotation={[-0.24, 0, 0]} castShadow>
            <boxGeometry args={[0.055, 1.14, 0.055]} />
            <meshStandardMaterial color={WOOD_DARK} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.54, -0.14]} rotation={[0.24, 0, 0]} castShadow>
            <boxGeometry args={[0.055, 1.14, 0.055]} />
            <meshStandardMaterial color={WOOD_DARK} roughness={0.85} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.1, 0]} castShadow>
        <boxGeometry args={[0.98, 0.065, 0.07]} />
        <meshStandardMaterial color={WOOD} roughness={0.8} />
      </mesh>
      <group ref={seat} position={[0, 1.08, 0]}>
        {[-0.18, 0.18].map((x) => (
          <mesh key={x} position={[x, -0.4, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.8, 4]} />
            <meshStandardMaterial color="#E9E2D0" />
          </mesh>
        ))}
        <mesh position={[0, -0.8, 0]} castShadow>
          <boxGeometry args={[0.48, 0.045, 0.18]} />
          <meshStandardMaterial color="#C9702E" roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
}

function Beehive({ onPress }: { onPress?: Press }) {
  const bees = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!bees.current) return;
    bees.current.rotation.y = clock.getElapsedTime() * 1.9;
    bees.current.position.y = 0.5 + Math.sin(clock.getElapsedTime() * 3) * 0.05;
  });
  return (
    <group position={[0.8, 0, -3.0]} onClick={onPress}>
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.38, 0.24, 0.38]} />
        <meshStandardMaterial color={WOOD_DARK} roughness={0.85} />
      </mesh>
      {[0.32, 0.46, 0.58].map((y, i) => (
        <mesh key={y} position={[0, y, 0]} castShadow>
          <sphereGeometry args={[0.2 - i * 0.04, 12, 8]} />
          <meshStandardMaterial color="#E2B04A" flatShading roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 0.32, 0.17]}>
        <circleGeometry args={[0.04, 8]} />
        <meshStandardMaterial color="#3A2A1A" />
      </mesh>
      <group ref={bees} position={[0, 0.5, 0]}>
        {[0, 2.2, 4.3].map((a, i) => (
          <mesh key={i} position={[Math.cos(a) * 0.32, (i - 1) * 0.06, Math.sin(a) * 0.32]}>
            <sphereGeometry args={[0.018, 6, 6]} />
            <meshStandardMaterial color="#F7C948" emissive="#F7B731" emissiveIntensity={0.3} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

const FLAG_COLORS = ['#E04F5F', '#F2C14E', '#4F9A5A', '#FFFFFF'];

function Bunting({ onPress }: { onPress?: Press }) {
  const group = useRef<Group>(null);
  const count = 9;
  const from = -1.85;
  const to = 1.95;
  useFrame(({ clock }) => {
    if (group.current) group.current.rotation.x = Math.sin(clock.getElapsedTime() * 1.8) * 0.06;
  });
  return (
    <group position={[0, 0, -2.2]} onClick={onPress}>
      <mesh position={[(from + to) / 2, 1.38, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.006, 0.006, to - from, 4]} />
        <meshStandardMaterial color="#5A4632" />
      </mesh>
      <group ref={group}>
        {Array.from({ length: count }, (_, i) => {
          const x = from + ((i + 0.5) / count) * (to - from);
          const sag = Math.sin(((i + 0.5) / count) * Math.PI) * 0.12;
          return (
            <mesh key={i} position={[x, 1.3 - sag, 0]} rotation={[0, 0, Math.PI]} castShadow>
              <coneGeometry args={[0.09, 0.16, 3]} />
              <meshStandardMaterial color={FLAG_COLORS[i % FLAG_COLORS.length]} side={2} roughness={0.75} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

function Kite({ onPress }: { onPress?: Press }) {
  const kite = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!kite.current) return;
    kite.current.position.set(1.7 + Math.sin(t * 0.65) * 0.25, 3.3 + Math.sin(t * 0.95) * 0.15, -2.2);
    kite.current.rotation.z = Math.sin(t * 0.85) * 0.22;
  });
  return (
    <group onClick={onPress}>
      <group ref={kite} position={[1.7, 3.3, -2.2]}>
        <mesh rotation={[0, 0, Math.PI / 4]} castShadow>
          <boxGeometry args={[0.44, 0.44, 0.022]} />
          <meshStandardMaterial color="#E04F5F" roughness={0.6} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 4]} position={[0, 0, 0.014]}>
          <boxGeometry args={[0.21, 0.21, 0.02]} />
          <meshStandardMaterial color="#F2C14E" roughness={0.6} />
        </mesh>
        {[0.32, 0.46, 0.6].map((y, i) => (
          <mesh key={y} position={[i % 2 ? 0.05 : -0.05, -y, 0]}>
            <boxGeometry args={[0.065, 0.045, 0.01]} />
            <meshStandardMaterial color={FLAG_COLORS[i]} />
          </mesh>
        ))}
      </group>
      <mesh position={[1.55, 1.6, -2.0]} rotation={[0.08, 0, 0.09]}>
        <cylinderGeometry args={[0.005, 0.005, 3.4, 3]} />
        <meshStandardMaterial color="#F6F1E7" />
      </mesh>
    </group>
  );
}

const PARTS: Record<DecorationId, (props: { onPress?: Press }) => React.JSX.Element> = {
  bench: Bench,
  well: Well,
  swing: Swing,
  beehive: Beehive,
  bunting: Bunting,
  kite: Kite,
};

/** The decorations the user has earned, each in its own place behind the stream. */
export function Decorations({
  earned,
  onPress,
}: {
  earned: DecorationId[];
  onPress?: (id: DecorationId) => void;
}) {
  return (
    <group>
      {earned.map((id) => {
        const Part = PARTS[id];
        const press: Press | undefined = onPress
          ? (e) => {
              e.stopPropagation();
              onPress(id);
            }
          : undefined;
        return Part ? <Part key={id} onPress={press} /> : null;
      })}
    </group>
  );
}
