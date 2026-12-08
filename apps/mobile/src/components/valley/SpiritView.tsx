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
  // The camera looks at the origin and the spirit is centred on it. Small views
  // frame the face; large ones show the whole spirit and its shadow.
  const camera =
    size === 'sm'
      ? { position: [0, 0.2, 2.05] as [number, number, number], fov: 40 }
      : { position: [0, 0.6, 3.4] as [number, number, number], fov: 40 };

  return (
    <View style={[styles.frame, { width: box, height: box, borderRadius: size === 'sm' ? box / 2 : 28 }]}>
      <SceneBoundary fallback={<CompanionAvatar size={size} animateMode={mood} />}>
        <Canvas style={styles.canvas} camera={camera}>
          <ambientLight intensity={0.9} />
          <directionalLight position={[2, 4, 3]} intensity={1.6} />
          {/* The spirit floats about 0.62 above its group, so lower the group to centre it. */}
          <MountainSpirit mood={mood} position={[0, -0.62, 0]} />
        </Canvas>
      </SceneBoundary>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: '#E7EFE4' },
  canvas: { flex: 1 },
});
