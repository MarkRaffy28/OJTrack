export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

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

export const pluralize = (count: number, singular: string, plural?: string) =>
  count === 1 ? singular : (plural ?? `${singular}s`);
