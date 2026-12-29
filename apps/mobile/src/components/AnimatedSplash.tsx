import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { copy } from "@/lib/copy";
import { colors, type } from "@/lib/theme";

/** The first thing people see. The name fades in and rises, holds a moment, then the screen fades away. */
export const SPLASH_MIN_MS = 1400;

/** Show the splash until the app is ready AND it has been up long enough to be seen. */
export function splashVisible(
  appReady: boolean,
  minTimePassed: boolean,
): boolean {
  return !(appReady && minTimePassed);
}

export function AnimatedSplash({
  leaving,
  onShown,
}: {
  leaving: boolean;
  onShown?: () => void;
}) {
  const [name] = useState(() => new Animated.Value(0));
  const [line] = useState(() => new Animated.Value(0));
  const [screen] = useState(() => new Animated.Value(1));
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let off = false;
    AccessibilityInfo.isReduceMotionEnabled().then((on) => {
      if (off) return;
      setReduceMotion(on);
      if (on) {
        name.setValue(1);
        line.setValue(1);
        return;
      }
      Animated.sequence([
        Animated.timing(name, {
          toValue: 1,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(line, {
          toValue: 1,
          duration: 350,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    });
    return () => {
      off = true;
    };
  }, [name, line]);

  // Handing over from the phone's own splash: tell the app we are on screen.
  useEffect(() => {
    onShown?.();
  }, [onShown]);

  useEffect(() => {
    if (!leaving) return;
    Animated.timing(screen, {
      toValue: 0,
      duration: reduceMotion ? 0 : 250,
      useNativeDriver: true,
    }).start();
  }, [leaving, reduceMotion, screen]);

  return (
    <Animated.View
      pointerEvents={leaving ? "none" : "auto"}
      accessibilityLabel={copy.appName}
      style={[styles.screen, { opacity: screen }]}
    >
      <View style={styles.center}>
        <Animated.Text
          style={[
            styles.name,
            {
              opacity: name,
              transform: [
                {
                  translateY: name.interpolate({
                    inputRange: [0, 1],
                    outputRange: [12, 0],
                  }),
                },
              ],
            },
          ]}
        >
          {copy.appName}
        </Animated.Text>
        <Animated.View
          style={[
            styles.line,
            { opacity: line, transform: [{ scaleX: line }] },
          ]}
        />
        <Animated.View style={{ opacity: line }}>
          <Text style={styles.tag}>{copy.tagline}</Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.primary,
    zIndex: 10,
  },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  name: {
    ...type.title,
    fontSize: 44,
    lineHeight: 52,
    letterSpacing: 0.5,
    color: colors.onPrimary,
  },
  line: {
    width: 56,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.onPrimary,
  },
  tag: { ...type.body, color: colors.onPrimary, opacity: 0.85 },
});
