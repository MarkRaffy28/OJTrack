import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";
import { ICON_SIZES } from "@/constants/icons.constants";
import { useTheme } from "@/store/settings.store";

type PasswordRequirement = {
  label: string;
  test: (password: string) => boolean;
};

const REQUIREMENTS: PasswordRequirement[] = [
  { label: "At least 8 characters", test: (pwd) => pwd.length >= 8 },
  { label: "Uppercase letter (A-Z)", test: (pwd) => /[A-Z]/.test(pwd) },
  { label: "Lowercase letter (a-z)", test: (pwd) => /[a-z]/.test(pwd) },
  { label: "Number (0-9)", test: (pwd) => /\d/.test(pwd) },
  { label: "Special character (!@#$%...)", test: (pwd) => /[^A-Za-z0-9]/.test(pwd) },
];

type Props = {
  password: string;
};

type RequirementRowProps = {
  label: string;
  met: boolean;
};

function RequirementRow({ label, met }: RequirementRowProps) {
  const theme = useTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (!met) {
      return;
    }
    Animated.sequence([
      Animated.timing(scale, {
        toValue: 1.35,
        duration: 100,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 4,
        tension: 140,
        useNativeDriver: true,
      }),
    ]).start();
  }, [met, scale]);

  return (
    <View style={styles.requirementRow}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <Icon
          source={met ? "check-circle" : "circle-outline"}
          size={ICON_SIZES.sm}
          color={met ? theme.colors.success : theme.colors.outlineVariant}
        />
      </Animated.View>
      <Text
        variant="bodySmall"
        style={[
          styles.requirementLabel,
          {
            color: met ? theme.colors.onSurface : theme.colors.onSurfaceVariant,
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

export function PasswordStrength({ password }: Props) {
  const theme = useTheme();

  const metRequirements = REQUIREMENTS.filter((req) => req.test(password)).length;
  const isStrong = metRequirements === REQUIREMENTS.length;

  const strengthColor = isStrong ? theme.colors.success : theme.colors.warning;
  const strengthLabel = isStrong ? "Strong" : metRequirements >= 3 ? "Good" : "Weak";

  const progress = useRef(
    new Animated.Value(metRequirements / REQUIREMENTS.length),
  ).current;
  const strongAnim = useRef(new Animated.Value(isStrong ? 1 : 0)).current;
  const labelOpacity = useRef(new Animated.Value(1)).current;
  const isFirstRender = useRef(true);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(progress, {
        toValue: metRequirements / REQUIREMENTS.length,
        duration: 250,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(strongAnim, {
        toValue: isStrong ? 1 : 0,
        duration: 250,
        useNativeDriver: false,
      }),
    ]).start();
  }, [metRequirements, isStrong, progress, strongAnim]);

  // Brief fade when the label text changes
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    labelOpacity.setValue(0.3);
    Animated.timing(labelOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [strengthLabel, labelOpacity]);

  const barWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  const barColor = strongAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [theme.colors.warning, theme.colors.success],
  });

  return (
    <View style={styles.root}>
      <View style={styles.meterRow}>
        <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
          Password strength
        </Text>
        <Animated.View style={{ opacity: labelOpacity }}>
          <Text
            variant="labelSmall"
            style={{
              color: strengthColor,
              fontWeight: "600",
            }}
          >
            {strengthLabel}
          </Text>
        </Animated.View>
      </View>

      <View style={[styles.meterBar, { backgroundColor: theme.colors.surfaceVariant }]}>
        <Animated.View
          style={[
            styles.meterFill,
            {
              width: barWidth,
              backgroundColor: barColor,
            },
          ]}
        />
      </View>

      <View style={styles.requirementsList}>
        {REQUIREMENTS.map((req) => (
          <RequirementRow key={req.label} label={req.label} met={req.test(password)} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 8,
    marginTop: 12,
    marginBottom: 16,
  },
  meterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  meterBar: {
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
  },
  meterFill: {
    height: "100%",
    borderRadius: 2,
  },
  requirementsList: {
    gap: 6,
    paddingTop: 4,
  },
  requirementRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  requirementLabel: {
    flex: 1,
  },
});
