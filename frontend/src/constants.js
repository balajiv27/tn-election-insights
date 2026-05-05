export const PARTY_COLORS = {
  TVK:        "#E63946",
  ADMK:       "#F4A261",
  DMK:        "#2A9D8F",
  PMK:        "#8338EC",
  INC:        "#118AB2",
  BJP:        "#FF6B35",
  CPI:        "#E63946",
  "CPI(M)":   "#C1121F",
  IUML:       "#2DC653",
  VCK:        "#3A86FF",
  DMDK:       "#FFB703",
  AMMKMNKZ:   "#8D99AE",
  NOTA:       "#6B7280",
  IND:        "#9CA3AF",
  OTHER:      "#ADB5BD",
};

// Alliance definitions for TN 2026
// Source: https://en.wikipedia.org/wiki/2026_Tamil_Nadu_Legislative_Assembly_election
// DMK+ = Secular Progressive Alliance (SPA)
// ADMK+ = AIADMK-led Alliance (includes BJP, PMK Anbumani faction, AMMK)
// TVK = contesting solo across all 234 seats
// "Others" has no parties list — catch-all for everything not in the three named alliances
export const ALLIANCES = {
  TVK: {
    label: "TVK Alliance",
    parties: ["TVK"],
    color: "#E63946",
  },
  "DMK+": {
    label: "DMK+ (SPA)",
    parties: ["DMK", "INC", "VCK", "CPI", "CPI(M)", "IUML", "DMDK"],
    color: "#2A9D8F",
  },
  "ADMK+": {
    label: "ADMK+ Alliance",
    parties: ["ADMK", "BJP", "PMK", "AMMKMNKZ"],
    color: "#F4A261",
  },
  Others: {
    label: "Others",
    parties: [],
    color: "#ADB5BD",
  },
};

export const PARTY_FULL_NAMES = {
  TVK:        "Tamilaga Vettri Kazhagam",
  ADMK:       "All India Anna Dravida Munnetra Kazhagam",
  DMK:        "Dravida Munnetra Kazhagam",
  PMK:        "Pattali Makkal Katchi",
  INC:        "Indian National Congress",
  BJP:        "Bharatiya Janata Party",
  CPI:        "Communist Party of India",
  "CPI(M)":   "Communist Party of India (Marxist)",
  IUML:       "Indian Union Muslim League",
  VCK:        "Viduthalai Chiruthaigal Katchi",
  DMDK:       "Desiya Murpokku Dravida Kazhagam",
  AMMKMNKZ:   "All India Makkal Munnetra Kazhagam",
  IND:        "Independent",
  NOTA:       "None of the Above",
};
