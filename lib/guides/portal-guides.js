/**
 * Portal Guide & Domain Allow-List Helper
 * Sources: Doc 03 (SRS) FR-080, FR-081; Doc 01 S13.
 */

import officialLinksConfig from "../../config/official-links.json";

export function extractDomainFromUrl(url) {
  try {
    return new URL(String(url || "").trim()).hostname.toLowerCase();
  } catch {
    return "";
  }
}

/**
 * Verify a portal link against the admin-managed allow-list of official domains (FR-081).
 */
export function isDomainAllowListed(
  url,
  allowList = officialLinksConfig.allow_list_domains
) {
  const host = extractDomainFromUrl(url);
  if (!host) return false;
  return (allowList || []).some(
    (allowed) => host === allowed || host.endsWith(`.${allowed}`)
  );
}

/**
 * Resolve guide steps & official link for a task, attaching allow-list check.
 */
export function buildPortalGuideResponse(
  task,
  { overrideLinkRow = null, allowList = officialLinksConfig.allow_list_domains } = {}
) {
  const base = (officialLinksConfig.links || []).find((l) => l.task === task);
  if (!base && !overrideLinkRow) {
    return null;
  }

  const url = overrideLinkRow?.url || base.url;
  const domain = extractDomainFromUrl(url) || overrideLinkRow?.domain || base.domain;
  const last_checked_at =
    overrideLinkRow?.last_checked_at || base.last_checked_at;
  const is_official_domain = isDomainAllowListed(url, allowList);

  return {
    task: overrideLinkRow?.task || base.task,
    titleKey: base?.titleKey || "s13_title",
    url,
    domain,
    last_checked_at,
    is_official_domain,
    steps: base?.steps || [],
  };
}
