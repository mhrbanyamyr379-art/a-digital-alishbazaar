// PostgreSQL regular expressions: literal input only, no user regex operators.
const ARABIC = /[\u0600-\u06ff]/u;
const GAP = "[[:space:]‌‍ـً-ْٰ]*";

export function listingSearchPatterns(input: string): string[] {
  const words = input.normalize("NFC")
    .replace(/[\u064b-\u0652\u0670\u0640]/gu, "")
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, "")
    .split(/[\s\u200c\u200d]+/u).filter(Boolean);
  return [...new Set(words)].map((word) => {
    const letters = Array.from(word);
    return letters.map((char, i) => {
      const literal = /[کك]/u.test(char) ? "[کك]"
        : /[یيى]/u.test(char) ? "[یيى]"
        : char.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
      const next = letters[i + 1];
      return literal + (next && ARABIC.test(char) && ARABIC.test(next) ? GAP : "");
    }).join("");
  });
}

// Each .or clause is ANDed by PostgREST: all words must occur, in any order.
// Quote the value so commas/parentheses cannot change the filter expression.
export function listingSearchClauses(input: string, titleOnly = false): string[] {
  return listingSearchPatterns(input).map((pattern) => {
    const value = JSON.stringify(pattern);
    return titleOnly ? `title.imatch.${value}`
      : `title.imatch.${value},description.imatch.${value}`;
  });
}