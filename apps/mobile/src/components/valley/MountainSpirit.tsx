import React, { useRef } from 'react';
import { useFrame } from './r3f';
import type { Group, Mesh, MeshStandardMaterial, PointLight } from 'three';
import { MOOD_GLOW, SpiritMood } from './palette';

interface Props {
  mood: SpiritMood;
  position?: [number, number, number];
  onPress?: () => void;
}

/**
 * Hawrê v2 — soft, round mountain-spring spirit.
 *
 * Design goals:
 * - Big head / small body proportions so it reads as cute and friendly
 * - Large expressive eyes with highlights
 * - Soft rounded shapes, warm glowing core
 * - Clear mood animation (idle float, listening lean, speaking bounce, celebrate hop)
 * - Still light enough for low-end phones (simple geometries only)
 */
export function MountainSpirit({ mood, position = [0, 0, 0], onPress }: Props) {
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const head = useRef<Group>(null);
  const leftEye = useRef<Mesh>(null);
  const rightEye = useRef<Mesh>(null);
  const leftPupil = useRef<Mesh>(null);
  const rightPupil = useRef<Mesh>(null);
  const core = useRef<MeshStandardMaterial>(null);
  const glow = useRef<PointLight>(null);
  const cheekL = useRef<MeshStandardMaterial>(null);
  const cheekR = useRef<MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!root.current || !body.current || !head.current) return;

    // --- Base motion -------------------------------------------------------
    let y = 0.55 + Math.sin(t * 1.5) * 0.04;
    let bodySquash = 1;
    let headBob = 0;
    let tilt = 0;
    let lookY = 0;
    let glowStrength = 0.55 + Math.sin(t * 1.1) * 0.08;
    let cheekOpacity = 0.45;

    if (mood === 'speaking') {
      // Quick bounce while talking
      bodySquash = 1 + Math.sin(t * 11) * 0.05;
      headBob = Math.sin(t * 11) * 0.03;
      glowStrength = 0.85 + Math.abs(Math.sin(t * 7)) * 0.25;
      cheekOpacity = 0.7;
    } else if (mood === 'listening') {
      // Lean in, eyes a bit wider, soft glow
      tilt = 0.18;
      lookY = 0.08;
      glowStrength = 0.75;
      cheekOpacity = 0.55;
    } else if (mood === 'celebrate') {
      // Happy hop
      y += Math.abs(Math.sin(t * 5.5)) * 0.32;
      bodySquash = 1 - Math.abs(Math.cos(t * 5.5)) * 0.08;
      headBob = Math.sin(t * 5.5) * 0.05;
      glowStrength = 1.05;
      cheekOpacity = 0.85;
    } else {
      // Idle: gentle look-around
      lookY = Math.sin(t * 0.35) * 0.28;
    }

    root.current.position.y = y;
    body.current.scale.set(
      1 / Math.sqrt(bodySquash),
      bodySquash,
      1 / Math.sqrt(bodySquash),
    );
    body.current.rotation.z += (tilt - body.current.rotation.z) * 0.12;
    head.current.position.y = 0.42 + headBob;
    head.current.rotation.y = lookY;

    // Blink ~every 3.4 s for 0.11 s
    const blink = t % 3.4 < 0.11 ? 0.12 : mood === 'listening' ? 1.15 : 1;
    leftEye.current?.scale.set(1, blink, 1);
    rightEye.current?.scale.set(1, blink, 1);

    // Subtle pupil drift when idle
    if (mood === 'idle') {
      const px = Math.sin(t * 0.6) * 0.012;
      const py = Math.cos(t * 0.45) * 0.008;
      leftPupil.current?.position.set(-0.13 + px, 0.03 + py, 0.43);
      rightPupil.current?.position.set(0.13 + px, 0.03 + py, 0.43);
    } else {
      leftPupil.current?.position.set(-0.13, 0.03, 0.43);
      rightPupil.current?.position.set(0.13, 0.03, 0.43);
    }

    if (core.current) core.current.emissiveIntensity = glowStrength;
    if (glow.current) glow.current.intensity = glowStrength * 0.3;
    if (cheekL.current) cheekL.current.opacity = cheekOpacity;
    if (cheekR.current) cheekR.current.opacity = cheekOpacity;
  });

  const handlePress = onPress
    ? (e: { stopPropagation: () => void }) => {
        e.stopPropagation();
        onPress();
      }
    : undefined;

  // Soft cream-green body, warm core
  const BODY = '#A8C9B0';
  const BODY_SHADOW = '#7FA88A';
  const HEAD = '#C5DCC9';
  const LEAF = '#4F8A5B';
  const LEAF_TIP = '#6BB07A';
  const EYE_WHITE = '#F8F6F0';
  const PUPIL = '#1A2420';
  const BLUSH = '#F0A090';

  return (
    <group position={position}>
      {/* Soft contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <circleGeometry args={[0.38, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.12} />
      </mesh>

      <group ref={root} onClick={handlePress}>
      <group ref={body}>
        {/* ---- Body (rounded pear) ---- */}
        <mesh position={[0, 0.18, 0]} castShadow>
          <sphereGeometry args={[0.38, 20, 16]} />
          <meshStandardMaterial color={BODY} roughness={0.7} />
        </mesh>
        {/* Slightly darker underside for volume */}
        <mesh position={[0, 0.06, 0]} scale={[0.92, 0.55, 0.92]}>
          <sphereGeometry args={[0.38, 16, 12]} />
          <meshStandardMaterial color={BODY_SHADOW} roughness={0.85} />
        </mesh>

        {/* Glowing heart / core */}
        {/* Sits on the chest below the head, so its light does not wash out the face. */}
        <mesh position={[0, 0.12, 0.33]}>
          <sphereGeometry args={[0.07, 12, 12]} />
          <meshStandardMaterial
            ref={core}
            color={MOOD_GLOW[mood]}
            emissive={MOOD_GLOW[mood]}
            emissiveIntensity={1}
            roughness={0.3}
          />
        </mesh>
        <pointLight
          ref={glow}
          position={[0, 0.08, 0.5]}
          color={MOOD_GLOW[mood]}
          distance={0.9}
          intensity={0.3}
        />

        {/* ---- Head (big, soft) ---- */}
        <group ref={head} position={[0, 0.42, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.42, 22, 18]} />
            <meshStandardMaterial color={HEAD} roughness={0.65} />
          </mesh>

          {/* Soft ear-like nubs (adds personality) */}
          <mesh position={[-0.34, 0.18, -0.05]} rotation={[0, 0, 0.4]} scale={[0.55, 0.7, 0.5]}>
            <sphereGeometry args={[0.16, 12, 10]} />
            <meshStandardMaterial color={BODY} roughness={0.7} />
          </mesh>
          <mesh position={[0.34, 0.18, -0.05]} rotation={[0, 0, -0.4]} scale={[0.55, 0.7, 0.5]}>
            <sphereGeometry args={[0.16, 12, 10]} />
            <meshStandardMaterial color={BODY} roughness={0.7} />
          </mesh>

          {/* Leaf sprout on top */}
          <mesh position={[0.02, 0.44, -0.05]} rotation={[0.15, 0.3, -0.2]}>
            <coneGeometry args={[0.07, 0.22, 6]} />
            <meshStandardMaterial color={LEAF} roughness={0.8} />
          </mesh>
          <mesh position={[-0.06, 0.4, 0.02]} rotation={[-0.1, -0.4, 0.35]}>
            <coneGeometry args={[0.055, 0.16, 5]} />
            <meshStandardMaterial color={LEAF_TIP} roughness={0.8} />
          </mesh>

          {/* ---- Eyes (large, friendly) ---- */}
          {/* Eye whites */}
          <mesh ref={leftEye} position={[-0.14, 0.04, 0.36]}>
            <sphereGeometry args={[0.11, 14, 12]} />
            <meshStandardMaterial color={EYE_WHITE} roughness={0.25} />
          </mesh>
          <mesh ref={rightEye} position={[0.14, 0.04, 0.36]}>
            <sphereGeometry args={[0.11, 14, 12]} />
            <meshStandardMaterial color={EYE_WHITE} roughness={0.25} />
          </mesh>

          {/* Pupils */}
          <mesh ref={leftPupil} position={[-0.13, 0.03, 0.43]}>
            <sphereGeometry args={[0.05, 12, 10]} />
            <meshStandardMaterial color={PUPIL} roughness={0.2} />
          </mesh>
          <mesh ref={rightPupil} position={[0.13, 0.03, 0.43]}>
            <sphereGeometry args={[0.05, 12, 10]} />
            <meshStandardMaterial color={PUPIL} roughness={0.2} />
          </mesh>

          {/* Eye highlights */}
          <mesh position={[-0.11, 0.075, 0.485]}>
            <sphereGeometry args={[0.028, 8, 8]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={[0.17, 0.075, 0.485]}>
            <sphereGeometry args={[0.028, 8, 8]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          {/* Tiny secondary highlights */}
          <mesh position={[-0.15, 0.005, 0.478]}>
            <sphereGeometry args={[0.012, 6, 6]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={[0.13, 0.005, 0.478]}>
            <sphereGeometry args={[0.012, 6, 6]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>

          {/* Soft blush cheeks */}
          <mesh position={[-0.26, -0.08, 0.3]}>
            <sphereGeometry args={[0.07, 10, 8]} />
            <meshStandardMaterial
              ref={cheekL}
              color={BLUSH}
              transparent
              opacity={0.45}
              roughness={0.9}
            />
          </mesh>
          <mesh position={[0.26, -0.08, 0.3]}>
            <sphereGeometry args={[0.07, 10, 8]} />
            <meshStandardMaterial
              ref={cheekR}
              color={BLUSH}
              transparent
              opacity={0.45}
              roughness={0.9}
            />
          </mesh>

          {/* Tiny soft mouth (subtle smile) */}
          <mesh position={[0, -0.1, 0.405]} rotation={[0.2, 0, Math.PI]} scale={[1, 0.35, 0.6]}>
            <torusGeometry args={[0.06, 0.012, 6, 12, Math.PI]} />
            <meshStandardMaterial color="#5A6B60" roughness={0.6} />
          </mesh>
        </group>
      </group>
      </group>
    </group>
  );
}
