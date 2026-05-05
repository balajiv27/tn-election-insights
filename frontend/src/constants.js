// Party colors matched to actual flag themes
export const PARTY_COLORS = {
  DMK:        "#C41E3A",   // crimson — DMK flag: black field + red rising sun
  TVK:        "#FBBF24",   // gold    — TVK flag: red field + gold rising sun (gold chosen to distinguish from DMK crimson)
  ADMK:       "#16A34A",   // green   — ADMK flag: green field
  BJP:        "#F97316",   // saffron/orange
  INC:        "#15803D",   // dark green (darker than ADMK to distinguish; INC is inside DMK+ alliance)
  PMK:        "#EAB308",   // yellow/gold — PMK flag
  CPI:        "#B91C1C",   // communist red
  "CPI(M)":  "#991B1B",   // darker communist red
  IUML:       "#059669",   // emerald green — IUML flag
  VCK:        "#3A86FF",   // blue — VCK flag
  DMDK:       "#F59E0B",   // amber — DMDK flag
  AMMKMNKZ:  "#8D99AE",   // gray
  NOTA:       "#6B7280",   // medium gray
  IND:        "#9CA3AF",   // light gray
  OTHER:      "#ADB5BD",   // lighter gray
};

// Alliance definitions — parties, display label, and flag-accurate color
export const ALLIANCES = {
  TVK: {
    label: "TVK Alliance",
    parties: ["TVK"],
    color: "#FBBF24",   // gold (TVK flag's distinctive color)
    bgColor: "#FBBF2415",
    borderColor: "#FBBF2455",
  },
  "DMK+": {
    label: "DMK+ (SPA)",
    parties: ["DMK", "INC", "VCK", "CPI", "CPI(M)", "IUML", "DMDK"],
    color: "#C41E3A",   // crimson (DMK flag red)
    bgColor: "#C41E3A15",
    borderColor: "#C41E3A55",
  },
  "ADMK+": {
    label: "ADMK+ Alliance",
    parties: ["ADMK", "BJP", "PMK", "AMMKMNKZ"],
    color: "#16A34A",   // green (ADMK flag green)
    bgColor: "#16A34A15",
    borderColor: "#16A34A55",
  },
  Others: {
    label: "Others",
    parties: [],
    color: "#6B7280",
    bgColor: "#6B728015",
    borderColor: "#6B728055",
  },
};

// Margin band definitions — for categorizing closeness of contests
export const MARGIN_BANDS = [
  { key: "razor",       label: "Razor Edge",   max: 1000,      color: "#EF4444" },
  { key: "tight",       label: "Tight",        max: 5000,      color: "#F97316" },
  { key: "moderate",    label: "Moderate",     max: 15000,     color: "#EAB308" },
  { key: "comfortable", label: "Comfortable",  max: 30000,     color: "#22C55E" },
  { key: "landslide",   label: "Landslide",    max: Infinity,  color: "#3B82F6" },
];

export const MARGIN_BAND_COLORS = {
  razor:       "#EF4444",
  tight:       "#F97316",
  moderate:    "#EAB308",
  comfortable: "#22C55E",
  landslide:   "#3B82F6",
  unknown:     "#6B7280",
};

// Party full names for tooltips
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

export const TOTAL_SEATS = 234;
export const MAJORITY = 118;
