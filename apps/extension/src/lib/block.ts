/**
 * The original URL goes in the fragment unencoded, because declarativeNetRequest can only insert
 * it raw (`\0` in a regexSubstitution) and anything after the first `#` is then still all of it.
 */
export function blockPageUrl(pageUrl: string, targetId: string, url: string): string {
  return `${pageUrl}?${new URLSearchParams({ target: targetId })}#${url}`;
}

export function parseBlockPage(search: string, hash: string): { targetId: string; url: string | null } {
  const url = hash.slice(1);
  // Only web pages are offered as a way back, so a crafted link can't point elsewhere.
  return { targetId: new URLSearchParams(search).get("target") ?? "", url: /^https?:\/\//.test(url) ? url : null };
}
