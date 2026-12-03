export type InAppBrowser =
  | 'instagram'
  | 'facebook'
  | 'other';

const ESCAPE_ONCE_KEY = 'slumber.escapedInAppBrowser';

/** Detect captive in-app browsers that break GitHub Pages SPAs and custom schemes. */
export function detectInAppBrowser(): InAppBrowser | null {
  if (typeof navigator === 'undefined') return null;
  const ua = navigator.userAgent || '';
  if (/Instagram|Threads/i.test(ua)) return 'instagram';
  if (/FBAN|FBAV|FB_IAB|Messenger/i.test(ua)) return 'facebook';
  return null;
}

export function isRestrictedInAppBrowser(): boolean {
  return detectInAppBrowser() !== null
    || /Line\/|Twitter|LinkedInApp|TikTok|Snapchat/i.test(
      typeof navigator !== 'undefined' ? navigator.userAgent || '' : '',
    );
}

/** Current page as an absolute https URL (path + query + hash). */
export function currentHttpsUrl(): string {
  const { protocol, host, pathname, search, hash } = window.location;
  return `${protocol}//${host}${pathname}${search}${hash}`;
}

/**
 * Ask the host app to open this page in the system browser.
 * Instagram: `instagram://extbrowser/?url=` (handled by the IG app, not the WebView).
 * Android (incl. FB/Messenger): Chrome intent with https fallback.
 * iOS Facebook: Apple's private `x-safari-https://` scheme.
 */
export function buildSystemBrowserOpenUrl(httpsUrl: string): string | null {
  const app = detectInAppBrowser();
  const android = /Android/i.test(navigator.userAgent || '');

  if (app === 'instagram') {
    return `instagram://extbrowser/?url=${encodeURIComponent(httpsUrl)}`;
  }

  // Android first — Facebook/Messenger UA matches before we can use intent://.
  if (android) {
    try {
      const u = new URL(httpsUrl);
      return (
        `intent://${u.host}${u.pathname}${u.search}`
        + `#Intent;scheme=https;S.browser_fallback_url=${encodeURIComponent(httpsUrl)};end`
      );
    } catch {
      return null;
    }
  }

  if (app === 'facebook') {
    return `x-safari-${httpsUrl}`;
  }

  return null;
}

/** Redirect out of a captive in-app browser when possible. */
export function escapeToSystemBrowser(httpsUrl = currentHttpsUrl()): boolean {
  const openUrl = buildSystemBrowserOpenUrl(httpsUrl);
  if (!openUrl) return false;
  window.location.replace(openUrl);
  return true;
}

/**
 * Build the target HTTPS URL from a rafgraph `/?/path` landing URL, or return the
 * current href when no redirect query is present.
 */
export function httpsUrlFromSpaRedirect(location: Location): string {
  if (location.search[1] === '/') {
    const decoded = location.search
      .slice(1)
      .split('&')
      .map((s) => s.replace(/~and~/g, '&'))
      .join('?');
    return `${location.protocol}//${location.host}${location.pathname.replace(/\/$/, '')}${decoded}${location.hash}`;
  }
  return `${location.protocol}//${location.host}${location.pathname}${location.search}${location.hash}`;
}

/** One escape attempt per tab — avoids intent:// fallback loops. */
export function escapeRestrictedInAppBrowserOnce(): boolean {
  if (!isRestrictedInAppBrowser()) return false;
  try {
    if (sessionStorage.getItem(ESCAPE_ONCE_KEY) === '1') return false;
    sessionStorage.setItem(ESCAPE_ONCE_KEY, '1');
  } catch {
    // sessionStorage can be blocked in some webviews — still try once.
  }
  return escapeToSystemBrowser(httpsUrlFromSpaRedirect(window.location));
}
