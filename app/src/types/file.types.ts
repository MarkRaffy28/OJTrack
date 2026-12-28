export type FileRuntimeApi = {
  uri: string;
  type?: string;
  bytes: () => Promise<Uint8Array>;
  text: () => Promise<string>;
  write: (data: Uint8Array) => Promise<void>;
};