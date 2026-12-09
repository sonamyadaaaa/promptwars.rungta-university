/**
 * Deterministic Fraud & Scam Rule Signals
 * Sources: Doc 03 (SRS) FR-071 to FR-075, Doc 04 §10.
 *
 * Pure rule checks for:
 * - urgency or threat language
 * - requests for OTP, PIN, password, CVV, or card details
 * - prize or reward claims
 * - advance payment requests
 * - shortened links
 * - lookalike or non-official domains claiming to be government or bank
 */

export const OFFICIAL_ALLOWLIST_DOMAINS = Object.freeze([
  "gov.in",
  "nic.in",
  "india.gov.in",
  "nsap.nic.in",
  "pmjay.gov.in",
  "nfsa.gov.in",
  "cgstate.gov.in",
  "cybercrime.gov.in",
  "uidai.gov.in",
  "rbi.org.in",
  "npci.org.in",
  "sbi.co.in",
  "onlinesbi.sbi",
  "locator.csccloud.in",
]);

const SHORTENED_HOSTS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "rb.gy",
  "cutt.ly",
  "is.gd",
  "shorturl.at",
  "ow.ly",
  "tiny.cc",
  "buff.ly",
  "rebrand.ly",
]);

const URGENCY_REGEX =
  /\b(urgent|immediately|right\s+now|within\s+\d+\s*(hour|hr|hours|min|minute)|account\s+(is\s+)?(blocked|suspended|closed|frozen)|kyc\s+(expired|pending|blocked|update)|last\s+chance|legal\s+action|arrest|penalty|expire\s+today|disconnect)\b|(तुरंत|अभी|बंद\s+हो\s+जाएगा|खाता\s+बंद|ब्लॉक|अंतिम\s+मौका|कानूनी\s+कार्रवाई)/iu;

const OTP_PIN_REGEX =
  /\b(otp|o\.t\.p|pin|mpin|upi\s*pin|atm\s*pin|cvv|password|passcode|card\s*(number|details)|share\s*(your\s*)?(otp|pin|code)|send\s*(your\s*)?(otp|pin|code))\b|(ओटीपी|पिन|पासवर्ड|सीवीवी|कार्ड\s*नंबर|ओटीपी\s*(बताएं|भेजें))/iu;

const PRIZE_REGEX =
  /\b(won|winner|lottery|jackpot|kbc|lucky\s*draw|prize|cash\s*reward|free\s*gift|congratulations!?\s*you\s*(have\s*)?won|crore|lakh\s+won)\b|(लॉटरी|इनाम|जीत\s+गए|बधाई\s+हो|मुफ्त\s+उपहार)/iu;

const ADVANCE_PAYMENT_REGEX =
  /\b(pay\s*(rs\.?|₹|inr)?\s*\d+|processing\s*fee|registration\s*fee|advance\s*(payment|fee)|deposit\s*(rs\.?|₹)?\s*\d+|send\s*money|transfer\s*fee|unlock\s*fee)\b|(फीस\s*(भेजें|जमा)|शुल्क\s*जमा|पैसे\s*भेजें|एडवांस)/iu;

const IMPERSONATION_KEYWORDS_REGEX =
  /\b(sbi|hdfc|icici|axis|pnb|rbi|bank|kyc|pm\s*kisan|ayushman|pension|aadhaar|gov|ministry|income\s*tax|electricity|trai)\b|(बैंक|एसबीआई|पीएम\s*किसान|आयुष्मान|पेंशन|आधार|बिजली)/iu;

const CLICK_LINK_CTA_REGEX =
  /\b(click\s+here|tap\s+here|open\s+link|verify\s+here|update\s+now|visit\s+link)\b|(यहाँ\s+क्लिक|लिंक\s+पर\s+दबाएँ|यहाँ\s+दबाएँ)/iu;

const URL_EXTRACT_REGEX =
  /(?:https?:\/\/|www\.)[^\s<>"']+|(?<!@)\b[a-z0-9-]+(?:\.[a-z0-9-]+)+\b(?:\/[^\s<>"']*)?/gi;

export function extractUrlsFromText(text) {
  if (typeof text !== "string") return [];
  const matches = text.match(URL_EXTRACT_REGEX) || [];
  return Array.from(
    new Set(
      matches
        .map((m) => m.replace(/[.,;!?)]+$/, ""))
        .filter((m) => /\.[a-z]{2,}/i.test(m))
    )
  );
}

function getHostname(rawUrl) {
  try {
    const withProto = /^https?:\/\//i.test(rawUrl)
      ? rawUrl
      : `https://${rawUrl}`;
    return new URL(withProto).hostname.toLowerCase();
  } catch {
    return "";
  }
}

export function isOfficialDomain(hostname) {
  if (!hostname) return false;
  return OFFICIAL_ALLOWLIST_DOMAINS.some(
    (allowed) => hostname === allowed || hostname.endsWith(`.${allowed}`)
  );
}

function isIpHostname(hostname) {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
}

/**
 * Evaluate deterministic scam signals on message text (FR-071, Doc 04 §10).
 */
export function analyzeFraudSignals(text) {
  const safeText = typeof text === "string" ? text.trim() : "";
  const signals = [];
  let score = 0;

  const hasOtpOrPin = OTP_PIN_REGEX.test(safeText);
  if (hasOtpOrPin) {
    signals.push("asks_for_otp_or_pin");
    score += 45;
  }

  const hasUrgency = URGENCY_REGEX.test(safeText);
  if (hasUrgency) {
    signals.push("urgency_or_threat");
    score += 25;
  }

  const hasPrize = PRIZE_REGEX.test(safeText);
  if (hasPrize) {
    signals.push("prize_or_reward");
    score += 35;
  }

  const hasAdvance = ADVANCE_PAYMENT_REGEX.test(safeText);
  if (hasAdvance) {
    signals.push("advance_payment");
    score += 35;
  }

  const urls = extractUrlsFromText(safeText);
  let hasShortLink = false;
  let hasUnofficialDomain = false;

  for (const url of urls) {
    const host = getHostname(url);
    if (!host) continue;
    if (SHORTENED_HOSTS.has(host)) {
      hasShortLink = true;
    } else if (isIpHostname(host) || !isOfficialDomain(host)) {
      hasUnofficialDomain = true;
    }
  }

  if (hasShortLink) {
    signals.push("shortened_link");
    score += 25;
  }

  if (hasUnofficialDomain) {
    signals.push("unofficial_or_lookalike_domain");
    score += 30;
  } else if (
    urls.length === 0 &&
    IMPERSONATION_KEYWORDS_REGEX.test(safeText) &&
    CLICK_LINK_CTA_REGEX.test(safeText)
  ) {
    // e.g. "Your SBI account is blocked, click here and send OTP"
    signals.push("suspicious_link_prompt");
    score += 20;
  }

  return {
    rule_score: Math.min(100, score),
    signals,
    has_otp_or_pin: hasOtpOrPin,
    extracted_urls: urls,
  };
}
