export { PdfViewer } from "./PdfViewer";

export type PdfViewerProps = {
  uri: string;
  fileName?: string;
  onDownload?: () => void;
};