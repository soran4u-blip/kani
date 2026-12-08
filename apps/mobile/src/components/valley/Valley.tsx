import React, { Component, ReactNode, useEffect, useMemo, useRef } from 'react';
import { PanResponder, Platform, StyleSheet, View } from 'react-native';
import * as THREE from 'three';
import type {
  DecorationId,
  PlacedValleyProp,
  Season,
  SpiritAccessoryId,
  SpiritColorId,
  TimeOfDay,
  ValleyObject,
  ValleyPropId,
} from '@kac/shared';
import { Canvas } from './r3f';
import { ValleyScene, ValleyViewMode } from './ValleyScene';
import type { SpiritMood } from './palette';

interface ValleyProps {
  season: Season;
  time: TimeOfDay;
  newroz: boolean;
  mood: SpiritMood;
  accessory?: SpiritAccessoryId;
  spiritColor?: SpiritColorId;
  mode?: ValleyViewMode;
  focusTarget?: [number, number, number] | null;
  objects: ValleyObject[];
  decorations?: DecorationId[];
  placedProps?: PlacedValleyProp[];
  onSpiritPress?: () => void;
  onObjectPress?: (memoryId: string) => void;
  onDecorationPress?: (id: DecorationId) => void;
  onPropPress?: (id: ValleyPropId) => void;
  spiritPulseTick?: number;
  relightTick?: number;
  vitality?: number;
  storyChapters?: number;
  getVoiceLevel?: () => number;
  resetTick?: number;
  onCameraMoved?: (moved: boolean) => void;
  /** Shown instead of the 3D valley when the device cannot draw it. */
  fallback: ReactNode;
}

/** Catches a failed GL context or scene error and shows the 2D fallback. */
export class SceneBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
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

const RADIANS_PER_PX = 0.008;
const PITCH_PER_PX = 0.004;
const MAX_TURN = Math.PI / 2.2;

function detectSoftwareGl(): boolean {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

/**
 * The companion's 3D valley. Drag sideways to turn, drag vertically to tilt,
 * scroll to zoom, and tap the spirit, memory objects, or decorations.
 */
export function Valley({
  fallback,
  resetTick = 0,
  onCameraMoved,
  ...scene
}: ValleyProps) {
  const rotation = useRef(0);
  const pitch = useRef(0);
  const zoom = useRef(1);
  const dragStartRot = useRef(0);
  const dragStartPitch = useRef(0);
  const movedCbRef = useRef(onCameraMoved);
  movedCbRef.current = onCameraMoved;
  const isSoftGl = useMemo(() => detectSoftwareGl(), []);

  useEffect(() => {
    if (resetTick <= 0) return;
    rotation.current = 0;
    pitch.current = 0;
    zoom.current = 1;
    movedCbRef.current?.(false);
  }, [resetTick]);

  const checkMoved = () => {
    const moved =
      Math.abs(rotation.current) > 0.08 ||
      Math.abs(pitch.current) > 0.06 ||
      Math.abs(zoom.current - 1) > 0.06;
    movedCbRef.current?.(moved);
  };

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6,
        onPanResponderGrant: () => {
          dragStartRot.current = rotation.current;
          dragStartPitch.current = pitch.current;
        },
        onPanResponderMove: (_e, g) => {
          const nextRot = dragStartRot.current + g.dx * RADIANS_PER_PX;
          rotation.current = Math.max(-MAX_TURN, Math.min(MAX_TURN, nextRot));
          const nextPitch = dragStartPitch.current + g.dy * PITCH_PER_PX;
          pitch.current = Math.max(-0.32, Math.min(0.42, nextPitch));
          checkMoved();
        },
      }),
    [],
  );

  const webWheelProps =
    Platform.OS === 'web'
      ? {
          onWheel: (e: { deltaY: number }) => {
            zoom.current = Math.max(0.72, Math.min(1.4, zoom.current + e.deltaY * 0.0008));
            checkMoved();
          },
        }
      : {};

  return (
    <View style={styles.frame} {...pan.panHandlers} {...(webWheelProps as Record<string, unknown>)}>
      <SceneBoundary fallback={fallback}>
        <Canvas
          style={styles.canvas}
          shadows={!isSoftGl}
          camera={{ position: [0, 4, 10], fov: 42 }}
          onCreated={({ gl }) => {
            if (Platform.OS === 'web') {
              const targetDpr = isSoftGl
                ? 1
                : Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
              gl.setPixelRatio(targetDpr);
            }
            gl.outputColorSpace = THREE.SRGBColorSpace;
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.08;
            if (!isSoftGl) {
              gl.shadowMap.enabled = true;
              gl.shadowMap.type = THREE.PCFSoftShadowMap;
            }
          }}
        >
          <ValleyScene {...scene} rotation={rotation} pitch={pitch} zoom={zoom} />
        </Canvas>
      </SceneBoundary>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, overflow: 'hidden' },
  canvas: { flex: 1 },
});
