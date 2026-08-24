export type Country = {
  code: string;
  name: string;
  currency: string;
  locale: string;
};

export const COUNTRIES: Country[] = [
  { code: "PH", name: "Philippines", currency: "PHP", locale: "en-PH" },
  { code: "US", name: "United States", currency: "USD", locale: "en-US" },
  { code: "CA", name: "Canada", currency: "CAD", locale: "en-CA" },
  { code: "GB", name: "United Kingdom", currency: "GBP", locale: "en-GB" },
  { code: "AU", name: "Australia", currency: "AUD", locale: "en-AU" },
  { code: "NZ", name: "New Zealand", currency: "NZD", locale: "en-NZ" },
  { code: "SG", name: "Singapore", currency: "SGD", locale: "en-SG" },
  { code: "MY", name: "Malaysia", currency: "MYR", locale: "en-MY" },
  { code: "ID", name: "Indonesia", currency: "IDR", locale: "id-ID" },
  { code: "TH", name: "Thailand", currency: "THB", locale: "th-TH" },
  { code: "VN", name: "Vietnam", currency: "VND", locale: "vi-VN" },
  { code: "JP", name: "Japan", currency: "JPY", locale: "ja-JP" },
  { code: "KR", name: "South Korea", currency: "KRW", locale: "ko-KR" },
  { code: "CN", name: "China", currency: "CNY", locale: "zh-CN" },
  { code: "HK", name: "Hong Kong", currency: "HKD", locale: "en-HK" },
  { code: "TW", name: "Taiwan", currency: "TWD", locale: "zh-TW" },
  { code: "IN", name: "India", currency: "INR", locale: "en-IN" },
  { code: "AE", name: "United Arab Emirates", currency: "AED", locale: "en-AE" },
  { code: "SA", name: "Saudi Arabia", currency: "SAR", locale: "ar-SA" },
  { code: "EU", name: "Eurozone", currency: "EUR", locale: "en-IE" },
  { code: "DE", name: "Germany", currency: "EUR", locale: "de-DE" },
  { code: "FR", name: "France", currency: "EUR", locale: "fr-FR" },
  { code: "ES", name: "Spain", currency: "EUR", locale: "es-ES" },
  { code: "IT", name: "Italy", currency: "EUR", locale: "it-IT" },
  { code: "NL", name: "Netherlands", currency: "EUR", locale: "nl-NL" },
  { code: "IE", name: "Ireland", currency: "EUR", locale: "en-IE" },
  { code: "CH", name: "Switzerland", currency: "CHF", locale: "de-CH" },
  { code: "SE", name: "Sweden", currency: "SEK", locale: "sv-SE" },
  { code: "NO", name: "Norway", currency: "NOK", locale: "nb-NO" },
  { code: "DK", name: "Denmark", currency: "DKK", locale: "da-DK" },
  { code: "PL", name: "Poland", currency: "PLN", locale: "pl-PL" },
  { code: "BR", name: "Brazil", currency: "BRL", locale: "pt-BR" },
  { code: "MX", name: "Mexico", currency: "MXN", locale: "es-MX" },
  { code: "ZA", name: "South Africa", currency: "ZAR", locale: "en-ZA" },
  { code: "NG", name: "Nigeria", currency: "NGN", locale: "en-NG" },
  { code: "KE", name: "Kenya", currency: "KES", locale: "en-KE" },
];

export const CURRENCIES = [
  ...new Map(COUNTRIES.map((c) => [c.currency, c.currency])).keys(),
].sort();

export const DEFAULT_COUNTRY = "PH";
export const DEFAULT_CURRENCY = "PHP";
export const DEFAULT_LOCALE = "en-PH";

export function countryByCode(code: string): Country | undefined {
  return COUNTRIES.find((c) => c.code === code);
}

export function localeFor(country: string, currency: string): string {
  const match = COUNTRIES.find((c) => c.code === country && c.currency === currency);
  if (match) return match.locale;
  return COUNTRIES.find((c) => c.currency === currency)?.locale ?? DEFAULT_LOCALE;
}
