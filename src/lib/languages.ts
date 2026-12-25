export type LangStyleKey =
  | 'en-IN'
  | 'hinglish'
  | 'tenglish'
  | 'hi-IN'
  | 'te-IN'
  | 'ta-IN'
  | 'kn-IN'
  | 'ml-IN'
  | 'bn-IN'
  | 'mr-IN'
  | 'gu-IN'
  | 'pa-IN'
  | 'od-IN';

export interface LanguageConfig {
  key: LangStyleKey;
  label: string;
  shortLabel: string;
  nativeLabel: string;
  /** BCP-47 code for Saaras v4 / Bulbul v4-flash / Mayura v1 */
  sarvamCode:
    | 'en-IN'
    | 'hi-IN'
    | 'te-IN'
    | 'ta-IN'
    | 'kn-IN'
    | 'ml-IN'
    | 'bn-IN'
    | 'mr-IN'
    | 'gu-IN'
    | 'pa-IN'
    | 'od-IN';
  /** Speaker language token inside Bulbul v4-flash persona IDs (note: Odia uses 'or') */
  bulbulLangToken: string;
  /** Mayura translation mode & script for readable notes */
  mayuraMode?: 'code-mixed' | 'modern-colloquial';
  mayuraOutputScript?: 'roman' | 'fully-native';
  /** Preferred default Bulbul v4-flash persona ID (verified/overridable via env or smoke test) */
  defaultBulbulSpeaker: string;
  /** Guidance passed to Sarvam-105B when authoring a solo podcast script */
  podcastScriptInstruction: string;
  /** Whether this style is a Romanized code-mix on screen */
  isCodeMix: boolean;
}

/**
 * All 11 Sarvam Bulbul/Mayura languages + Hinglish & Tenglish = 13 styles.
 *
 * Verified Sarvam rule:
 * - On-screen Hinglish/Tenglish text uses Mayura `mode: "code-mixed"` + `output_script: "roman"`.
 * - Spoken podcasts sent to Bulbul v4-flash MUST write Indic words in their NATIVE script
 *   blended with English terms in Latin script for crisp pronunciation (romanized Indic degrades TTS).
 */
