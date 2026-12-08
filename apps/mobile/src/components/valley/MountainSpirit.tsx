import React, { useEffect, useRef } from 'react';
import type { Group, Mesh, MeshStandardMaterial, PointLight } from 'three';
import type { SpiritAccessoryId, SpiritColorId } from '@kac/shared';
import { spiritColorFor } from '@kac/shared';
import { useFrame } from './r3f';
import { MOOD_GLOW, SpiritMood } from './palette';

interface Props {
  mood: SpiritMood;
  accessory?: SpiritAccessoryId;
  spiritColor?: SpiritColorId;
  pulseTick?: number;
  getVoiceLevel?: () => number;
  position?: [number, number, number];
  onPress?: () => void;
}

const BODY = '#A6C8AF';
const BODY_SHADOW = '#7BA386';
const HEAD = '#C5DCC9';
const MANTLE = '#6E9A7A';
const LEAF = '#4F8A5B';
const LEAF_TIP = '#6EB37D';
const GOLD_LEAF = '#E7B94B';
const GOLD_LEAF_TIP = '#F5D576';
const EYE_WHITE = '#F9F7F1';
const PUPIL = '#18221E';
const BLUSH = '#F09D8C';

const CROWN_ANGLES = [0, 1, 2, 3, 4].map((i) => (i / 5) * Math.PI * 2);
const CROWN_COLORS = ['#F6B9C9', '#FCE3EC', '#F7C9B6', '#F6B9C9', '#FCE3EC'];

/**
 * Hawrê v3 — expressive, multi-part mountain-spring spirit.
 * Features articulated arms, dynamic mouth & brow expressions, gaze drift,
 * breathing/mood kinematics, and unlockable valley accessories.
 */
