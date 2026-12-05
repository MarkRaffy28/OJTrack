import Constants from "expo-constants";

import { ComponentProps, useCallback, useEffect, useRef, useState } from "react";
import {
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Button, Divider, Icon, List, Surface, Text } from "react-native-paper";
import { IconSource } from "react-native-paper/lib/typescript/components/Icon";
import { useMutation } from "@tanstack/react-query";

import { api } from "@/api";
import { AppView } from "@/components/ui/AppView";
import { Avatar } from "@/components/ui/Avatar";
import { Chip } from "@/components/ui/Chip";
import { ImageEditor, ImageEditorResult } from "@/components/media/ImageEditor";
import {
  ImageOptionsSheet,
  ImageOptionsSheetRef,
} from "@/components/ui/ImageOptionsSheet";
import { ListSubheader } from "@/components/paper/ListSubheader";
import { LogoutDialog } from "@/components/ui/LogoutDialog";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { SafeView } from "@/components/ui/SafeView";

import { ICON_SIZES } from "@/constants/icons.constants";
import { useAppUpdate } from "@/hooks/useAppUpdate";
import { useImage } from "@/hooks/useImage";
import { useRefreshUser } from "@/hooks/useRefreshUser";

import { useAppStore } from "@/store/app.store";
import { useAuthUser, useUpdateUser } from "@/store/auth.store";
import { useCameraImage, useClearCameraImage } from "@/store/camera.store";
import { useShowSnackbar } from "@/store/snackbar.store";
import { useTheme } from "@/store/settings.store";
import { ImagePickerResult } from "@/types/media.types";
import { getApiErrorMessage } from "@/utils/api.util";
import { getInitials } from "@/utils/string.util";

interface ProfileItemProps extends ComponentProps<typeof List.Item> {
  leftIcon: IconSource;
  destination?: string;
  onPress?: () => void;
}

function ProfileItem({
  leftIcon,
  destination = "",
  onPress,
  ...props
}: ProfileItemProps) {
  return (
    <List.Item
      {...props}
      left={(props) => <List.Icon {...props} icon={leftIcon} />}
      right={(props) => <List.Icon {...props} icon="chevron-right" />}
      onPress={onPress ?? (() => router.push(destination))}
    />
  );
}

