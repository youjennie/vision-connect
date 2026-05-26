/**
 * Prefix an absolute public path with the deployment basePath
 * (e.g. /vision-connect on GitHub Pages, "" on root deploys).
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function asset(path: string): string {
  if (!path.startsWith("/")) return path;
  return `${BASE_PATH}${path}`;
}
