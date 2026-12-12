import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AuthSession } from "@/schemas/auth.schema";

const KEY = "auth_session";
const PROFILE_PICTURE_KEY = "auth_profile_picture";

const withoutProfilePicture = (session: AuthSession): AuthSession => ({
  ...session,
  user: {
    ...session.user,
    profilePicture: null,
  },
});

const storeProfilePicture = (profilePicture: string | null) =>
  profilePicture
    ? AsyncStorage.setItem(PROFILE_PICTURE_KEY, profilePicture)
    : AsyncStorage.removeItem(PROFILE_PICTURE_KEY);

export const AuthStorage = {
  get: async (): Promise<AuthSession | null> => {
    const value = await SecureStore.getItemAsync(KEY);
    if (!value) return null;

    const session = JSON.parse(value) as AuthSession;
    const storedProfilePicture = await AsyncStorage.getItem(PROFILE_PICTURE_KEY);

    const legacyProfilePicture = session.user.profilePicture;
    const profilePicture = legacyProfilePicture ?? storedProfilePicture;

    // Migrate legacy profile picture without blocking authentication.
    if (legacyProfilePicture) {
      try {
        await storeProfilePicture(legacyProfilePicture);

        await SecureStore.setItemAsync(
          KEY,
          JSON.stringify(withoutProfilePicture(session)),
        );
      } catch (error) {
        console.warn("Failed to migrate profile picture:", error);
      }
    }

    return {
      ...session,
      user: {
        ...session.user,
        profilePicture,
      },
    };
  },

  set: async (session: AuthSession): Promise<void> => {
    await storeProfilePicture(session.user.profilePicture);

    await SecureStore.setItemAsync(KEY, JSON.stringify(withoutProfilePicture(session)));
  },

  clear: async (): Promise<void> => {
    await SecureStore.deleteItemAsync(KEY);
    await AsyncStorage.removeItem(PROFILE_PICTURE_KEY);
  },
};