export default function ProfileScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const cameraImage = useCameraImage();
  const clearCameraImage = useClearCameraImage();

  const showSnackbar = useShowSnackbar();

  const user = useAuthUser();
  const updateUser = useUpdateUser();

  const { latestVersion, latestBuild, buildNumber, downloadUrl } = useAppStore();
  const { openUpdateDialog } = useAppUpdate();
  const { refreshing, refreshUser } = useRefreshUser();

  const {
    image: editingImage,
    setImage: setEditingImage,
    clearImage: clearEditingImage,
  } = useImage();

  const [editingImageSize, setEditingImageSize] = useState<
    Pick<ImagePickerResult, "width" | "height"> | undefined
  >();

  const imageOptionsSheetRef = useRef<ImageOptionsSheetRef>(null);

  const [logoutVisible, setLogoutVisible] = useState(false);

  const isStudent = user?.role === "student";
  const isSupervisor = user?.role === "supervisor";

  const hasUpdate =
    buildNumber !== null && latestBuild !== null && buildNumber < latestBuild;

  useEffect(() => {
    if (!cameraImage) {
      return;
    }

    setEditingImage(cameraImage.uri);
    setEditingImageSize({ width: cameraImage.width, height: cameraImage.height });
    clearCameraImage();
  }, [cameraImage]);

  const handleChangePhoto = useCallback(() => {
    imageOptionsSheetRef.current?.present();
  }, []);

  const handleTakePhoto = useCallback(() => {
    imageOptionsSheetRef.current?.dismiss();
    router.push("camera");
  }, []);

  const mutation = useMutation({
    mutationFn: api.updateProfilePicture,

    onSuccess: ({ user }) => {
      updateUser(user);
      clearEditingImage();
      setEditingImageSize(undefined);

      showSnackbar("Profile picture updated successfully");
    },

    onError: (error) => {
      showSnackbar(getApiErrorMessage(error), "error");
    },
  });

  const handleImageComplete = useCallback(
    async (result: ImageEditorResult) => {
      const formData = new FormData();

      if (Platform.OS === "web") {
        const blob = await fetch(result.uri).then((response) => response.blob());
        formData.append("profile_picture", blob, "profile-picture.jpg");
      } else {
        formData.append("profile_picture", {
          uri: result.uri,
          name: "profile-picture.jpg",
          type: "image/jpeg",
        } as unknown as Blob);
      }

      mutation.mutate(formData);
    },
    [mutation],
  );

  return (
    <SafeView edges={["bottom"]} style={{ backgroundColor: theme.colors.primary }}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refreshUser} />
        }
      >
        {/* Header Background */}
        <View
          style={[
            styles.brandHeader,
            {
              backgroundColor: theme.colors.primary,
              paddingTop: insets.top + 12,
            },
          ]}
        >
          <RefreshButton
            refreshing={refreshing}
            onPress={refreshUser}
            color={theme.colors.onPrimaryContainer}
            containerColor={theme.colors.primaryContainer}
          />
        </View>

        {/* Full-width white body */}
        <View style={[styles.bodyContent, { backgroundColor: theme.colors.background }]}>
          <AppView style={styles.innerContainer}>
            {/* Avatar */}
            <View style={styles.avatarWrapper}>
              <Avatar
                source={user?.profilePicture}
                text={getInitials(user?.fullName ?? "")}
                mode="edit"
                variant="large"
                onPress={handleChangePhoto}
              />
            </View>

            {/* User Information */}
            <View style={styles.headerText}>
              <Text
                variant="titleLarge"
                style={[
                  styles.centerText,
                  { color: theme.colors.onSurface, fontWeight: "700" },
                ]}
              >
                {user?.fullName}
              </Text>

              <Text
                variant="bodyMedium"
                style={[
                  styles.centerText,
                  { color: theme.colors.onSurfaceVariant, textTransform: "uppercase" },
                ]}
              >
                {user?.role}
              </Text>

              <Text
                variant="bodySmall"
                style={[styles.centerText, { color: theme.colors.outline }]}
              >
                ID: {user?.userId}
              </Text>

              <View style={styles.emailContainer}>
                <Text
                  variant="bodyMedium"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  {user?.email}
                </Text>

                {user?.emailVerifiedAt ? (
                  <Chip
                    text="Verified"
                    variant="filled"
                    tone="success"
                    selected
                    size="small"
                    rightIcon="check-decagram"
                  />
                ) : (
                  <Chip
                    text="Verify"
                    variant="filled"
                    tone="warning"
                    size="small"
                    leftIcon="alert-circle-outline"
                    onPress={() => router.navigate("/profile/verify-email")}
                  />
                )}
              </View>
            </View>

            {/* Account Options */}
            <Surface style={styles.card} elevation={1}>
              <ListSubheader>ACCOUNT</ListSubheader>

              <ProfileItem
                title="Personal Information"
                leftIcon="account-outline"
                destination="/profile/personal-information"
              />

              <Divider style={styles.rowDivider} />

              {isStudent && (
                <>
                  <ProfileItem
                    title="Emergency Contact"
                    leftIcon="car-emergency"
                    destination="/profile/emergency-contact"
                  />
                  <Divider style={styles.rowDivider} />

                  <ProfileItem
                    title="Academic Information"
                    leftIcon="school-outline"
                    destination="/profile/academic-information"
                  />
                  <Divider style={styles.rowDivider} />

                  <ProfileItem
                    title="OJT Information"
                    leftIcon="briefcase-outline"
                    destination="/profile/ojt-information"
                  />
                  <Divider style={styles.rowDivider} />
                </>
              )}

              {isSupervisor && (
                <>
                  <ProfileItem
                    title="Supervisor Information"
                    leftIcon="card-account-details-outline"
                    destination="/profile/supervisor-information"
                  />
                  <Divider style={styles.rowDivider} />
                </>
              )}

              <ProfileItem
                title="Change Password"
                leftIcon="lock-outline"
                destination="/profile/change-password"
              />
            </Surface>

            {/* App Options */}
            <Surface style={styles.card} elevation={1}>
              <ListSubheader>APP</ListSubheader>

              <ProfileItem
                title="Getting Started"
                leftIcon="book-open-blank-variant-outline"
                destination="/onboarding"
              />

              <Divider />

              <ProfileItem
                title="Appearance"
                leftIcon="palette-outline"
                destination="/profile/appearance"
              />

              <Divider style={styles.rowDivider} />

              <ProfileItem
                title="About OJTrack"
                leftIcon="information-outline"
                destination="/profile/about"
              />

              <Divider style={styles.rowDivider} />

              {Platform.OS === "web" && (
                <ProfileItem
                  title="Download App (Android)"
                  leftIcon="download"
                  onPress={() => Linking.openURL(downloadUrl ?? "")}
                />
              )}

              {Platform.OS !== "web" && hasUpdate && (
                <ProfileItem
                  title="Update App"
                  leftIcon="download"
                  descriptionStyle={styles.updateAppVersionRow}
                  description={
                    <>
                      <Chip
                        text={"v" + (Constants.expoConfig?.version || "1.0.0")}
                        variant="filled"
                        tone="warning"
                        selected
                      />

                      <View style={styles.updateAppVersionSeparator}>
                        <Icon
                          source="arrow-right-thick"
                          size={ICON_SIZES.sm}
                          color={theme.colors.onSurfaceVariant}
                        />
                      </View>

                      <Chip
                        text={"v" + (latestVersion || "1.0.0")}
                        variant="filled"
                        tone="success"
                        selected
                      />
                    </>
                  }
                  onPress={openUpdateDialog}
                />
              )}
            </Surface>

            <Button
              mode="outlined"
              textColor={theme.colors.error}
              style={[styles.logoutButton, { borderColor: theme.colors.error }]}
              onPress={() => setLogoutVisible(true)}
            >
              Logout
            </Button>
          </AppView>
        </View>
      </ScrollView>

      <ImageOptionsSheet
        ref={imageOptionsSheetRef}
        onImageSelected={(image) => {
          setEditingImage(image.uri);
          setEditingImageSize({ width: image.width, height: image.height });
        }}
        onTakePhoto={handleTakePhoto}
      />

      {editingImage && (
        <View
          style={[
            styles.editorOverlay,
            {
              backgroundColor: theme.colors.background,
              paddingTop: insets.top,
              paddingBottom: insets.bottom,
            },
          ]}
        >
          <ImageEditor
            uri={editingImage}
            imageSize={editingImageSize}
            cropSize={320}
            outputSize={512}
            compression={0.8}
            minZoom={1}
            maxZoom={3}
            zoomStep={0.05}
            isSaving={mutation.isPending}
            onCancel={() => {
              clearEditingImage();
              setEditingImageSize(undefined);
            }}
            onComplete={handleImageComplete}
          />
        </View>
      )}

      <LogoutDialog visible={logoutVisible} onDismiss={() => setLogoutVisible(false)} />
    </SafeView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
  },
  brandHeader: {
    height: 150,
    width: "100%",
    alignItems: "flex-end",
    paddingHorizontal: 12,
  },
  bodyContent: {
    flex: 1,
    width: "100%",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingBottom: 32,
    marginTop: -30,
  },
  innerContainer: {
    paddingHorizontal: 16,
    gap: 24,
  },
  avatarWrapper: {
    marginTop: -60,
    alignSelf: "center",
    zIndex: 10,
  },
  headerText: {
    width: "100%",
    alignItems: "center",
    gap: 4,
    marginBottom: 12,
  },
  centerText: {
    textAlign: "center",
  },
  emailContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  card: {
    borderRadius: 24,
    overflow: "hidden",
  },
  rowDivider: {
    marginHorizontal: 16,
  },
  updateAppVersionRow: {
    marginTop: 4,
  },
  updateAppVersionSeparator: {
    paddingHorizontal: 2,
  },
  logoutButton: {
    borderRadius: 12,
  },
  editorOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
  },
});
