export function parseInviteInput(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";

  try {
    const parsed = new URL(trimmed);
    const code = parsed.searchParams.get("code") || parsed.searchParams.get("invite") || parsed.searchParams.get("org");
    if (code) return code;
  } catch {
    // fall back to raw input
  }

  return trimmed;
}
