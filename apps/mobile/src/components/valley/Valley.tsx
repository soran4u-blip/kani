import React, { Component, ReactNode, useMemo, useRef } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import type { DecorationId, Season, TimeOfDay, ValleyObject } from '@kac/shared';
import { Canvas } from './r3f';
import { ValleyScene } from './ValleyScene';
import type { SpiritMood } from './palette';

interface ValleyProps {
  season: Season;
  time: TimeOfDay;
  newroz: boolean;
  mood: SpiritMood;
  objects: ValleyObject[];
  decorations?: DecorationId[];
  onSpiritPress?: () => void;
  onObjectPress?: (memoryId: string) => void;
  onDecorationPress?: (id: DecorationId) => void;
  /** Shown instead of the 3D valley when the device cannot draw it. */
  fallback: ReactNode;
}

/** Catches a failed GL context or scene error and shows the 2D fallback. */
export class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('[valley] 3D scene failed, showing 2D fallback:', error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** How far one pixel of horizontal drag turns the valley. */
const RADIANS_PER_PX = 0.008;
const MAX_TURN = Math.PI / 2.5;

/** The companion's 3D valley. Drag sideways to turn it; tap the spirit or an object. */
export function Valley({ fallback, ...scene }: ValleyProps) {
  const rotation = useRef(0);
  const dragStart = useRef(0);

  const pan = useMemo(
    () =>
      PanResponder.create({
        // Let taps through to the 3D scene; only claim clear sideways drags.
        onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderGrant: () => {
          dragStart.current = rotation.current;
        },
        onPanResponderMove: (_e, g) => {
          const next = dragStart.current + g.dx * RADIANS_PER_PX;
          rotation.current = Math.max(-MAX_TURN, Math.min(MAX_TURN, next));
        },
      }),
    [],
  );

  return (
    <View style={styles.frame} {...pan.panHandlers}>
      <SceneBoundary fallback={fallback}>
        <Canvas
          style={styles.canvas}
          camera={{ position: [0, 4, 10], fov: 42 }}
        >
          <ValleyScene {...scene} rotation={rotation} />
        </Canvas>
      </SceneBoundary>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, overflow: 'hidden' },
  canvas: { flex: 1 },
});
