const DEFAULT_PATH = "/";

/**
 * The page to open after signing in, from the `next` query parameter.
 * Anything that would leave MunchMate is ignored, so a crafted sign-in link
 * cannot send someone to another site.
 */
export const getNextPath = (search: string): string => {
  const next = new URLSearchParams(search).get("next");
  if (!next?.startsWith("/")) return DEFAULT_PATH;

  const { origin } = window.location;
  try {
    const url = new URL(next, origin);
    const path = url.pathname + url.search + url.hash;
    return url.origin === origin && !path.startsWith("//")
      ? path
      : DEFAULT_PATH;
  } catch {
    return DEFAULT_PATH;
  }
};

/** Adds the page to return to onto a sign-in page's address. */
export const withNextPath = (page: string, next: string): string => {
  if (next === DEFAULT_PATH) return page;
  // Slashes are allowed here, and keep the address readable: ?next=/planner
  return `${page}?next=${encodeURIComponent(next).replace(/%2F/g, "/")}`;
};
