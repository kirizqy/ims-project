export type DecimalValue = string | number;

const idNumberFormatter = new Intl.NumberFormat("id-ID");
const quantityFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 2,
});
const mediumDateFormatter = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
});

export function toNumber(value: DecimalValue | null | undefined) {
  if (value === null || value === undefined) {
    return 0;
  }

  const numberValue = typeof value === "number" ? value : Number(value);

  return Number.isFinite(numberValue) ? numberValue : 0;
}

export function formatNumber(value: number) {
  return idNumberFormatter.format(value);
}

export function formatQuantity(value: DecimalValue | null | undefined) {
  return quantityFormatter.format(toNumber(value));
}

export function formatDate(value: string) {
  return mediumDateFormatter.format(new Date(value));
}