export const LANGUAGES: LanguageConfig[] = [
  {
    key: 'en-IN',
    label: 'English',
    shortLabel: 'EN',
    nativeLabel: 'English (India)',
    sarvamCode: 'en-IN',
    bulbulLangToken: 'en',
    defaultBulbulSpeaker: 'girish_en_documentary',
    podcastScriptInstruction:
      'Write in crisp, direct Indian English. Use plain conversational sentences that sound great read aloud by a single sharp mentor.',
    isCodeMix: false,
  },
  {
    key: 'hinglish',
    label: 'Hinglish',
    shortLabel: 'HI-EN',
    nativeLabel: 'Hinglish (Mix)',
    sarvamCode: 'hi-IN',
    bulbulLangToken: 'enhi',
    mayuraMode: 'code-mixed',
    mayuraOutputScript: 'roman',
    defaultBulbulSpeaker: 'shubh_enhi_companion',
    podcastScriptInstruction:
      'Write natural urban Hinglish (Hindi + English code-mix). IMPORTANT FOR TTS PRONUNCIATION: write Hindi words in Devanagari script and English business/tech words in Latin script inside the same sentence (for example: "अगर client discount मांगे तो तुरंत price कम मत करो।"). Never romanize Hindi words.',
    isCodeMix: true,
  },
  {
    key: 'tenglish',
    label: 'Tenglish',
    shortLabel: 'TE-EN',
    nativeLabel: 'Tenglish (Mix)',
    sarvamCode: 'te-IN',
    bulbulLangToken: 'te',
    mayuraMode: 'code-mixed',
    mayuraOutputScript: 'roman',
    defaultBulbulSpeaker: 'tarun_te_narration',
    podcastScriptInstruction:
      'Write natural urban Tenglish (Telugu + English code-mix). IMPORTANT FOR TTS PRONUNCIATION: write Telugu words in Telugu script and English business/tech words in Latin script inside the same sentence (for example: "Client discount అడిగితే వెంటనే price తగ్గించకండి."). Never romanize Telugu words.',
    isCodeMix: true,
  },
  {
    key: 'hi-IN',
    label: 'Hindi',
    shortLabel: 'हिं',
    nativeLabel: 'हिन्दी',
    sarvamCode: 'hi-IN',
    bulbulLangToken: 'hi',
    mayuraMode: 'modern-colloquial',
    mayuraOutputScript: 'fully-native',
    defaultBulbulSpeaker: 'anand_hi_documentary',
    podcastScriptInstruction:
      'Write natural, modern conversational Hindi in Devanagari script. Keep common modern terms like client, freelance, invoice, pitch in Latin script if natural.',
    isCodeMix: false,
  },
  {
    key: 'te-IN',
    label: 'Telugu',
    shortLabel: 'తె',
    nativeLabel: 'తెలుగు',
    sarvamCode: 'te-IN',
    bulbulLangToken: 'te',
    mayuraMode: 'modern-colloquial',
    mayuraOutputScript: 'fully-native',
    defaultBulbulSpeaker: 'raviteja_te_narration',
    podcastScriptInstruction:
      'Write natural, modern spoken Telugu in Telugu script. Avoid overly literary Sanskritized words. Keep universal terms like portfolio, client, pricing in Latin script if natural.',
    isCodeMix: false,
  },
  {
    key: 'ta-IN',
    label: 'Tamil',
    shortLabel: 'த',
    nativeLabel: 'தமிழ்',
    sarvamCode: 'ta-IN',
    bulbulLangToken: 'ta',
    mayuraMode: 'modern-colloquial',
    mayuraOutputScript: 'fully-native',
    defaultBulbulSpeaker: 'senthil_ta_documentary',
    podcastScriptInstruction:
      'Write natural modern conversational Tamil in Tamil script. Avoid stiff textbook Tamil. Keep common modern terms in Latin script where natural.',
    isCodeMix: false,
  },
  {
    key: 'kn-IN',
    label: 'Kannada',
    shortLabel: 'ಕ',
    nativeLabel: 'ಕನ್ನಡ',
    sarvamCode: 'kn-IN',
    bulbulLangToken: 'kn',
    mayuraMode: 'modern-colloquial',
    mayuraOutputScript: 'fully-native',
    defaultBulbulSpeaker: 'prajwal_kn_narration',
    podcastScriptInstruction:
      'Write natural modern conversational Kannada in Kannada script. Keep common career/business English words in Latin script where natural.',
    isCodeMix: false,
  },
  {
    key: 'ml-IN',
    label: 'Malayalam',
    shortLabel: 'മ',
    nativeLabel: 'മലയാളം',
    sarvamCode: 'ml-IN',
    bulbulLangToken: 'ml',
    mayuraMode: 'modern-colloquial',
    mayuraOutputScript: 'fully-native',
    defaultBulbulSpeaker: 'midhun_ml_companion',
    podcastScriptInstruction:
      'Write natural modern conversational Malayalam in Malayalam script. Keep common modern career/business words in Latin script where natural.',
    isCodeMix: false,
  },
  {
    key: 'bn-IN',
    label: 'Bengali',
    shortLabel: 'বা',
    nativeLabel: 'বাংলা',
    sarvamCode: 'bn-IN',
    bulbulLangToken: 'bn',
    mayuraMode: 'modern-colloquial',
    mayuraOutputScript: 'fully-native',
    defaultBulbulSpeaker: 'roopa_bn_conversational',
    podcastScriptInstruction:
      'Write natural modern conversational Bengali in Bengali script. Keep common career/business words in Latin script where natural.',
    isCodeMix: false,
  },
  {
    key: 'mr-IN',
    label: 'Marathi',
    shortLabel: 'म',
    nativeLabel: 'मराठी',
    sarvamCode: 'mr-IN',
    bulbulLangToken: 'mr',
    mayuraMode: 'modern-colloquial',
    mayuraOutputScript: 'fully-native',
    defaultBulbulSpeaker: 'soham_mr_narration',
    podcastScriptInstruction:
      'Write natural modern conversational Marathi in Devanagari script. Keep common career/business words in Latin script where natural.',
    isCodeMix: false,
  },
  {
    key: 'gu-IN',
    label: 'Gujarati',
    shortLabel: 'ગુ',
    nativeLabel: 'ગુજરાતી',
    sarvamCode: 'gu-IN',
    bulbulLangToken: 'gu',
    mayuraMode: 'modern-colloquial',
    mayuraOutputScript: 'fully-native',
    defaultBulbulSpeaker: 'pooja_gu_conversational',
    podcastScriptInstruction:
      'Write natural modern conversational Gujarati in Gujarati script. Keep common career/business words in Latin script where natural.',
    isCodeMix: false,
  },
  {
    key: 'pa-IN',
    label: 'Punjabi',
    shortLabel: 'ਪੰ',
    nativeLabel: 'ਪੰਜਾਬੀ',
    sarvamCode: 'pa-IN',
    bulbulLangToken: 'pa',
    mayuraMode: 'modern-colloquial',
    mayuraOutputScript: 'fully-native',
    defaultBulbulSpeaker: 'harpreet_pa_narration',
    podcastScriptInstruction:
      'Write natural modern conversational Punjabi in Gurmukhi script. Keep common career/business words in Latin script where natural.',
    isCodeMix: false,
  },
  {
    key: 'od-IN',
    label: 'Odia',
    shortLabel: 'ଓ',
    nativeLabel: 'ଓଡ଼ିଆ',
    sarvamCode: 'od-IN',
    bulbulLangToken: 'or', // Verified quirk: Bulbul v4 persona IDs use 'or', BCP-47 code is 'od-IN'
    mayuraMode: 'modern-colloquial',
    mayuraOutputScript: 'fully-native',
    defaultBulbulSpeaker: 'prasanta_or_documentary',
    podcastScriptInstruction:
      'Write natural modern conversational Odia in Odia script. Keep common career/business words in Latin script where natural.',
    isCodeMix: false,
  },
];

export const LANGUAGE_MAP: Record<LangStyleKey, LanguageConfig> = Object.fromEntries(
  LANGUAGES.map((lang) => [lang.key, lang])
) as Record<LangStyleKey, LanguageConfig>;

export function getLanguageConfig(key: string | undefined | null): LanguageConfig {
  if (key && key in LANGUAGE_MAP) {
    return LANGUAGE_MAP[key as LangStyleKey];
  }
  return LANGUAGE_MAP['en-IN'];
}

export function isValidLangStyle(key: string): key is LangStyleKey {
  return key in LANGUAGE_MAP;
}
