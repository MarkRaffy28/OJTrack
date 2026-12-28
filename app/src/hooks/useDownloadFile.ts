import { Directory, File as ExpoFile, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { useCallback } from "react";
import { Platform } from "react-native";

import { useShowSnackbar } from "@/store/snackbar.store";
import { FileRuntimeApi } from "@/types/file.types";

function getFileName(url: string, filename?: string) {
  if (filename) return filename;

  const path = decodeURIComponent(url.split("?")[0]);

  return path.split("/").pop() || `download-${Date.now()}`;
}

export function useDownloadFile() {
  const showSnackbar = useShowSnackbar();

  const downloadFile = useCallback(
    async (url: string, filename?: string): Promise<boolean> => {
      if (!url) {
        showSnackbar("Invalid file URL", "error");
        return false;
      }

      try {
        const name = getFileName(url, filename);

        if (Platform.OS === "web") {
          const response = await fetch(url);

          if (!response.ok) throw new Error("Download failed");

          const objectUrl = URL.createObjectURL(await response.blob());
          const link = document.createElement("a");

          link.href = objectUrl;
          link.download = name;

          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);

          setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
          showSnackbar("File downloaded", "success");

          return true;
        }

        const temp = new ExpoFile(Paths.cache, name) as unknown as FileRuntimeApi;

        await ExpoFile.downloadFileAsync(url, temp as unknown as ExpoFile, {
          idempotent: true,
        });

        if (Platform.OS === "android") {
          const directory = await Directory.pickDirectoryAsync();

          const target = directory.createFile(
            name,
            temp.type || null,
          ) as unknown as FileRuntimeApi;

          await target.write(await temp.bytes());

          showSnackbar("File saved", "success");
        } else {
          if (!(await Sharing.isAvailableAsync())) {
            throw new Error("File sharing is not available");
          }

          await Sharing.shareAsync(temp.uri);

          showSnackbar("File downloaded", "success");
        }

        return true;
      } catch (error) {
        {__DEV__ && console.debug(error)}

        showSnackbar("Failed to download file", "error");

        return false;
      }
    },
    [showSnackbar],
  );

  return { downloadFile };
}
