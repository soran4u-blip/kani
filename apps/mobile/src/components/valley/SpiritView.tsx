import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Canvas } from './r3f';
import { MountainSpirit } from './MountainSpirit';
import { SceneBoundary } from './Valley';
import type { SpiritMood } from './palette';
import { CompanionAvatar } from '../CompanionAvatar';

const SIZES = { sm: 64, lg: 168, hero: 220 } as const;

interface Props {
  size?: keyof typeof SIZES;
  mood?: SpiritMood;
}

/**
 * The 3D companion on its own, for screens other than the valley. Falls back to
 * the 2D avatar when the device cannot draw 3D.
 */
export function SpiritView({ size = 'lg', mood = 'idle' }: Props) {
  const box = SIZES[size];
  // Camera framing for the new softer proportions (bigger head, lower center of mass).
  const camera =
    size === 'sm'
      ? { position: [0, 0.35, 1.9] as [number, number, number], fov: 38 }
      : { position: [0, 0.55, 3.15] as [number, number, number], fov: 38 };

  return (
    <View style={[styles.frame, { width: box, height: box, borderRadius: size === 'sm' ? box / 2 : 28 }]}>
      <SceneBoundary fallback={<CompanionAvatar size={size} animateMode={mood} />}>
        <Canvas style={styles.canvas} camera={camera}>
          <ambientLight intensity={0.95} />
          <directionalLight position={[2.2, 4.2, 3]} intensity={1.55} />
          <directionalLight position={[-1.5, 2, -1]} intensity={0.35} />
          {/* Spirit floats ~0.55 above origin; shift down so it sits centred. */}
          <MountainSpirit mood={mood} position={[0, -0.55, 0]} />
        </Canvas>
      </SceneBoundary>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: '#E8F0E9' },
  canvas: { flex: 1 },
});
