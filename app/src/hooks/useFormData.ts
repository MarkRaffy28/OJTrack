import { Platform } from "react-native";

export type FormDataFile = {
  name: string;
  uri?: string;
  url?: string;
  type?: string;
  mimeType?: string;
};

type AppendFilesOptions = {
  existingFieldName?: string;
  requireUri?: boolean;
};

export function useFormData() {
  const appendFiles = async (
    formData: FormData,
    fieldName: string,
    files: FormDataFile[] | undefined,
    options: AppendFilesOptions = {},
  ) => {
    if (!files || !Array.isArray(files)) return;

    const { existingFieldName, requireUri = false } = options;

    for (const file of files) {
      const fileUri = file.uri || file.url;

      if (!fileUri) {
        if (requireUri) {
          throw new Error("Document file is required");
        }

        continue;
      }

      if (Platform.OS === "web") {
        if (fileUri.startsWith("blob:") || fileUri.startsWith("data:")) {
          const res = await fetch(fileUri);
          const blob = await res.blob();

          formData.append(fieldName, blob, file.name);
        } else if (existingFieldName) {
          formData.append(existingFieldName, fileUri);
        }
      } else {
        formData.append(fieldName, {
          uri: fileUri,
          name: file.name,
          type: file.type || file.mimeType || "application/octet-stream",
        } as unknown as Blob);
      }
    }
  };

  return { appendFiles };
}
