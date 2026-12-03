// The official importer produces a review candidate; publication is separate.
export const DIRECTORY_AVAILABLE = false;

export function isDirectoryPath(pathname) {
  return (
    pathname === '/' ||
    /^\/(?:org|organization-logos|organizations|year|technology|topic|category)(?:\/|$)/.test(
      pathname,
    ) ||
    /^\/(?:years|technologies|topics|categories|shortlist)\/?$/.test(
      pathname,
    ) ||
    /^\/new-in-\d+\/?$/.test(pathname)
  );
}
