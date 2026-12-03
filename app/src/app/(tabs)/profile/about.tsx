import Constants from "expo-constants";

import { useState } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { Appbar, Avatar, Divider, Icon, Surface, Text } from "react-native-paper";

import { SafeView } from "@/components/ui/SafeView";
import { ICON_SIZES } from "@/constants/icons.constants";
import { useRouterBack } from "@/hooks/useRouterBack";
import { CONTENT_MAX_WIDTH } from "@/constants/responsive.constants";
import { useTheme } from "@/store/settings.store";
import { getInitials } from "@/utils/string.util";

const OBJECTIVES = [
  "Simplify OJT activity tracking and documentation",
  "Improve the organization and accessibility of training records",
  "Help monitor student training progress",
  "Provide a more structured approach to OJT management",
];

type Person = {
  name: string;
  image?: string;
};

type Thanks = Person & {
  role: string;
};

const DEVELOPERS: Person[] = [
  { name: "Mark Raffy D. Romero", image: "https://ojtrack.online/team-images/romero.jpg" },
  { name: "Jhelene C. Manalastas", image: "https://ojtrack.online/team-images/manalastas.jpg" },
  { name: "Christian Mark C. Rasco", image: "https://ojtrack.online/team-images/rasco.jpg" },
];

const PROJECT_INFO = [
  { label: "Project Type", value: "Academic Capstone" },
  {
    label: "Institution",
    value: "Ilocos Sur Polytechnic State College - Sta. Maria Campus",
  },
  { label: "Academic Year", value: "2026-2027" },
];

const CONTACT = [
  { icon: "email-outline", label: "Email", value: "ojtrack.ccs@gmail.com" },
  {
    icon: "map-marker-outline",
    label: "Address",
    value: "Poblacion Sur, Sta. Maria, Ilocos Sur",
  },
  { icon: "web", label: "Website", value: "www.ojtrack.online \nweb.ojtrack.online" },
];

const SPECIAL_THANKS: Thanks[] = [
  {
    name: "Junel B. Ventura, MIT",
    role: "Capstone Adviser",
    image: "https://ojtrack.online/team-images/ventura.jpg",
  },
  {
    name: "Cherry Lynn D. Navato, MIT",
    role: "Client / OJT Coordinator",
    image: "https://ojtrack.online/team-images/navato.jpg",
  },
  {
    name: "Jeffrey U. Rapanut, MIT",
    role: "OJT Coordinator / Sponsor / Panel Member",
    image: "https://ojtrack.online/team-images/rapanut.jpg",
  },
  {
    name: "Vladimir T. Tabuyo, MIT",
    role: "Panel Member",
    image: "https://ojtrack.online/team-images/tabuyo.jpg",
  },
  {
    name: "Arnumir Lara R. Mangantulao, PhD",
    role: "English Critic",
    image: "https://ojtrack.online/team-images/mangantulao.jpg",
  },
  {
    name: "Jessie James S. Sangalang, PhD",
    role: "Statistician",
    image: "https://ojtrack.online/team-images/sangalang.jpg",
  },
  {
    name: "Don Francis C. Prado, MIT",
    role: "Capstone Instructor / Program Head",
    image: "https://ojtrack.online/team-images/prado.jpg",
  },
  {
    name: "Aurelio Jonathan S. Pagatpatan, MIT",
    role: "College Dean / Panel Chairman",
    image: "https://ojtrack.online/team-images/pagatpatan.jpg",
  },
];

type PersonAvatarProps = {
  name: string;
  image?: string;
  size?: number;
};

function PersonAvatar({ name, image, size = 60 }: PersonAvatarProps) {
  const theme = useTheme();
  const [failed, setFailed] = useState(false);

  if (image && !failed) {
    return (
      <Avatar.Image size={size} source={{ uri: image }} onError={() => setFailed(true)} />
    );
  }

  return (
    <Avatar.Text
      size={size}
      label={getInitials(name)}
      style={{ backgroundColor: theme.colors.secondaryContainer }}
      color={theme.colors.onSecondaryContainer}
    />
  );
}

type SectionProps = {
  icon: string;
  title: string;
  children: React.ReactNode;
};

function Section({ icon, title, children }: SectionProps) {
  const theme = useTheme();

  return (
    <Surface
      elevation={1}
      style={[styles.card, { backgroundColor: theme.colors.surface }]}
    >
      <View style={styles.sectionHeader}>
        <Icon source={icon} size={ICON_SIZES.lg} color={theme.colors.primary} />
        <Text variant="titleMedium" style={styles.sectionTitle}>
          {title}
        </Text>
      </View>
      {children}
    </Surface>
  );
}

type LabelValueRowProps = {
  label: string;
  value: string;
};

function LabelValueRow({ label, value }: LabelValueRowProps) {
  const theme = useTheme();

  return (
    <View style={styles.row}>
      <Text
        variant="bodyMedium"
        style={[styles.rowLabel, { color: theme.colors.onSurfaceVariant }]}
      >
        {label}
      </Text>

      <Text variant="bodyMedium" style={styles.rowValue}>
        {value}
      </Text>
    </View>
  );
}

