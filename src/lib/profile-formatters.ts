const numberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
});

export function formatProfileChoice(value: string | null | undefined): string {
  if (!value) return "Not provided";

  const readableValue = value.replace(/[_-]+/g, " ");
  return readableValue.charAt(0).toUpperCase() + readableValue.slice(1);
}

export function formatProfileMetric(
  value: number | null | undefined,
  unit: string,
): string {
  if (value == null) return "Not provided";
  return `${numberFormatter.format(value)} ${unit}`;
}

export function formatProgramDay(day: number | null | undefined): string {
  return day == null ? "Not provided" : `Day ${numberFormatter.format(day)}`;
}
