/**
 * Country calling codes for the phone fields. Countries with a QuantumX chapter
 * (live or forming) come first, then the rest alphabetically.
 */
export type DialCode = { iso: string; country: string; code: string };

/** The flag emoji for a two-letter country code. Windows shows the letters instead, which still reads. */
export function flag(iso: string) {
  return String.fromCodePoint(...[...iso].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65));
}

export const DEFAULT_DIAL_CODE = "+91";

export const dialCodes: DialCode[] = [
  { iso: "IN", country: "India", code: "+91" },
  { iso: "AE", country: "United Arab Emirates", code: "+971" },
  { iso: "GB", country: "United Kingdom", code: "+44" },
  { iso: "SG", country: "Singapore", code: "+65" },
  { iso: "MY", country: "Malaysia", code: "+60" },
  { iso: "AU", country: "Australia", code: "+61" },
  { iso: "KZ", country: "Kazakhstan", code: "+7" },
  { iso: "SA", country: "Saudi Arabia", code: "+966" },
  { iso: "BH", country: "Bahrain", code: "+973" },
  { iso: "BD", country: "Bangladesh", code: "+880" },
  { iso: "BR", country: "Brazil", code: "+55" },
  { iso: "CA", country: "Canada", code: "+1" },
  { iso: "CN", country: "China", code: "+86" },
  { iso: "EG", country: "Egypt", code: "+20" },
  { iso: "FR", country: "France", code: "+33" },
  { iso: "DE", country: "Germany", code: "+49" },
  { iso: "HK", country: "Hong Kong", code: "+852" },
  { iso: "ID", country: "Indonesia", code: "+62" },
  { iso: "IE", country: "Ireland", code: "+353" },
  { iso: "IT", country: "Italy", code: "+39" },
  { iso: "JP", country: "Japan", code: "+81" },
  { iso: "JO", country: "Jordan", code: "+962" },
  { iso: "KE", country: "Kenya", code: "+254" },
  { iso: "KW", country: "Kuwait", code: "+965" },
  { iso: "NP", country: "Nepal", code: "+977" },
  { iso: "NL", country: "Netherlands", code: "+31" },
  { iso: "NZ", country: "New Zealand", code: "+64" },
  { iso: "NG", country: "Nigeria", code: "+234" },
  { iso: "OM", country: "Oman", code: "+968" },
  { iso: "PK", country: "Pakistan", code: "+92" },
  { iso: "PH", country: "Philippines", code: "+63" },
  { iso: "QA", country: "Qatar", code: "+974" },
  { iso: "ZA", country: "South Africa", code: "+27" },
  { iso: "KR", country: "South Korea", code: "+82" },
  { iso: "ES", country: "Spain", code: "+34" },
  { iso: "LK", country: "Sri Lanka", code: "+94" },
  { iso: "SE", country: "Sweden", code: "+46" },
  { iso: "CH", country: "Switzerland", code: "+41" },
  { iso: "TH", country: "Thailand", code: "+66" },
  { iso: "TR", country: "Turkey", code: "+90" },
  { iso: "US", country: "United States", code: "+1" },
  { iso: "VN", country: "Vietnam", code: "+84" },
];