export function MountainSpirit({
  mood,
  accessory = 'none',
  spiritColor = 'sage',
  pulseTick = 0,
  getVoiceLevel,
  position = [0, 0, 0],
  onPress,
}: Props) {
  const palette = spiritColorFor(spiritColor);
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const head = useRef<Group>(null);
  const armL = useRef<Group>(null);
  const armR = useRef<Group>(null);
  const earL = useRef<Mesh>(null);
  const earR = useRef<Mesh>(null);
  const browL = useRef<Mesh>(null);
  const browR = useRef<Mesh>(null);
  const leftEye = useRef<Mesh>(null);
  const rightEye = useRef<Mesh>(null);
  const leftPupil = useRef<Mesh>(null);
  const rightPupil = useRef<Mesh>(null);
  const smileMouth = useRef<Mesh>(null);
  const openMouth = useRef<Mesh>(null);
  const core = useRef<MeshStandardMaterial>(null);
  const glow = useRef<PointLight>(null);
  const cheekL = useRef<MeshStandardMaterial>(null);
  const cheekR = useRef<MeshStandardMaterial>(null);
  const scarfTail = useRef<Mesh>(null);
  const charmOrb = useRef<Group>(null);
  const pulse = useRef(0.85);
  const smoothVoice = useRef(0);
  const blinkClock = useRef(0);
  const nextBlink = useRef(3.1);
  const blinkRemaining = useRef(0);

  useEffect(() => {
    if (pulseTick && pulseTick > 0) {
      pulse.current = 1;
    }
  }, [pulseTick]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);
    const lerpK = 1 - Math.exp(-8 * dt);
    if (!root.current || !body.current || !head.current) return;

    let tapHop = 0;
    let tapWave = 0;
    if (pulse.current > 0.001) {
      pulse.current = Math.max(0, pulse.current - dt * 2.2);
      const s = Math.sin(pulse.current * Math.PI);
      tapHop = s * 0.24;
      tapWave = s * 0.65;
    }

    // --- Target pose per mood ---
    let y = 0.55 + Math.sin(t * 1.6) * 0.04 + tapHop;
    let bodySquash = 1 + Math.sin(t * 1.6) * 0.015 - tapHop * 0.18;
    let headBob = 0;
    let tilt = 0;
    let headTiltX = 0;
    let headTiltZ = 0;
    let lookY = 0;
    let glowStrength = 0.6 + Math.sin(t * 1.2) * 0.08 + tapWave * 0.6;
    let cheekOpacity = 0.44 + tapWave * 0.3;
    let armLRotZ = 0.25 + Math.sin(t * 1.6) * 0.05 + tapWave;
    let armRRotZ = -0.25 - Math.sin(t * 1.6) * 0.05 - tapWave;
    let armRRotX = 0;
    let browLift = 0;
    let browTilt = 0;
    let mouthOpenScale = 0.01;
    let smileScaleY = 0.36;

    const rawVoice = getVoiceLevel ? getVoiceLevel() : 0;
    smoothVoice.current += (rawVoice - smoothVoice.current) * Math.min(1, dt * 18);
    const v = smoothVoice.current;

    if (mood === 'speaking') {
      const talkDrive = v > 0.02 ? v : 0.35 + Math.abs(Math.sin(t * 11)) * 0.45;
      bodySquash = 1 + Math.sin(t * 9) * 0.025 + talkDrive * 0.04;
      headBob = Math.sin(t * 9) * 0.014 + talkDrive * 0.028;
      glowStrength = 0.85 + talkDrive * 0.48;
      cheekOpacity = 0.6 + talkDrive * 0.2;
      armLRotZ = 0.42 + Math.sin(t * 6.5) * 0.18 + talkDrive * 0.25;
      armRRotZ = -0.42 - Math.cos(t * 6.5) * 0.18 - talkDrive * 0.25;
      mouthOpenScale = 0.18 + talkDrive * 1.1;
      smileScaleY = 0.14;
      browLift = 0.01 + talkDrive * 0.015;
    } else if (mood === 'listening') {
      tilt = 0.14 + v * 0.08;
      headTiltX = -0.06 - v * 0.05;
      lookY = 0.06;
      glowStrength = 0.78 + v * 0.32;
      cheekOpacity = 0.56 + v * 0.14;
      armLRotZ = 0.14;
      armRRotZ = -0.14;
      browLift = 0.022 + v * 0.012;
      browTilt = 0.16;
      mouthOpenScale = 0.2;
      smileScaleY = 0.26;
    } else if (mood === 'thinking') {
      tilt = -0.1;
      headTiltX = -0.14;
      lookY = -0.22;
      glowStrength = 0.7 + Math.sin(t * 3.2) * 0.25;
      cheekOpacity = 0.35;
      armLRotZ = 0.18;
      armRRotZ = -0.95;
      armRRotX = -0.55;
      browLift = 0.015;
      browTilt = -0.14;
      mouthOpenScale = 0.08;
      smileScaleY = 0.15;
    } else if (mood === 'celebrate') {
      y += Math.abs(Math.sin(t * 5.8)) * 0.34;
      bodySquash = 1 - Math.abs(Math.cos(t * 5.8)) * 0.09;
      headBob = Math.sin(t * 5.8) * 0.045;
      glowStrength = 1.15;
      cheekOpacity = 0.85;
      armLRotZ = 1.25 + Math.sin(t * 9) * 0.25;
      armRRotZ = -1.25 - Math.sin(t * 9) * 0.25;
      browLift = 0.028;
      mouthOpenScale = 0.55;
      smileScaleY = 0.55;
    } else if (mood === 'sleepy') {
      y = 0.5 + Math.sin(t * 0.9) * 0.025;
      bodySquash = 1 + Math.sin(t * 0.9) * 0.02;
      headTiltX = 0.12;
      glowStrength = 0.35 + Math.sin(t * 0.9) * 0.06;
      cheekOpacity = 0.3;
      armLRotZ = 0.12;
      armRRotZ = -0.12;
      browLift = -0.015;
    } else {
      // Small, slow head movements make idle feel attentive without becoming distracting.
      lookY = Math.sin(t * 0.38) * 0.26;
      headTiltZ = Math.sin(t * 0.31) * 0.025;
    }

    root.current.position.y += (y - root.current.position.y) * lerpK;
    // Ease body squash between moods instead of snapping on state changes.
    const bodyScaleX = 1 / Math.sqrt(bodySquash);
    body.current.scale.x += (bodyScaleX - body.current.scale.x) * lerpK;
    body.current.scale.y += (bodySquash - body.current.scale.y) * lerpK;
    body.current.scale.z += (bodyScaleX - body.current.scale.z) * lerpK;
    body.current.rotation.z += (tilt - body.current.rotation.z) * lerpK;

    head.current.position.y = 0.42 + headBob;
    head.current.rotation.y += (lookY - head.current.rotation.y) * lerpK;
    head.current.rotation.x += (headTiltX - head.current.rotation.x) * lerpK;
    head.current.rotation.z += (headTiltZ - head.current.rotation.z) * lerpK;

    if (armL.current && armR.current) {
      armL.current.rotation.z += (armLRotZ - armL.current.rotation.z) * lerpK;
      armR.current.rotation.z += (armRRotZ - armR.current.rotation.z) * lerpK;
      armR.current.rotation.x += (armRRotX - armR.current.rotation.x) * lerpK;
    }

    if (earL.current && earR.current) {
      const earBase = mood === 'sleepy' ? 0.65 : mood === 'celebrate' ? 0.22 : 0.4;
      const earSway = mood === 'idle' ? Math.sin(t * 1.25) * 0.035 : 0;
      earL.current.rotation.z += (earBase + earSway - earL.current.rotation.z) * lerpK;
      earR.current.rotation.z += (-earBase - earSway - earR.current.rotation.z) * lerpK;
    }

    if (browL.current && browR.current) {
      const leftBrowY = 0.165 + browLift;
      const rightBrowY = 0.165 + browLift;
      const leftBrowRotation = 0.08 + browTilt;
      const rightBrowRotation = -0.08 - browTilt;
      browL.current.position.y += (leftBrowY - browL.current.position.y) * lerpK;
      browR.current.position.y += (rightBrowY - browR.current.position.y) * lerpK;
      browL.current.rotation.z += (leftBrowRotation - browL.current.rotation.z) * lerpK;
      browR.current.rotation.z += (rightBrowRotation - browR.current.rotation.z) * lerpK;
    }

    // Natural, irregular blinks rather than a visibly repeating timer.
    blinkClock.current += dt;
    if (blinkClock.current >= nextBlink.current) {
      blinkClock.current = 0;
      blinkRemaining.current = 0.14;
      const variation = (Math.sin(t * 12.9898) + 1) * 0.5;
      nextBlink.current = 2.7 + variation * 2.8;
    }
    blinkRemaining.current = Math.max(0, blinkRemaining.current - dt);
    const isBlinking = blinkRemaining.current > 0;
    const eyeScaleY = isBlinking
      ? 0.1
      : mood === 'sleepy'
        ? 0.48
        : mood === 'listening'
          ? 1.14
          : 1;
    // Keep blinks crisp, but ease the wider listening/sleepy eye poses.
    const eyeLerpK = isBlinking ? 1 : lerpK;
    if (leftEye.current) {
      leftEye.current.scale.y += (eyeScaleY - leftEye.current.scale.y) * eyeLerpK;
    }
    if (rightEye.current) {
      rightEye.current.scale.y += (eyeScaleY - rightEye.current.scale.y) * eyeLerpK;
    }
    // Pupils follow the eyelids so a blink reads as a complete eye closure.
    if (leftPupil.current) {
      leftPupil.current.scale.y += (eyeScaleY - leftPupil.current.scale.y) * eyeLerpK;
    }
    if (rightPupil.current) {
      rightPupil.current.scale.y += (eyeScaleY - rightPupil.current.scale.y) * eyeLerpK;
    }

    // Gaze drift
    if (mood === 'thinking') {
      leftPupil.current?.position.set(-0.14, 0.055, 0.43);
      rightPupil.current?.position.set(0.12, 0.055, 0.43);
    } else if (mood === 'idle') {
      const px = Math.sin(t * 0.42) * 0.022;
      const py = Math.cos(t * 0.33) * 0.014;
      leftPupil.current?.position.set(-0.13 + px, 0.03 + py, 0.43);
      rightPupil.current?.position.set(0.13 + px, 0.03 + py, 0.43);
    } else {
      leftPupil.current?.position.set(-0.13, 0.03, 0.43);
      rightPupil.current?.position.set(0.13, 0.03, 0.43);
    }

    if (openMouth.current) {
      const targetMouthScale = Math.max(0.01, mouthOpenScale);
      openMouth.current.scale.y += (targetMouthScale - openMouth.current.scale.y) * lerpK;
      openMouth.current.visible = openMouth.current.scale.y > 0.05;
    }
    if (smileMouth.current) {
      smileMouth.current.scale.y += (smileScaleY - smileMouth.current.scale.y) * lerpK;
    }

    if (core.current) core.current.emissiveIntensity = glowStrength;
    if (glow.current) glow.current.intensity = glowStrength * 0.35;
    if (cheekL.current) cheekL.current.opacity = cheekOpacity;
    if (cheekR.current) cheekR.current.opacity = cheekOpacity;

    if (scarfTail.current) {
      scarfTail.current.rotation.z = -0.25 + Math.sin(t * 2.1) * 0.1;
    }
    if (charmOrb.current) {
      charmOrb.current.position.set(
        -0.55 + Math.sin(t * 1.3) * 0.05,
        0.38 + Math.cos(t * 1.8) * 0.07,
        0.2,
      );
      charmOrb.current.rotation.y = t * 0.8;
    }
  });

  const handlePress = onPress
    ? (e: { stopPropagation: () => void }) => {
        e.stopPropagation();
        onPress();
      }
    : undefined;

  const goldLeaves = accessory === 'gold_sprout';

  return (
    <group position={position}>
      {/* Soft grounded contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} receiveShadow>
        <circleGeometry args={[0.42, 24]} />
        <meshBasicMaterial color="#0D1914" transparent opacity={0.16} depthWrite={false} />
      </mesh>

      <group ref={root} onClick={handlePress}>
        <group ref={body}>
          {/* ---- Primary body (rounded moss-stone silhouette) ---- */}
          <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
            <sphereGeometry args={[0.38, 22, 18]} />
            <meshStandardMaterial color={palette.body} roughness={0.72} metalness={0.02} />
          </mesh>
          <mesh position={[0, 0.05, 0]} scale={[0.92, 0.56, 0.92]} castShadow>
            <sphereGeometry args={[0.38, 18, 14]} />
            <meshStandardMaterial color={palette.bodyShadow} roughness={0.86} />
          </mesh>

          {/* Tiny moss flecks give the soft stone silhouette a more organic finish. */}
          {[
            [-0.22, 0.19, 0.285],
            [0.22, 0.22, 0.285],
            [-0.27, 0.04, 0.235],
            [0.27, 0.08, 0.235],
            [-0.12, -0.015, 0.34],
            [0.13, -0.005, 0.34],
          ].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y, z]} scale={i % 2 === 0 ? 1 : 0.78}>
              <dodecahedronGeometry args={[0.024, 0]} />
              <meshStandardMaterial color={palette.mantle} roughness={0.95} />
            </mesh>
          ))}

          {/* Mossy shoulder mantle / collar */}
          <mesh position={[0, 0.33, 0]} rotation={[Math.PI / 2 + 0.08, 0, 0]} castShadow>
            <torusGeometry args={[0.28, 0.055, 10, 22]} />
            <meshStandardMaterial color={palette.mantle} roughness={0.82} />
          </mesh>

          {/* Optional Tea-House Scarf accessory */}
          {accessory === 'tea_scarf' && (
            <group>
              <mesh position={[0, 0.36, 0.01]} rotation={[Math.PI / 2 + 0.05, 0, 0]} castShadow>
                <torusGeometry args={[0.3, 0.062, 10, 24]} />
                <meshStandardMaterial color="#B94B32" roughness={0.8} />
              </mesh>
              <mesh ref={scarfTail} position={[0.2, 0.2, 0.25]} rotation={[0.15, 0.2, -0.25]} castShadow>
                <boxGeometry args={[0.1, 0.28, 0.04]} />
                <meshStandardMaterial color="#D66844" roughness={0.82} />
              </mesh>
            </group>
          )}

          {/* Stone amulet ring + glowing heart core */}
          <mesh position={[0, 0.12, 0.33]}>
            <torusGeometry args={[0.085, 0.016, 8, 18]} />
            <meshStandardMaterial color="#C8AE7D" roughness={0.35} metalness={0.45} />
          </mesh>
          <mesh position={[0, 0.12, 0.335]}>
            <sphereGeometry args={[0.065, 14, 14]} />
            <meshStandardMaterial
              ref={core}
              color={MOOD_GLOW[mood]}
              emissive={MOOD_GLOW[mood]}
              emissiveIntensity={0.8}
              roughness={0.25}
            />
          </mesh>
          <pointLight
            ref={glow}
            position={[0, 0.1, 0.52]}
            color={MOOD_GLOW[mood]}
            distance={1.1}
            intensity={0.3}
          />

          {/* Articulated left & right arms */}
          <group ref={armL} position={[-0.36, 0.24, 0.04]}>
            <mesh position={[-0.06, -0.08, 0.02]} rotation={[0, 0, 0.3]} scale={[0.7, 1.15, 0.7]} castShadow>
              <sphereGeometry args={[0.095, 12, 10]} />
              <meshStandardMaterial color={palette.body} roughness={0.72} />
            </mesh>
          </group>
          <group ref={armR} position={[0.36, 0.24, 0.04]}>
            <mesh position={[0.06, -0.08, 0.02]} rotation={[0, 0, -0.3]} scale={[0.7, 1.15, 0.7]} castShadow>
              <sphereGeometry args={[0.095, 12, 10]} />
              <meshStandardMaterial color={palette.body} roughness={0.72} />
            </mesh>
          </group>

          {/* Optional orbiting Lantern Charm accessory */}
          {accessory === 'lantern_charm' && (
            <group ref={charmOrb} position={[-0.55, 0.38, 0.2]}>
              <mesh position={[0, 0.08, 0]}>
                <cylinderGeometry args={[0.04, 0.06, 0.03, 6]} />
                <meshStandardMaterial color="#8A6A45" roughness={0.45} metalness={0.5} />
              </mesh>
              <mesh>
                <boxGeometry args={[0.09, 0.11, 0.09]} />
                <meshStandardMaterial
                  color="#FFE08C"
                  emissive="#FFAD42"
                  emissiveIntensity={1.6}
                  roughness={0.25}
                />
              </mesh>
              <mesh position={[0, -0.07, 0]}>
                <cylinderGeometry args={[0.05, 0.03, 0.025, 6]} />
                <meshStandardMaterial color="#8A6A45" roughness={0.45} metalness={0.5} />
              </mesh>
            </group>
          )}

          {/* ---- Head ---- */}
          <group ref={head} position={[0, 0.42, 0]}>
            <mesh castShadow receiveShadow>
              <sphereGeometry args={[0.42, 24, 20]} />
              <meshStandardMaterial color={palette.head} roughness={0.62} />
            </mesh>

            {/* Expressive ear-nubs */}
            <mesh
              ref={earL}
              position={[-0.34, 0.19, -0.04]}
              rotation={[0, 0, 0.4]}
              scale={[0.56, 0.74, 0.5]}
              castShadow
            >
              <sphereGeometry args={[0.16, 12, 10]} />
              <meshStandardMaterial color={palette.body} roughness={0.72} />
            </mesh>
            <mesh
              ref={earR}
              position={[0.34, 0.19, -0.04]}
              rotation={[0, 0, -0.4]}
              scale={[0.56, 0.74, 0.5]}
              castShadow
            >
              <sphereGeometry args={[0.16, 12, 10]} />
              <meshStandardMaterial color={palette.body} roughness={0.72} />
            </mesh>

            {/* Leaf sprout (turns golden when gold_sprout is equipped) */}
            <mesh position={[0.02, 0.45, -0.04]} rotation={[0.15, 0.3, -0.2]} castShadow>
              <coneGeometry args={[0.072, 0.24, 7]} />
              <meshStandardMaterial
                color={goldLeaves ? GOLD_LEAF : LEAF}
                roughness={goldLeaves ? 0.35 : 0.78}
                metalness={goldLeaves ? 0.45 : 0}
              />
            </mesh>
            <mesh position={[-0.06, 0.41, 0.02]} rotation={[-0.1, -0.4, 0.35]} castShadow>
              <coneGeometry args={[0.056, 0.17, 6]} />
              <meshStandardMaterial
                color={goldLeaves ? GOLD_LEAF_TIP : LEAF_TIP}
                roughness={goldLeaves ? 0.35 : 0.78}
                metalness={goldLeaves ? 0.4 : 0}
              />
            </mesh>

            {/* Optional Blossom Crown accessory */}
            {accessory === 'blossom_crown' && (
              <group position={[0, 0.32, 0.02]} rotation={[0.18, 0, 0]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.25, 0.018, 6, 20]} />
                  <meshStandardMaterial color="#588A4C" roughness={0.8} />
                </mesh>
                {CROWN_ANGLES.map((a, i) => (
                  <mesh key={i} position={[Math.cos(a) * 0.25, 0.02, Math.sin(a) * 0.25]}>
                    <dodecahedronGeometry args={[0.052, 0]} />
                    <meshStandardMaterial color={CROWN_COLORS[i]} roughness={0.6} />
                  </mesh>
                ))}
              </group>
            )}

            {/* Eyebrows */}
            <mesh ref={browL} position={[-0.14, 0.165, 0.37]} rotation={[0, 0, 0.08]}>
              <capsuleGeometry args={[0.012, 0.065, 4, 8]} />
              <meshStandardMaterial color="#4A6353" roughness={0.7} />
            </mesh>
            <mesh ref={browR} position={[0.14, 0.165, 0.37]} rotation={[0, 0, -0.08]}>
              <capsuleGeometry args={[0.012, 0.065, 4, 8]} />
              <meshStandardMaterial color="#4A6353" roughness={0.7} />
            </mesh>

            {/* Eyes */}
            <mesh ref={leftEye} position={[-0.14, 0.04, 0.36]}>
              <sphereGeometry args={[0.11, 14, 12]} />
              <meshStandardMaterial color={EYE_WHITE} roughness={0.22} />
            </mesh>
            <mesh ref={rightEye} position={[0.14, 0.04, 0.36]}>
              <sphereGeometry args={[0.11, 14, 12]} />
              <meshStandardMaterial color={EYE_WHITE} roughness={0.22} />
            </mesh>

            {/* Pupils */}
            <mesh ref={leftPupil} position={[-0.13, 0.03, 0.43]}>
              <sphereGeometry args={[0.052, 12, 10]} />
              <meshStandardMaterial color={PUPIL} roughness={0.18} />
            </mesh>
            <mesh ref={rightPupil} position={[0.13, 0.03, 0.43]}>
              <sphereGeometry args={[0.052, 12, 10]} />
              <meshStandardMaterial color={PUPIL} roughness={0.18} />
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
                opacity={0.44}
                roughness={0.9}
              />
            </mesh>
            <mesh position={[0.26, -0.08, 0.3]}>
              <sphereGeometry args={[0.07, 10, 8]} />
              <meshStandardMaterial
                ref={cheekR}
                color={BLUSH}
                transparent
                opacity={0.44}
                roughness={0.9}
              />
            </mesh>

            {/* Smile + dynamic speaking mouth */}
            <mesh
              ref={smileMouth}
              position={[0, -0.1, 0.405]}
              rotation={[0.2, 0, Math.PI]}
              scale={[1, 0.36, 0.6]}
            >
              <torusGeometry args={[0.06, 0.013, 6, 14, Math.PI]} />
              <meshStandardMaterial color="#4B5D51" roughness={0.55} />
            </mesh>
            <mesh ref={openMouth} position={[0, -0.105, 0.408]} visible={false}>
              <sphereGeometry args={[0.042, 12, 10]} />
              <meshStandardMaterial color="#583B3A" roughness={0.6} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
