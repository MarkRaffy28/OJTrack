import Constants from "expo-constants";

import { useState } from "react";
import { Image, Linking, ScrollView, StyleSheet, View } from "react-native";
import { Appbar, Avatar, Divider, Icon, Surface, Text } from "react-native-paper";

import { SafeView } from "@/components/ui/SafeView";
import { AppView } from "@/components/ui/AppView";
import { ICON_SIZES } from "@/constants/icons.constants";
import { useBackNavigation } from "@/hooks/useBackNavigation";
import { useTheme } from "@/store/settings.store";
import { getInitials } from "@/utils/string.util";

const IMAGE_BASE_URL = "https://ojtrack.online/team-images";

const OBJECTIVES = [
  "Simplify OJT activity tracking and documentation",
  "Improve the organization and accessibility of training records",
  "Help monitor student training progress",
  "Provide a more structured approach to OJT management",
];

type Person = {
  name: string;
  role: string;
  image?: string;
};

const DEVELOPERS: Person[] = [
  {
    name: "Mark Raffy D. Romero",
    role: "Project Manager / Lead Developer",
    image: "romero.jpg",
  },
  {
    name: "Jhelene C. Manalastas",
    role: "UI/UX Designer / Documenter",
    image: "manalastas.jpg",
  },
  {
    name: "Christian Mark C. Rasco",
    role: "Communications Coordinator / QA Tester",
    image: "rasco.jpg",
  },
];

const PROJECT_INFO = [
  { label: "Project Type", value: "Academic Capstone" },
  {
    label: "Institution",
    value: "Ilocos Sur Polytechnic State College - Sta. Maria Campus",
  },
  { label: "Academic Year", value: "2026-2027" },
];

type ContactLink = { text: string; url?: string };

const CONTACT: { icon: string; label: string; links: ContactLink[] }[] = [
  {
    icon: "email-outline",
    label: "Email",
    links: [{ text: "ojtrack.ccs@gmail.com", url: "mailto:ojtrack.ccs@gmail.com" }],
  },
  {
    icon: "map-marker-outline",
    label: "Address",
    links: [{ text: "Poblacion Sur, Sta. Maria, Ilocos Sur" }],
  },
  {
    icon: "web",
    label: "Website",
    links: [
      { text: "ojtrack.online", url: "https://ojtrack.online" },
      { text: "web.ojtrack.online", url: "https://web.ojtrack.online" },
    ],
  },
];

const SPECIAL_THANKS: Person[] = [
  { name: "Junel B. Ventura, MIT", role: "Capstone Adviser", image: "ventura.jpg" },
  {
    name: "Cherry Lynn D. Navato, MIT",
    role: "Client / OJT Coordinator",
    image: "navato.jpg",
  },
  {
    name: "Jeffrey U. Rapanut, MIT",
    role: "OJT Coordinator / Sponsor / Panel Member",
    image: "rapanut.jpg",
  },
  { name: "Vladimir T. Tabuyo, MIT", role: "Panel Member", image: "tabuyo.jpg" },
  {
    name: "Arnumir Lara R. Mangantulao, PhD",
    role: "English Critic",
    image: "mangantulao.jpg",
  },
  {
    name: "Jessie James S. Sangalang, PhD",
    role: "Statistician",
    image: "sangalang.jpg",
  },
  {
    name: "Don Francis C. Prado, MIT",
    role: "Capstone Instructor / Program Head",
    image: "prado.jpg",
  },
  {
    name: "Aurelio Jonathan S. Pagatpatan, MIT",
    role: "College Dean / Panel Chairman",
    image: "pagatpatan.jpg",
  },
];
const ADDITIONAL_CREDITS: Person[] = [
  {
    name: "Katherine Mae V. Guzman",
    role: "OJTrack Ionic UI/UX Designer",
    image: "guzman.jpg",
  },
  {
    name: "Samantha Nicole B. Lumpaodan",
    role: "OJTrack Ionic Documenter",
    image: "lumpaodan.jpg",
  },
];

const openLink = (url: string) => {
  Linking.openURL(url).catch(() => {});
};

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
      <Avatar.Image
        size={size}
        source={{ uri: `${IMAGE_BASE_URL}/${image}` }}
        onError={() => setFailed(true)}
      />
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

function PersonRow({ name, role, image }: Person) {
  const theme = useTheme();

  return (
    <View style={styles.personRow}>
      <PersonAvatar name={name} image={image} />

      <View style={styles.personText}>
        <Text variant="bodyMedium" style={styles.thanksName}>
          {name}
        </Text>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {role}
        </Text>
      </View>
    </View>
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

  const { goBack } = useBackNavigation();

  return (
    <SafeView>
      <Appbar.Header elevated statusBarHeight={0}>
        <Appbar.BackAction onPress={() => goBack("/(tabs)/profile")} />
        <Appbar.Content title="About OJTrack" />
      </Appbar.Header>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <AppView style={styles.content}>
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
              <PersonRow key={person.name} {...person} />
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

                  {item.links.map((link) =>
                    link.url ? (
                      <Text
                        key={link.text}
                        variant="bodyMedium"
                        onPress={() => openLink(link.url!)}
                        accessibilityRole="link"
                        style={[styles.link, { color: theme.colors.primary }]}
                      >
                        {link.text}
                      </Text>
                    ) : (
                      <Text key={link.text} variant="bodyMedium">
                        {link.text}
                      </Text>
                    ),
                  )}
                </View>
              </View>
            ))}
          </Section>

          <Section icon="heart-outline" title="Special Thanks">
            {SPECIAL_THANKS.map((person) => (
              <PersonRow key={person.name} {...person} />
            ))}
          </Section>

          <Section icon="handshake-outline" title="Additional Credits">
            {ADDITIONAL_CREDITS.map((person) => (
              <PersonRow key={person.name} {...person} />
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
        </AppView>
      </ScrollView>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 32,
  },
  content: {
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
  link: {
    textDecorationLine: "underline",
    alignSelf: "flex-start",
  },
  footer: {
    textAlign: "center",
    marginTop: 8,
  },
});
