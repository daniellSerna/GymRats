export function resolveUpdatedAt(updatedAt?: string): string {
  return updatedAt ?? new Date().toISOString();
}
