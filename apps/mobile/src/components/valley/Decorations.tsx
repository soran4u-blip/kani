import React, { useRef } from 'react';
import type { Group, PointLight } from 'three';
import type { DecorationId, PlacedValleyProp, ValleyPropId } from '@kac/shared';
import { VALLEY_PROP_SLOTS } from '@kac/shared';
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

function CampfireProp() {
  const flameRef = useRef<Group>(null);
  const lightRef = useRef<PointLight>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (flameRef.current) {
      flameRef.current.scale.set(1, 0.88 + Math.sin(t * 10) * 0.16, 1);
    }
    if (lightRef.current) {
      lightRef.current.intensity = 1.1 + Math.sin(t * 11) * 0.25;
    }
  });
  return (
    <group>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.2, 0.04, Math.sin(a) * 0.2]} castShadow>
            <dodecahedronGeometry args={[0.065, 0]} />
            <meshStandardMaterial color={STONE} flatShading roughness={0.92} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.05, 0]} rotation={[0.2, 0.5, 1.35]} castShadow>
        <cylinderGeometry args={[0.025, 0.03, 0.34, 6]} />
        <meshStandardMaterial color={WOOD_DARK} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.05, 0]} rotation={[-0.2, -0.6, 1.35]} castShadow>
        <cylinderGeometry args={[0.025, 0.03, 0.34, 6]} />
        <meshStandardMaterial color={WOOD} roughness={0.9} />
      </mesh>
      <group ref={flameRef} position={[0, 0.16, 0]}>
        <mesh>
          <coneGeometry args={[0.085, 0.22, 6]} />
          <meshStandardMaterial color="#FF9538" emissive="#FF6B18" emissiveIntensity={1.8} />
        </mesh>
        <pointLight ref={lightRef} position={[0, 0.12, 0]} color="#FFA84C" distance={2.2} intensity={1.1} />
      </group>
    </group>
  );
}

function SamovarProp() {
  const steamRef = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!steamRef.current) return;
    const t = clock.getElapsedTime();
    steamRef.current.children.forEach((c, i) => {
      const cy = (t * 0.5 + i * 0.35) % 1;
      c.position.y = cy * 0.28;
      c.scale.setScalar(0.6 + cy * 0.7);
    });
  });
  return (
    <group>
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.22, 0.25, 0.08, 12]} />
        <meshStandardMaterial color="#A88352" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.1, 0.24, 12]} />
        <meshStandardMaterial color="#C89B45" metalness={0.65} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.34, 0]} castShadow>
        <sphereGeometry args={[0.095, 12, 10]} />
        <meshStandardMaterial color="#D8AD54" metalness={0.65} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.45, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.055, 0.09, 10]} />
        <meshStandardMaterial color="#C89B45" metalness={0.65} roughness={0.3} />
      </mesh>
      <group ref={steamRef} position={[0, 0.52, 0]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[i === 1 ? 0.015 : -0.01, 0, 0]}>
            <sphereGeometry args={[0.022, 6, 6]} />
            <meshBasicMaterial color="#FFFFFF" transparent opacity={0.4} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function PineGroveProp() {
  return (
    <group>
      {[
        [-0.14, 0, 0.92],
        [0.16, 0.12, 0.75],
      ].map(([x, z, s], idx) => (
        <group key={idx} position={[x, 0, z]} scale={s}>
          <mesh position={[0, 0.16, 0]} castShadow>
            <cylinderGeometry args={[0.035, 0.05, 0.32, 6]} />
            <meshStandardMaterial color={WOOD_DARK} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.42, 0]} castShadow>
            <coneGeometry args={[0.24, 0.44, 7]} />
            <meshStandardMaterial color="#3E7A56" flatShading roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.65, 0]} castShadow>
            <coneGeometry args={[0.17, 0.38, 7]} />
            <meshStandardMaterial color="#4D8E66" flatShading roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function FlowerRingProp() {
  const colors = ['#E65F70', '#F4C95D', '#9B72CF', '#F6F1E7', '#F28F52', '#E65F70'];
  return (
    <group>
      {colors.map((c, i) => {
        const a = (i / colors.length) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22]}>
            <mesh position={[0, 0.08, 0]}>
              <cylinderGeometry args={[0.01, 0.012, 0.16, 5]} />
              <meshStandardMaterial color="#4F7D3A" />
            </mesh>
            <mesh position={[0, 0.17, 0]}>
              <dodecahedronGeometry args={[0.048, 0]} />
              <meshStandardMaterial color={c} roughness={0.6} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function StoneArchProp() {
  return (
    <group>
      {[-0.14, 0.14].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.13, 0.18, 0.13]} />
            <meshStandardMaterial color="#9E978B" flatShading roughness={0.92} />
          </mesh>
          <mesh position={[0, 0.24, 0]} castShadow>
            <boxGeometry args={[0.11, 0.14, 0.11]} />
            <meshStandardMaterial color="#B5AEA2" flatShading roughness={0.9} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[0.42, 0.08, 0.15]} />
        <meshStandardMaterial color="#8F887C" flatShading roughness={0.92} />
      </mesh>
    </group>
  );
}

const PROP_RENDERERS: Record<ValleyPropId, () => React.JSX.Element> = {
  campfire: CampfireProp,
  samovar: SamovarProp,
  pine_grove: PineGroveProp,
  flower_ring: FlowerRingProp,
  stone_arch: StoneArchProp,
};

function InteractiveProp({
  slotPos,
  onPress,
  children,
}: {
  slotPos: [number, number];
  onPress?: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<Group>(null);
  const pulse = useRef(0);

  useFrame((_, delta) => {
    if (!ref.current) return;
    if (pulse.current > 0.001) {
      pulse.current = Math.max(0, pulse.current - Math.min(delta, 0.05) * 2.8);
      const lift = Math.sin(pulse.current * Math.PI) * 0.22;
      const scale = 1 + Math.sin(pulse.current * Math.PI) * 0.14;
      ref.current.position.y = lift;
      ref.current.scale.setScalar(scale);
    } else {
      ref.current.position.y = 0;
      ref.current.scale.setScalar(1);
    }
  });

  return (
    <group
      position={[slotPos[0], 0, slotPos[1]]}
      onClick={(e: { stopPropagation: () => void }) => {
        e.stopPropagation();
        pulse.current = 1;
        onPress?.();
      }}
    >
      <group ref={ref}>{children}</group>
    </group>
  );
}

export function CustomValleyProps({
  placed,
  onPropPress,
}: {
  placed: PlacedValleyProp[];
  onPropPress?: (id: ValleyPropId) => void;
}) {
  return (
    <group>
      {placed.map((item) => {
        const slotPos = VALLEY_PROP_SLOTS[item.slot % VALLEY_PROP_SLOTS.length] ?? [0, 2.8];
        const Comp = PROP_RENDERERS[item.id];
        if (!Comp) return null;
        return (
          <InteractiveProp
            key={item.id}
            slotPos={slotPos}
            onPress={onPropPress ? () => onPropPress(item.id) : undefined}
          >
            <Comp />
          </InteractiveProp>
        );
      })}
    </group>
  );
}
