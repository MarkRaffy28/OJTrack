import { Asset } from "expo-asset";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useDownloadFile } from "@/hooks/useDownloadFile";
import { PdfViewerProps } from ".";

const viewerAsset = Asset.fromModule(require("./viewer.html"));

export function PdfViewer({ uri, fileName = "document.pdf", onDownload }: PdfViewerProps) {
  const { downloadFile } = useDownloadFile();

  const iframeRef = useRef<HTMLIFrameElement>(null);

  const [html, setHtml] = useState<string>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    let mounted = true;

    async function loadViewer() {
      const response = await fetch(viewerAsset.uri);

      if (!response.ok) {
        throw new Error(`Unable to load viewer.html (${response.status})`);
      }

      const template = await response.text();
      const rendered = template.replace("__PDF_URL__", encodeURIComponent(uri));

      if (mounted) {
        setHtml(rendered);
      }
    }

    loadViewer().catch((reason: unknown) => {
      console.error("Unable to load PDF viewer", reason);

      if (mounted) {
        setError("Unable to load PDF viewer.");
      }
    });

    return () => {
      mounted = false;
    };
  }, [uri]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (event.data !== "pdf:download") return;
      if (onDownload) onDownload();
      else downloadFile(uri, fileName);
    };

    window.addEventListener("message", handleMessage);

    return () => window.removeEventListener("message", handleMessage);
  }, [uri, fileName, onDownload, downloadFile]);

  return (
    <View style={styles.container}>
      {html ? (
        <iframe ref={iframeRef} title="PDF Viewer" srcDoc={html} style={styles.iframe} />
      ) : (
        <Text style={styles.status}>{error ?? "Loading PDF viewer..."}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: "hidden",
    backgroundColor: "#525659",
  },
  iframe: {
    width: "100%",
    height: "100%",
  },
  status: {
    padding: 24,
    color: "white",
  },
});