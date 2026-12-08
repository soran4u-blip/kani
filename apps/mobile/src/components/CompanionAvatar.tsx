import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { COMPANION } from '@kac/shared';
import { colors, radii } from '../theme/tokens';

interface CompanionAvatarProps {
  size?: 'sm' | 'lg' | 'hero';
  animateMode?: 'idle' | 'speaking' | 'listening' | 'celebrate';
}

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
    if (animateMode === 'speaking' || animateMode === 'listening') {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, {
            toValue: 1.12,
            duration: 800,
            useNativeDriver,
          }),
          Animated.timing(pulse, {
            toValue: 1,
            duration: 800,
            useNativeDriver,
          }),
        ]),
      );
      loop.start();
      return () => loop.stop();
    }
  }, [animateMode, pulse, useNativeDriver]);

  const boxSize = size === 'hero' ? 220 : size === 'lg' ? 168 : 64;

  return (
    <Animated.View
      style={[
        styles.frame,
        {
          width: boxSize,
          height: boxSize,
          borderRadius: size === 'sm' ? boxSize / 2 : radii.lg,
          borderColor: COMPANION.world.themeColor,
          transform: [{ translateY: bob }, { scale: pulse }],
          shadowColor: animateMode === 'listening' ? '#1B5E4A' : '#000',
          shadowOpacity: animateMode === 'listening' ? 0.4 : 0.12,
          shadowRadius: animateMode === 'listening' ? 20 : 12,
          shadowOffset: { width: 0, height: 6 },
          elevation: animateMode === 'listening' ? 8 : 4,
        },
      ]}
    >
      <View style={[styles.orb, { backgroundColor: COMPANION.world.themeColor }]} />
      {size !== 'sm' && (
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
    backgroundColor: colors.surfaceSoft,
    position: 'relative',
  },
  orb: {
    width: '100%',
    height: '100%',
    borderRadius: '50%',
    alignItems: 'center',
    justifyContent: 'center',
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
