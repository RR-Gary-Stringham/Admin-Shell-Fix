export function writableAppSetting<T extends Record<string, unknown>>(
  setting: T,
): Omit<T, "id"> {
  const copy = { ...setting };
  delete (copy as Record<string, unknown>).id;
  return copy;
}
