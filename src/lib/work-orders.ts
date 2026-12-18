export function prettify(value: string | null | undefined): string {
  return (value ?? "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
