export function emptyToUndefined(value: unknown) {
  return value === "" ? undefined : value;
}

export function emptyToOptionalNumber(value: unknown) {
  if (value === "" || value === null || value === undefined) {
    return undefined;
  }

  const numberValue = Number(value);

  return Number.isNaN(numberValue) ? undefined : numberValue;
}
