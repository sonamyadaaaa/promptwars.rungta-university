import { maskAadhaarInText } from "./mask.js";

/**
 * Safety Phrase Filter, Input Sanitiser & Aadhaar Masking Helper
 * Sources: Doc 03 (SRS) FR-020, FR-022, DR-01, NFR-SEC-05, NFR-SEC-10;
 * Doc 04 §9; Hard Rules 2 & 3.
 */

const BLOCKED_PHRASE_PATTERNS = [
  // English approval / guarantee / certainty phrases
  { id: "en_approved", regex: /\b(you\s+are|you're|application\s+is|form\s+is|benefit\s+is)\s+(already\s+)?approved\b/i },
  { id: "en_approve_claim", regex: /\b(we\s+approve|guaranteed\s+approval|instant\s+approval|auto[- ]?approved|100%\s*approved)\b/i },
  { id: "en_guarantee", regex: /\b(guaranteed|guarantee\s+that|100%\s*(sure|certain|chance|eligible|benefit)|assured\s+benefit|definitely\s+get)\b/i },
  { id: "en_will_receive", regex: /\b(you\s+will\s+(definitely\s+|certainly\s+)?(get|receive)\s+(the\s+)?(money|pension|benefit|scheme|amount|funds))\b/i },
  { id: "en_confirmed_eligible", regex: /\b(confirmed\s+eligible|officially\s+eligible|you\s+qualify\s+for\s+sure|application\s+will\s+succeed)\b/i },

  // Hindi approval / guarantee / certainty phrases
  { id: "hi_approved", regex: /(आप\s+मंजूर\s+हैं|मंजूरी\s+मिल\s+गई|स्वीकृत\s+हो\s+गया|आवेदन\s+पास\s+हो\s+गया|फॉर्म\s+मंजूर\s+है)/u },
  { id: "hi_guarantee", regex: /(गारंटी\s+है|पक्की\s+गारंटी|100%\s*(मदद|लाभ|मिलेगा|मिलेगी)|पक्का\s+मिलेगा|पक्का\s+मिलेगी|ज़रूर\s+मिलेगा|जरूर\s+मिलेगी)/u },
  { id: "hi_will_receive", regex: /(आपको\s+(पैसे|पेंशन|लाभ|योजना|राशि)\s+(ज़रूर|जरूर|पक्का|निश्चित)?\s*(मिलेगा|मिलेगी|मिल\s+जाएगा|मिल\s+जाएगी))/u },
  { id: "hi_definite_eligible", regex: /(आप\s+पूरी\s+तरह\s+पात्र\s+हैं|आपका\s+आवेदन\s+सफल\s+होगा)/u },

  // Hinglish / Romanized Hindi approval & guarantee phrases
  { id: "hinglish_approved", regex: /\b(aap\s+approved\s+hai|manjoori\s+mil\s+gayi|form\s+pass\s+ho\s+gaya)\b/i },
  { id: "hinglish_guarantee", regex: /\b(pakka\s+milega|pakka\s+milegi|zaroor\s+milega|guarantee\s+milega)\b/i },
];

export const SAFE_FALLBACK_MESSAGES = {
  hi: "सहायक केवल जानकारी और तैयारी में मदद करता है। पात्रता या मंजूरी का अंतिम फैसला संबंधित सरकारी विभाग करता है। कृपया नज़दीकी CSC या हेल्पलाइन पर भी पूछ सकते हैं।",
  cg: "सहायक केवल जानकारी और तैयारी में मदद करता है। पात्रता या मंजूरी का अंतिम फैसला संबंधित सरकारी विभाग करता है। कृपया नज़दीकी CSC या हेल्पलाइन पर भी पूछ सकते हैं।",
  en: "Sahayak only helps you understand and prepare. Final eligibility and approval decisions are made by the government department. You can confirm at your nearest CSC or helpline.",
  ta: "சஹாயக் தகவல்களைப் புரிந்துகொண்டு தயாராக மட்டுமே உதவுகிறது. தகுதி மற்றும் ஒப்புதல் குறித்து அரசுத் துறையே இறுதி முடிவு எடுக்கும். அருகிலுள்ள CSC அல்லது உதவி எண்ணில் சரிபார்க்கலாம்.",
  kn: "ಸಹಾಯಕ್ ಮಾಹಿತಿಯನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಲು ಮತ್ತು ಸಿದ್ಧತೆ ಮಾಡಿಕೊಳ್ಳಲು ಮಾತ್ರ ಸಹಾಯ ಮಾಡುತ್ತದೆ. ಅರ್ಹತೆ ಮತ್ತು ಅನುಮೋದನೆಯ ಅಂತಿಮ ನಿರ್ಧಾರವನ್ನು ಸರ್ಕಾರಿ ಇಲಾಖೆಯೇ ತೆಗೆದುಕೊಳ್ಳುತ್ತದೆ.",
  bn: "সহায়ক কেবল তথ্য বুঝতে ও প্রস্তুতিতে সাহায্য করে। যোগ্যতা ও অনুমোদনের চূড়ান্ত সিদ্ধান্ত সংশ্লিষ্ট সরকারি দপ্তর নেয়। নিকটবর্তী CSC বা হেল্পলাইনে যাচাই করতে পারেন।",
  mr: "सहायक फक्त माहिती समजून घेण्यास व तयारीस मदत करते. पात्रता व मंजुरीचा अंतिम निर्णय संबंधित सरकारी विभाग घेतो. जवळच्या CSC किंवा हेल्पलाइनवर खात्री करा.",
  te: "సహాయక్ కేవలం సమాచారాన్ని అర్థం చేసుకోవడానికి మరియు సిద్ధం కావడానికి మాత్రమే సహాయపడుతుంది. అర్హత మరియు ఆమోదంపై తుది నిర్ణయం ప్రభుత్వ శాఖ తీసుకుంటుంది.",
  gu: "સહાયક માત્ર માહિતી સમજવામાં અને તૈયારીમાં મદદ કરે છે. પાત્રતા અને મંજૂરીનો અંતિમ નિર્ણય સંબંધિત સરકારી વિભાગ લે છે.",
  ml: "സഹായക് വിവരങ്ങൾ മനസ്സിലാക്കാനും തയ്യാറെടുക്കാനും മാത്രമാണ് സഹായിക്കുന്നത്. യോഗ്യതയും അനുമതിയും സംബന്ധിച്ച അന്തിമ തീരുമാനം സർക്കാർ വകുപ്പാണ് എടുക്കുന്നത്.",
  or: "ସହାୟକ କେବଳ ସୂଚନା ବୁଝିବା ଏବଂ ପ୍ରସ୍ତୁତିରେ ସାହାଯ୍ୟ କରେ। ଯୋଗ୍ୟତା ଏବଂ ଅନୁମୋଦନର ଚୂଡ଼ାନ୍ତ ନିଷ୍ପତ୍ତି ସରକାରୀ ବିଭାଗ ନିଏ।",
  pa: "ਸਹਾਇਕ ਸਿਰਫ਼ ਜਾਣਕਾਰੀ ਸਮਝਣ ਅਤੇ ਤਿਆਰੀ ਵਿੱਚ ਮਦਦ ਕਰਦਾ ਹੈ। ਯੋਗਤਾ ਅਤੇ ਮਨਜ਼ੂਰੀ ਬਾਰੇ ਅੰਤਿਮ ਫ਼ੈਸਲਾ ਸਰਕਾਰੀ ਵਿਭਾਗ ਕਰਦਾ ਹੈ।",
};

/**
 * Mask any 12-digit Aadhaar-like numbers (preserving only last 4 digits) per Hard Rule 3 & DR-01.
 */
export function maskAadhaarNumbers(text) {
  return maskAadhaarInText(text);
}

/**
 * Sanitise user-supplied chat text before passing to AI as untrusted data (NFR-SEC-05, NFR-SEC-10).
 */
export function sanitizeUserInput(rawText, maxLength = 2000) {
  if (typeof rawText !== "string") return "";
  const noControl = rawText.replace(/[\u0000-\u001F\u007F]/g, " ");
  const noHtml = noControl.replace(/<[^>]*>/g, " ");
  const masked = maskAadhaarNumbers(noHtml);
  const collapsed = masked.replace(/\s+/g, " ").trim();
  return collapsed.slice(0, maxLength);
}

/**
 * Limit reply text to at most `maxSentences` short sentences (FR-020).
 */
export function limitSentences(text, maxSentences = 3) {
  if (typeof text !== "string") return "";
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return "";

  const parts = cleaned
    .split(/(?<=[.!?।])\s+/u)
    .map((s) => s.trim())
    .filter(Boolean);

  if (parts.length <= maxSentences) {
    return cleaned;
  }
  return parts.slice(0, maxSentences).join(" ");
}

/**
 * Scan text for prohibited approval or guarantee language (FR-022, Hard Rule 2).
 * Returns { safe: boolean, violations: string[] }.
 */
export function checkSafetyPhrases(text) {
  if (typeof text !== "string") {
    return { safe: true, violations: [] };
  }
  const violations = [];
  for (const rule of BLOCKED_PHRASE_PATTERNS) {
    if (rule.regex.test(text)) {
      violations.push(rule.id);
    }
  }
  return {
    safe: violations.length === 0,
    violations,
  };
}

/**
 * Enforce safety post-check on AI output; replaces blocked phrasing with safe fallback.
 */
export function enforceSafeOutput(text, lang = "hi") {
  const check = checkSafetyPhrases(text);
  if (check.safe) {
    return { safe: true, text, violations: [] };
  }
  const safeLang = SAFE_FALLBACK_MESSAGES[lang] ? lang : "hi";
  return {
    safe: false,
    text: SAFE_FALLBACK_MESSAGES[safeLang],
    violations: check.violations,
  };
}
