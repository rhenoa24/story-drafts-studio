export function publicAssetUrl(path: string, baseUri: string): string {
  const baseUrl = baseUri.endsWith('/') ? baseUri : `${baseUri}/`;
  const encodedPath = path.split('/').map((segment) => encodeURIComponent(segment)).join('/');
  return new URL(encodedPath, baseUrl).toString();
}