export default function About() {
  const theme = useTheme();

  const { goBack } = useRouterBack();

  return (
    <SafeView>
      <Appbar.Header elevated statusBarHeight={0}>
        <Appbar.BackAction onPress={() => goBack("/(tabs)/profile")} />
        <Appbar.Content title="About OJTrack" />
      </Appbar.Header>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <Surface elevation={0} style={[styles.headerCard]}>
            <Image source={require("../../../../assets/icon.png")} style={styles.logo} />

            <Text
              variant="headlineMedium"
              style={[styles.appName, { color: theme.colors.onPrimaryContainer }]}
            >
              OJTrack
            </Text>

            <View style={[styles.versionChip, { backgroundColor: theme.colors.primary }]}>
              <Text variant="labelMedium" style={{ color: theme.colors.onPrimary }}>
                Version {Constants.expoConfig?.version}
              </Text>
            </View>
          </Surface>

          <Section icon="information-outline" title="About OJTrack">
            <Text variant="bodyMedium" style={styles.body}>
              OJTrack is a student-developed application designed to help streamline and
              organize the monitoring and documentation of On-the-Job Training (OJT)
              activities. It provides tools for tracking training progress, managing
              records, and maintaining relevant training information in one centralized
              platform.
            </Text>
          </Section>

          <Section icon="bullseye-arrow" title="Project Objectives">
            {OBJECTIVES.map((objective) => (
              <View key={objective} style={styles.objectiveRow}>
                <Icon
                  source="check-circle-outline"
                  size={ICON_SIZES.md}
                  color={theme.colors.primary}
                />
                <Text variant="bodyMedium" style={styles.objectiveText}>
                  {objective}
                </Text>
              </View>
            ))}
          </Section>

          <Section icon="code-braces" title="Development Information">
            {PROJECT_INFO.map((item) => (
              <LabelValueRow key={item.label} label={item.label} value={item.value} />
            ))}

            <Divider style={styles.divider} />

            <Text
              variant="labelLarge"
              style={[styles.subheading, { color: theme.colors.primary }]}
            >
              Developed By
            </Text>

            {DEVELOPERS.map((person) => (
              <View key={person.name} style={styles.personRow}>
                <PersonAvatar name={person.name} image={person.image} />
                
                <Text variant="bodyMedium" style={styles.personText}>
                  {person.name}
                </Text>
              </View>
            ))}
          </Section>

          <Section icon="phone-outline" title="Contact">
            {CONTACT.map((item) => (
              <View key={item.label} style={styles.contactRow}>
                <Icon
                  source={item.icon}
                  size={ICON_SIZES.md}
                  color={theme.colors.primary}
                />

                <View style={styles.personText}>
                  <Text
                    variant="labelSmall"
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    {item.label}
                  </Text>

                  <Text variant="bodyMedium">{item.value}</Text>
                </View>
              </View>
            ))}
          </Section>

          <Section icon="heart-outline" title="Special Thanks">
            {SPECIAL_THANKS.map((item, index) => (
              <View key={index} style={styles.personRow}>
                <PersonAvatar name={item.name} image={item.image} />

                <View style={styles.personText}>
                  <Text variant="bodyMedium" style={styles.thanksName}>
                    {item.name}
                  </Text>

                  <Text
                    variant="bodySmall"
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    {item.role}
                  </Text>
                </View>
              </View>
            ))}
          </Section>

          <Section icon="school-outline" title="Acknowledgements">
            <Text variant="bodyMedium" style={styles.body}>
              Developed as part of the academic requirements for the completion of the
              capstone project. This application represents the team's effort to apply
              their knowledge and skills in software development to address challenges in
              OJT monitoring and documentation.
            </Text>
          </Section>

          <Text
            variant="bodySmall"
            style={[styles.footer, { color: theme.colors.onSurfaceVariant }]}
          >
            {"\u00A9"} {new Date().getFullYear()} OJTrack. All rights reserved.
          </Text>
        </View>
      </ScrollView>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 32,
  },
  content: {
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 16,
  },
  headerCard: {
    alignItems: "center",
    borderRadius: 28,
    paddingVertical: 28,
    paddingHorizontal: 16,
  },
  logo: {
    width: 120,
    height: 120,
    borderRadius: 16,
    marginBottom: 16,
  },
  appName: {
    fontWeight: "700",
  },
  versionChip: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  card: {
    borderRadius: 16,
    padding: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontWeight: "600",
  },
  body: {
    lineHeight: 22,
    textAlign: "justify",
  },
  objectiveRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 8,
  },
  objectiveText: {
    flex: 1,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 16,
    paddingVertical: 6,
  },
  rowLabel: {
    flexShrink: 0,
    marginVertical: "auto",
  },
  rowValue: {
    flex: 1,
    textAlign: "right",
  },
  divider: {
    marginVertical: 12,
  },
  subheading: {
    marginBottom: 8,
  },
  personRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
  },
  personText: {
    flex: 1,
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 6,
  },
  thanksName: {
    fontWeight: "600",
  },
  footer: {
    textAlign: "center",
    marginTop: 8,
  },
});
