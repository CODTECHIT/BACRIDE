export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
  googleFont?: string;
}

/**
 * English + all 22 Eighth Schedule Indian languages.
 */
export const INDIAN_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', dir: 'ltr' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', dir: 'ltr', googleFont: 'Noto+Sans+Devanagari' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', dir: 'ltr', googleFont: 'Noto+Sans+Bengali' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', dir: 'ltr', googleFont: 'Noto+Sans+Telugu' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', dir: 'ltr', googleFont: 'Noto+Sans+Devanagari' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', dir: 'ltr', googleFont: 'Noto+Sans+Tamil' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', dir: 'rtl', googleFont: 'Noto+Sans+Arabic' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', dir: 'ltr', googleFont: 'Noto+Sans+Gujarati' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', dir: 'ltr', googleFont: 'Noto+Sans+Kannada' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', dir: 'ltr', googleFont: 'Noto+Sans+Malayalam' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', dir: 'ltr', googleFont: 'Noto+Sans+Oriya' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', dir: 'ltr', googleFont: 'Noto+Sans+Gurmukhi' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', dir: 'ltr', googleFont: 'Noto+Sans+Bengali' },
  { code: 'mai', name: 'Maithili', nativeName: 'मैथिली', dir: 'ltr', googleFont: 'Noto+Sans+Devanagari' },
  { code: 'sat', name: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', dir: 'ltr', googleFont: 'Noto+Sans+Ol+Chiki' },
  { code: 'ks', name: 'Kashmiri', nativeName: 'کٲشُر', dir: 'rtl', googleFont: 'Noto+Sans+Arabic' },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', dir: 'ltr', googleFont: 'Noto+Sans+Devanagari' },
  { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي', dir: 'rtl', googleFont: 'Noto+Sans+Arabic' },
  { code: 'kok', name: 'Konkani', nativeName: 'कोंकणी', dir: 'ltr', googleFont: 'Noto+Sans+Devanagari' },
  { code: 'doi', name: 'Dogri', nativeName: 'डोगरी', dir: 'ltr', googleFont: 'Noto+Sans+Devanagari' },
  { code: 'mni', name: 'Manipuri', nativeName: 'মৈতৈলোন্', dir: 'ltr', googleFont: 'Noto+Sans+Meetei+Mayek' },
  { code: 'brx', name: 'Bodo', nativeName: 'बड़ो', dir: 'ltr', googleFont: 'Noto+Sans+Devanagari' },
  { code: 'sa', name: 'Sanskrit', nativeName: 'संस्कृतम्', dir: 'ltr', googleFont: 'Noto+Sans+Devanagari' },
];

export function getLanguageOption(code?: string): LanguageOption {
  const base = (code || 'en').split('-')[0].toLowerCase();
  return INDIAN_LANGUAGES.find((l) => l.code === base) ?? INDIAN_LANGUAGES[0];
}
