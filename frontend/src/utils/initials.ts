export function getInitials(
  firstName?: string,
  lastName?: string,
  fallback = 'F'
): string {
  const first = firstName?.trim() ?? '';
  const last = lastName?.trim() ?? '';

  if (first && last) {
    return `${first[0]}${last[0]}`.toUpperCase();
  }
  if (first) {
    const parts = first.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return first.slice(0, 2).toUpperCase();
  }
  return fallback.slice(0, 2).toUpperCase();
}
