import { useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { Appbar } from "react-native-paper";

import { PdfViewer } from "@/components/ui/PdfViewer";
import { useDownloadFile } from "@/hooks/useDownloadFile";
import { useBackNavigation } from "@/hooks/useBackNavigation";

export default function PdfScreen() {
  const { url } = useLocalSearchParams<{ url: string }>();

  const { downloadFile } = useDownloadFile();
  const { goBack } = useBackNavigation();

  const handleDownload = () => {
    const fileName = url.split("?")[0].split("/").pop() || "document.pdf";

    downloadFile(url, fileName);
  };

  return (
    <View style={styles.container}>
      <Appbar.Header elevated>
        <Appbar.BackAction onPress={() => goBack()} />
        <Appbar.Content title="PDF Viewer" />

        {url && (
          <Appbar.Action icon="download" accessibilityLabel="Download" onPress={handleDownload} />
        )}
      </Appbar.Header>

      {url ? <PdfViewer uri={url} /> : <Text>Invalid PDF URL.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
});