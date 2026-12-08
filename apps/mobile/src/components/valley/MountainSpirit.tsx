import React, { useRef } from 'react';
import { useFrame } from './r3f';
import type { Group, Mesh, MeshStandardMaterial, PointLight } from 'three';
import { MOOD_GLOW, SpiritMood } from './palette';

interface Props {
  mood: SpiritMood;
  position?: [number, number, number];
  onPress?: () => void;
}

const STONE = '#8E918A';
const MOSS = '#6E9A48';
const MOSS_DARK = '#557A37';
const EYE = '#1E2421';

/**
 * Hawrê, a small spirit of moss and stone, built from simple shapes so it stays
 * light on low-end phones. Moods change its glow and how it moves.
 */
export function MountainSpirit({ mood, position = [0, 0, 0], onPress }: Props) {
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const leftEye = useRef<Mesh>(null);
  const rightEye = useRef<Mesh>(null);
  const core = useRef<MeshStandardMaterial>(null);
  const glow = useRef<PointLight>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!root.current || !body.current) return;

    // Base float, then each mood adds its own motion.
    let y = 0.62 + Math.sin(t * 1.6) * 0.05;
    let squash = 1;
    let tilt = 0;
    let glowStrength = 0.9 + Math.sin(t * 1.2) * 0.15;

    if (mood === 'speaking') {
      squash = 1 + Math.sin(t * 12) * 0.04;
      glowStrength = 1.3 + Math.abs(Math.sin(t * 6)) * 0.5;
    } else if (mood === 'listening') {
      tilt = 0.14;
      glowStrength = 1.2;
    } else if (mood === 'celebrate') {
      y += Math.abs(Math.sin(t * 5)) * 0.35;
      squash = 1 - Math.abs(Math.cos(t * 5)) * 0.06;
      glowStrength = 1.6;
    }

    root.current.position.y = y;
    body.current.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    body.current.rotation.z += (tilt - body.current.rotation.z) * 0.1;
    // Look a little around the valley when idle.
    body.current.rotation.y = mood === 'idle' ? Math.sin(t * 0.4) * 0.35 : body.current.rotation.y * 0.9;

    // Blink for about 0.12 s every 3.6 s.
    const blink = t % 3.6 < 0.12 ? 0.1 : mood === 'listening' ? 1.2 : 1;
    leftEye.current?.scale.set(1, blink, 1);
    rightEye.current?.scale.set(1, blink, 1);

    if (core.current) core.current.emissiveIntensity = glowStrength;
    if (glow.current) glow.current.intensity = glowStrength * 0.6;
  });

  const handlePress = onPress
    ? (e: { stopPropagation: () => void }) => {
        e.stopPropagation();
        onPress();
      }
    : undefined;

  return (
    <group position={position}>
      {/* Soft shadow on the ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.5, 20]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.18} />
      </mesh>

      <group ref={root} onClick={handlePress}>
        <group ref={body}>
          {/* Stone body */}
          <mesh>
            <icosahedronGeometry args={[0.55, 1]} />
            <meshStandardMaterial color={STONE} flatShading roughness={0.95} />
          </mesh>
          {/* Moss cap */}
          <mesh position={[0, 0.08, 0]}>
            <sphereGeometry args={[0.58, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.6]} />
            <meshStandardMaterial color={MOSS} flatShading roughness={1} />
          </mesh>
          {/* Sprout on top */}
          <mesh position={[0.08, 0.66, 0]} rotation={[0, 0, -0.5]}>
            <coneGeometry args={[0.07, 0.26, 5]} />
            <meshStandardMaterial color={MOSS_DARK} flatShading />
          </mesh>
          <mesh position={[-0.08, 0.64, 0]} rotation={[0, 0, 0.6]}>
            <coneGeometry args={[0.06, 0.2, 5]} />
            <meshStandardMaterial color={MOSS} flatShading />
          </mesh>

          {/* Glowing core showing through the chest */}
          <mesh position={[0, -0.12, 0.47]}>
            <icosahedronGeometry args={[0.11, 0]} />
            <meshStandardMaterial
              ref={core}
              color={MOOD_GLOW[mood]}
              emissive={MOOD_GLOW[mood]}
              emissiveIntensity={1}
              flatShading
            />
          </mesh>
          <pointLight ref={glow} position={[0, -0.1, 0.7]} color={MOOD_GLOW[mood]} distance={1.4} intensity={0.6} />

          {/* Eyes */}
          <mesh ref={leftEye} position={[-0.17, 0.12, 0.49]}>
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshStandardMaterial color={EYE} roughness={0.3} />
          </mesh>
          <mesh ref={rightEye} position={[0.17, 0.12, 0.49]}>
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshStandardMaterial color={EYE} roughness={0.3} />
          </mesh>
          <mesh position={[-0.15, 0.15, 0.555]}>
            <sphereGeometry args={[0.022, 6, 6]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={[0.19, 0.15, 0.555]}>
            <sphereGeometry args={[0.022, 6, 6]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          {/* Cheeks */}
          <mesh position={[-0.3, 0.0, 0.44]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshBasicMaterial color="#E8907E" transparent opacity={0.6} />
          </mesh>
          <mesh position={[0.3, 0.0, 0.44]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshBasicMaterial color="#E8907E" transparent opacity={0.6} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
