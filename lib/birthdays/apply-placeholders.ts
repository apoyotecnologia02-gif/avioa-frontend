export interface PlaceholderUser {
  name: string;
  department?: string | null;
  position?: string | null;
}

export function applyPlaceholders(raw: string, user: PlaceholderUser): string {
  const firstName = user.name.split(" ")[0] ?? "";
  return raw
    .replaceAll("{name}", user.name)
    .replaceAll("{firstName}", firstName)
    .replaceAll("{department}", user.department ?? "la compañía")
    .replaceAll("{position}", user.position ?? "");
}