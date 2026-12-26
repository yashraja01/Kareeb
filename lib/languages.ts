/** The languages Bulbul speaks, each named in its own script. */
export const LANGUAGES = {
  "hi-IN": { name: "Hindi", native: "हिन्दी", script: "Devanagari" },
  "en-IN": { name: "English", native: "English", script: "Latin" },
  "bn-IN": { name: "Bengali", native: "বাংলা", script: "Bengali" },
  "gu-IN": { name: "Gujarati", native: "ગુજરાતી", script: "Gujarati" },
  "kn-IN": { name: "Kannada", native: "ಕನ್ನಡ", script: "Kannada" },
  "ml-IN": { name: "Malayalam", native: "മലയാളം", script: "Malayalam" },
  "mr-IN": { name: "Marathi", native: "मराठी", script: "Devanagari" },
  "od-IN": { name: "Odia", native: "ଓଡ଼ିଆ", script: "Oriya" },
  "pa-IN": { name: "Punjabi", native: "ਪੰਜਾਬੀ", script: "Gurmukhi" },
  "ta-IN": { name: "Tamil", native: "தமிழ்", script: "Tamil" },
  "te-IN": { name: "Telugu", native: "తెలుగు", script: "Telugu" },
} as const;
export type LanguageCode = keyof typeof LANGUAGES;
export const LANGUAGE_CODES = Object.keys(LANGUAGES) as LanguageCode[];
export const isLanguage = (code: unknown): code is LanguageCode => typeof code === "string" && Object.hasOwn(LANGUAGES, code);

/** True if the text is mostly written in the language's own script. */
export function inScript(text: string, language: LanguageCode): boolean {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  const own = text.match(new RegExp(`(?=\\p{L})\\p{Script=${LANGUAGES[language].script}}`, "gu"))?.length ?? 0;
  return own > letters / 2;
}

/** Stock voices for messages. These are not clones of the user. */
export const MESSAGE_VOICES = { woman: "roopa_hi_companion", man: "shubh_enhi_companion" } as const;
export type MessageVoice = keyof typeof MESSAGE_VOICES;
