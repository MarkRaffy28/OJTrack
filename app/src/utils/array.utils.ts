import { getOrdinalSuffix } from "./string.utils";

declare global {
  interface Array<T> {
    toOptions(append?: string): {
      label: string;
      value: T;
    }[];
  }
}

Array.prototype.toOptions = function (append = "") {
  return this.map((value) => ({
    label:
      `${value}${typeof value === "number" ? getOrdinalSuffix(value) : ""} ${append}`.trim(),
    value,
  }));
};

export {};
