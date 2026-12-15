/** Minimal class-name joiner (the shadcn `cn` without the clsx / tailwind-merge dependencies). */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
