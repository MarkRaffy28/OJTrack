import { CaseType } from "@/types/string.types";

/**
 * Splits any string into normalized lowercase word tokens.
 * Handles camelCase, PascalCase, acronyms (e.g., "XMLHttpRequest"),
 * snake_case, kebab-case, numbers, and whitespace.
 */
const tokenize = (input: string) => {
  return input
    .trim()
    // Split acronym followed by Title word: "XMLHttp" -> "XML Http"
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    // Split lowercase/number followed by uppercase: "userId" -> "user Id", "v2Api" -> "v2 Api"
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    // Replace non-alphanumeric characters with spaces
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.toLowerCase());
}

export const capitalize = (word: string) =>
  word ? word.charAt(0).toUpperCase() + word.slice(1) : "";

export const pluralize = (count: number, singular: string, plural?: string) =>
  count === 1 ? singular : (plural ?? `${singular}s`);

export const getInitials = (text: string, limit = 2) =>
  text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, limit)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

export const getOrdinalSuffix = (n: number) => {
  if (n % 100 >= 11 && n % 100 <= 13) return "th";

  switch (n % 10) {
    case 1:
      return "st";
    case 2:
      return "nd";
    case 3:
      return "rd";
    default:
      return "th";
  }
};

export function toCase(input: string, targetCase: CaseType): string {
  if (targetCase === "capital" || targetCase === "capsLock") {
    return input.toUpperCase();
  }

  if (targetCase === "lowerRaw") {
    return input.toLowerCase();
  }

  const words = tokenize(input);

  if (words.length === 0) return "";

  switch (targetCase) {
    case "camel":
      return words[0] + words.slice(1).map(capitalize).join("");
    case "pascal":
      return words.map(capitalize).join("");
    case "snake":
      return words.join("_");
    case "screamingSnake":
      return words.map((w) => w.toUpperCase()).join("_");
    case "kebab":
      return words.join("-");
    case "train":
      return words.map(capitalize).join("-");
    case "title":
      return words.map(capitalize).join(" ");
    case "sentence":
      return capitalize(words.join(" "));
    case "dot":
      return words.join(".");
    case "path":
      return words.join("/");
    case "lower":
      return words.join(" ");
    case "upper":
      return words.map((w) => w.toUpperCase()).join(" ");
  }
}