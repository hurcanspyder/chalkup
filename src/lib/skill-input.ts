const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function parseSkillIds(value: unknown): string[] | null | undefined {
  if (value === undefined || value === null || value === "") return undefined;

  let parsed: unknown = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      return null;
    }
  }

  if (
    !Array.isArray(parsed) ||
    !parsed.every(
      (id): id is string => typeof id === "string" && UUID_PATTERN.test(id)
    )
  ) {
    return null;
  }
  return Array.from(new Set(parsed));
}
