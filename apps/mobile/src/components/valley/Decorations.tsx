import React, { useRef } from 'react';
import type { Group } from 'three';
import type { DecorationId } from '@kac/shared';
import { useFrame } from './r3f';

type Press = (e: { stopPropagation: () => void }) => void;

const WOOD = '#8A6A45';
const WOOD_DARK = '#6B4A2E';

function Bench({ onPress }: { onPress?: Press }) {
  return (
    <group position={[-1.2, 0, -1.8]} rotation={[0, 0.25, 0]} onClick={onPress}>
      <mesh position={[0, 0.22, 0]}>
        <boxGeometry args={[0.8, 0.05, 0.26]} />
        <meshStandardMaterial color={WOOD} flatShading />
      </mesh>
      <mesh position={[0, 0.42, -0.12]}>
        <boxGeometry args={[0.8, 0.2, 0.04]} />
        <meshStandardMaterial color={WOOD} flatShading />
      </mesh>
      {[-0.34, 0.34].map((x) => (
        <mesh key={x} position={[x, 0.1, 0]}>
          <boxGeometry args={[0.05, 0.2, 0.22]} />
          <meshStandardMaterial color={WOOD_DARK} />
        </mesh>
      ))}
    </group>
  );
}

function Well({ onPress }: { onPress?: Press }) {
  return (
    <group position={[1.25, 0, -1.8]} onClick={onPress}>
      <mesh position={[0, 0.18, 0]}>
        <cylinderGeometry args={[0.28, 0.3, 0.36, 10]} />
        <meshStandardMaterial color="#A9A49A" flatShading />
      </mesh>
      <mesh position={[0, 0.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.22, 10]} />
        <meshStandardMaterial color="#3E6E86" />
      </mesh>
      {[-0.26, 0.26].map((x) => (
        <mesh key={x} position={[x, 0.55, 0]}>
          <boxGeometry args={[0.04, 0.5, 0.04]} />
          <meshStandardMaterial color={WOOD_DARK} />
        </mesh>
      ))}
      <mesh position={[0, 0.86, 0]} rotation={[0, 0, 0]}>
        <coneGeometry args={[0.42, 0.25, 4]} />
        <meshStandardMaterial color="#2F6B5A" flatShading />
      </mesh>
    </group>
  );
}

function Swing({ onPress }: { onPress?: Press }) {
  const seat = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (seat.current) seat.current.rotation.x = Math.sin(clock.getElapsedTime() * 1.4) * 0.35;
  });
  return (
    <group position={[-0.55, 0, -2.9]} onClick={onPress}>
      {[-0.4, 0.4].map((x) => (
        <mesh key={x} position={[x, 0.55, 0]}>
          <boxGeometry args={[0.06, 1.1, 0.06]} />
          <meshStandardMaterial color={WOOD_DARK} />
        </mesh>
      ))}
      <mesh position={[0, 1.1, 0]}>
        <boxGeometry args={[0.92, 0.06, 0.06]} />
        <meshStandardMaterial color={WOOD} />
      </mesh>
      <group ref={seat} position={[0, 1.08, 0]}>
        {[-0.18, 0.18].map((x) => (
          <mesh key={x} position={[x, -0.4, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.8, 4]} />
            <meshStandardMaterial color="#E9E2D0" />
          </mesh>
        ))}
        <mesh position={[0, -0.8, 0]}>
          <boxGeometry args={[0.46, 0.04, 0.16]} />
          <meshStandardMaterial color="#C9702E" />
        </mesh>
      </group>
    </group>
  );
}

function Beehive({ onPress }: { onPress?: Press }) {
  return (
    <group position={[0.8, 0, -3.0]} onClick={onPress}>
      <mesh position={[0, 0.12, 0]}>
        <boxGeometry args={[0.36, 0.24, 0.36]} />
        <meshStandardMaterial color={WOOD_DARK} />
      </mesh>
      {[0.32, 0.46, 0.58].map((y, i) => (
        <mesh key={y} position={[0, y, 0]}>
          <sphereGeometry args={[0.2 - i * 0.04, 10, 8]} />
          <meshStandardMaterial color="#E2B04A" flatShading />
        </mesh>
      ))}
      <mesh position={[0, 0.32, 0.17]}>
        <circleGeometry args={[0.04, 8]} />
        <meshStandardMaterial color="#3A2A1A" />
      </mesh>
    </group>
  );
}

const FLAG_COLORS = ['#E04F5F', '#F2C14E', '#4F9A5A', '#FFFFFF'];

function Bunting({ onPress }: { onPress?: Press }) {
  const count = 9;
  const from = -1.85;
  const to = 1.95;
  return (
    <group position={[0, 0, -2.2]} onClick={onPress}>
      <mesh position={[(from + to) / 2, 1.38, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.006, 0.006, to - from, 4]} />
        <meshStandardMaterial color="#5A4632" />
      </mesh>
      {Array.from({ length: count }, (_, i) => {
        const x = from + ((i + 0.5) / count) * (to - from);
        // Hang a little lower in the middle of the string.
        const sag = Math.sin(((i + 0.5) / count) * Math.PI) * 0.12;
        return (
          <mesh key={i} position={[x, 1.3 - sag, 0]} rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.09, 0.16, 3]} />
            <meshStandardMaterial color={FLAG_COLORS[i % FLAG_COLORS.length]} side={2} />
          </mesh>
        );
      })}
    </group>
  );
}

function Kite({ onPress }: { onPress?: Press }) {
  const kite = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!kite.current) return;
    kite.current.position.set(1.7 + Math.sin(t * 0.6) * 0.25, 3.3 + Math.sin(t * 0.9) * 0.15, -2.2);
    kite.current.rotation.z = Math.sin(t * 0.8) * 0.2;
  });
  return (
    <group onClick={onPress}>
      <group ref={kite} position={[1.7, 3.3, -2.2]}>
        <mesh rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.42, 0.42, 0.02]} />
          <meshStandardMaterial color="#E04F5F" />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 4]} position={[0, 0, 0.012]}>
          <boxGeometry args={[0.2, 0.2, 0.02]} />
          <meshStandardMaterial color="#F2C14E" />
        </mesh>
        {[0.32, 0.46, 0.6].map((y, i) => (
          <mesh key={y} position={[i % 2 ? 0.04 : -0.04, -y, 0]}>
            <boxGeometry args={[0.06, 0.04, 0.01]} />
            <meshStandardMaterial color={FLAG_COLORS[i]} />
          </mesh>
        ))}
      </group>
      {/* The string, down to a peg by the well */}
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
