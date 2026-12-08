import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { SpiritAccessoryId, SpiritColorId } from '@kac/shared';
import { Canvas } from './r3f';
import { MountainSpirit } from './MountainSpirit';
import { SceneBoundary } from './Valley';
import type { SpiritMood } from './palette';
import { CompanionAvatar } from '../CompanionAvatar';

const SIZES = { sm: 64, lg: 168, hero: 220 } as const;

interface Props {
  size?: keyof typeof SIZES;
  mood?: SpiritMood;
  accessory?: SpiritAccessoryId;
  spiritColor?: SpiritColorId;
}

/**
 * The 3D companion on its own, for screens other than the valley. Falls back to
 * the 2D avatar when the device cannot draw 3D.
 */
export function SpiritView({ size = 'lg', mood = 'idle', accessory = 'none', spiritColor = 'sage' }: Props) {
  const box = SIZES[size];
  const camera =
    size === 'sm'
      ? { position: [0, 0.12, 1.9] as [number, number, number], fov: 38 }
      : { position: [0, 0.55, 3.15] as [number, number, number], fov: 38 };

  return (
    <View
      style={[
        styles.frame,
        { width: box, height: box, borderRadius: size === 'sm' ? box / 2 : 28 },
      ]}
    >
      <SceneBoundary fallback={<CompanionAvatar size={size} animateMode={mood === 'thinking' || mood === 'sleepy' ? 'idle' : mood} />}>
        <Canvas style={styles.canvas} camera={camera}>
          <hemisphereLight args={['#EEF7F2', '#9DB89E', 0.6]} />
          <directionalLight position={[2.2, 4.2, 3]} intensity={1.45} color="#FFF5E2" />
          <directionalLight position={[-2.0, 2.2, -2]} intensity={0.45} color="#B8D9EE" />
          <MountainSpirit
            mood={mood}
            accessory={accessory}
            spiritColor={spiritColor}
            position={[0, size === 'sm' ? -0.97 : -0.75, 0]}
          />
        </Canvas>
      </SceneBoundary>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: '#E8F0E9' },
  canvas: { flex: 1 },
});
