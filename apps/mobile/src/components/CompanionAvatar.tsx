import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { COMPANION } from '@kac/shared';
import { colors, radii } from '../theme/tokens';

interface CompanionAvatarProps {
  size?: 'sm' | 'lg' | 'hero';
  animateMode?: 'idle' | 'speaking' | 'listening' | 'celebrate';
}

/**
 * Soft 2D fallback for the companion.
 * Draws a simple friendly face so it still feels like Hawrê when 3D is unavailable.
 */
export function CompanionAvatar({
  size = 'lg',
  animateMode = 'idle',
}: CompanionAvatarProps) {
  const bob = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const useNativeDriver = Platform.OS !== 'web';

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, {
          toValue: -6,
          duration: 1800,
          useNativeDriver,
        }),
        Animated.timing(bob, {
          toValue: 0,
          duration: 1800,
          useNativeDriver,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [bob, useNativeDriver]);

  useEffect(() => {
    if (animateMode === 'speaking' || animateMode === 'listening' || animateMode === 'celebrate') {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, {
            toValue: animateMode === 'celebrate' ? 1.16 : 1.1,
            duration: animateMode === 'speaking' ? 420 : 700,
            useNativeDriver,
          }),
          Animated.timing(pulse, {
            toValue: 1,
            duration: animateMode === 'speaking' ? 420 : 700,
            useNativeDriver,
          }),
        ]),
      );
      loop.start();
      return () => loop.stop();
    }
    pulse.setValue(1);
  }, [animateMode, pulse, useNativeDriver]);

  const boxSize = size === 'hero' ? 220 : size === 'lg' ? 168 : 64;
  const isSmall = size === 'sm';

  // Proportional face features
  const eyeSize = boxSize * 0.13;
  const pupilSize = eyeSize * 0.48;
  const highlightSize = eyeSize * 0.22;
  const cheekSize = boxSize * 0.11;
  const leafW = boxSize * 0.12;
  const leafH = boxSize * 0.2;

  const bodyColor = '#A8C9B0';
  const headColor = '#C5DCC9';
  const blush = '#F0A090';
  const leaf = '#4F8A5B';

  return (
    <Animated.View
      style={[
        styles.frame,
        {
          width: boxSize,
          height: boxSize,
          borderRadius: isSmall ? boxSize / 2 : radii.lg,
          borderColor: COMPANION.world.themeColor,
          transform: [{ translateY: bob }, { scale: pulse }],
          shadowColor: animateMode === 'listening' ? COMPANION.world.themeColor : '#000',
          shadowOpacity: animateMode === 'listening' ? 0.35 : 0.12,
          shadowRadius: animateMode === 'listening' ? 18 : 12,
          shadowOffset: { width: 0, height: 6 },
          elevation: animateMode === 'listening' ? 8 : 4,
        },
      ]}
    >
      {/* Soft body circle */}
      <View style={[styles.body, { backgroundColor: bodyColor }]} />

      {/* Head circle (slightly overlapping) */}
      <View
        style={[
          styles.head,
          {
            backgroundColor: headColor,
            width: boxSize * 0.78,
            height: boxSize * 0.78,
            top: boxSize * 0.06,
          },
        ]}
      />

      {/* Leaf sprout */}
      {!isSmall && (
        <View
          style={[
            styles.leaf,
            {
              width: leafW,
              height: leafH,
              backgroundColor: leaf,
              top: boxSize * 0.02,
              left: boxSize * 0.48,
              transform: [{ rotate: '-18deg' }],
            },
          ]}
        />
      )}

      {/* Eyes */}
      <View
        style={[
          styles.eye,
          {
            width: eyeSize,
            height: eyeSize,
            left: boxSize * 0.28,
            top: boxSize * 0.34,
          },
        ]}
      >
        <View
          style={[
            styles.pupil,
            {
              width: pupilSize,
              height: pupilSize,
              borderRadius: pupilSize / 2,
            },
          ]}
        />
        <View
          style={[
            styles.highlight,
            {
              width: highlightSize,
              height: highlightSize,
              borderRadius: highlightSize / 2,
              top: eyeSize * 0.12,
              left: eyeSize * 0.18,
            },
          ]}
        />
      </View>
      <View
        style={[
          styles.eye,
          {
            width: eyeSize,
            height: eyeSize,
            right: boxSize * 0.28,
            top: boxSize * 0.34,
          },
        ]}
      >
        <View
          style={[
            styles.pupil,
            {
              width: pupilSize,
              height: pupilSize,
              borderRadius: pupilSize / 2,
            },
          ]}
        />
        <View
          style={[
            styles.highlight,
            {
              width: highlightSize,
              height: highlightSize,
              borderRadius: highlightSize / 2,
              top: eyeSize * 0.12,
              left: eyeSize * 0.18,
            },
          ]}
        />
      </View>

      {/* Cheeks */}
      {!isSmall && (
        <>
          <View
            style={[
              styles.cheek,
              {
                width: cheekSize,
                height: cheekSize * 0.7,
                left: boxSize * 0.16,
                top: boxSize * 0.5,
                backgroundColor: blush,
              },
            ]}
          />
          <View
            style={[
              styles.cheek,
              {
                width: cheekSize,
                height: cheekSize * 0.7,
                right: boxSize * 0.16,
                top: boxSize * 0.5,
                backgroundColor: blush,
              },
            ]}
          />
        </>
      )}

      {/* Soft smile */}
      {!isSmall && (
        <View
          style={[
            styles.smile,
            {
              width: boxSize * 0.16,
              height: boxSize * 0.06,
              top: boxSize * 0.58,
            },
          ]}
        />
      )}

      {/* Name tag */}
      {!isSmall && (
        <View style={[styles.tag, { backgroundColor: COMPANION.world.themeColor }]}>
          <Text style={styles.tagText}>
            {COMPANION.name.ckb} • {COMPANION.name.en}
          </Text>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    borderWidth: 2.5,
    backgroundColor: '#E8F0E9',
    position: 'relative',
    alignItems: 'center',
  },
  body: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 999,
  },
  head: {
    position: 'absolute',
    borderRadius: 999,
    alignSelf: 'center',
  },
  leaf: {
    position: 'absolute',
    borderTopLeftRadius: 999,
    borderTopRightRadius: 999,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  },
  eye: {
    position: 'absolute',
    backgroundColor: '#F8F6F0',
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pupil: {
    backgroundColor: '#1A2420',
  },
  highlight: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
  },
  cheek: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.55,
  },
  smile: {
    position: 'absolute',
    borderBottomWidth: 2.5,
    borderBottomColor: '#5A6B60',
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
    borderRadius: 20,
  },
  tag: {
    position: 'absolute',
    bottom: 8,
    alignSelf: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  tagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
});
