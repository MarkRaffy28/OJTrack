import { ComponentProps } from "react";
import { View } from "react-native";
import { Tabs } from "expo-router";
import { PlatformPressable } from "expo-router/react-navigation";
import { Icon } from "react-native-paper";
import { IconSource } from "react-native-paper/lib/typescript/components/Icon";

import { QRTabButton } from "@/components/navigation/QRTabButton";
import { useReportReminders } from "@/hooks/app/useReportReminders";
import { useReportTemplates } from "@/hooks/app/useReportTemplates";
import { useAuthUser } from "@/store/auth.store";
import { useTabLayoutStyles } from "@/styles/tabLayout.styles";

type TabScreenOptions = ComponentProps<typeof Tabs.Screen>["options"];

const getTabOptions = (
  title: string,
  focusedIcon: IconSource,
  unfocusedIcon: IconSource,
): TabScreenOptions => {
  const styles = useTabLayoutStyles();

  return {
    title,
    tabBarIcon: ({ focused, size }) => (
      <View style={styles.tabScreen.view(focused)}>
        <Icon
          source={focused ? focusedIcon : unfocusedIcon}
          size={size}
          color={styles.tabScreen.icon(focused)}
        />
      </View>
    ),
  };
};

export default function TabLayout() {
  const styles = useTabLayoutStyles();
  const user = useAuthUser();

  const isStudent = user?.role === "student";
  const isSupervisor = user?.role === "supervisor";

  useReportTemplates();
  useReportReminders(isStudent);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: styles.tabBar.activeTint,
        tabBarLabelStyle: styles.tabBar.label,
        tabBarStyle: styles.tabBar.container,
        sceneStyle: styles.tabBar.scene,
        animation: "shift",

        tabBarButton: ({ ref, ...props }) => (
          <PlatformPressable {...props} android_ripple={{ color: undefined }} />
        ),
      }}
    >
      <Tabs.Screen name="home" options={getTabOptions("Home", "home", "home-outline")} />

      <Tabs.Screen
        name="reports"
        options={getTabOptions("Reports", "file-document", "file-document-outline")}
      />

      <Tabs.Screen
        name="qr"
        options={{
          title: "",
          tabBarButton: QRTabButton,
        }}
      />

      <Tabs.Protected guard={isStudent}>
        <Tabs.Screen
          name="attendance"
          options={getTabOptions(
            "Attendance",
            "calendar-check",
            "calendar-check-outline",
          )}
        />
      </Tabs.Protected>

      <Tabs.Protected guard={isSupervisor}>
        <Tabs.Screen
          name="trainees"
          options={getTabOptions("Trainees", "account-group", "account-group-outline")}
        />

        {/* Evaluation is a dedicated flow opened from a trainee profile, not a tab. */}
        <Tabs.Screen name="evaluations/[id]" options={{ href: null }} />
      </Tabs.Protected>

      <Tabs.Screen
        name="profile"
        options={getTabOptions("Profile", "account-circle", "account-circle-outline")}
      />
    </Tabs>
  );
}
