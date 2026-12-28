import { Asset } from "expo-asset";
import { File } from "expo-file-system";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";

import { FileRuntimeApi } from "@/types/file.types";
import { StatusPlaceholder } from "../StatusPlaceholder";
import { PdfViewerProps } from ".";

const viewerAsset = Asset.fromModule(require("./viewer.html"));

export function PdfViewer({ uri }: PdfViewerProps) {
  const [html, setHtml] = useState<string>();

  useEffect(() => {
    let mounted = true;

    async function loadViewer() {
      await viewerAsset.downloadAsync();

      if (!viewerAsset.localUri) {
        throw new Error("PDF viewer asset is unavailable");
      }

      const file = new File(viewerAsset.localUri) as unknown as FileRuntimeApi;
      const template = await file.text();
      const rendered = template.replace("__PDF_URL__", encodeURIComponent(uri));

      if (mounted) {
        setHtml(rendered);
      }
    }

    loadViewer().catch(console.error);
  
    return () => {
      mounted = false;
    };
  }, [uri]);

  if (!html) {
    return <StatusPlaceholder type="loading" />;
  }

  return (
    <View style={{ flex: 1 }}>
      <WebView
        source={{ html, baseUrl: `${new URL(uri).origin}/` }}
        style={{ flex: 1 }}
        cacheEnabled={true}
        cacheMode="LOAD_DEFAULT"
        javaScriptEnabled
        domStorageEnabled
        allowFileAccess
        allowFileAccessFromFileURLs
        originWhitelist={["*"]}
        setSupportMultipleWindows={false}
      />
    </View>
  );
}
