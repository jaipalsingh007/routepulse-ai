export interface RoadNode {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  isHub?: boolean;
}

export interface RoadSegment {
  id: string;
  name: string;
  from: string;
  to: string;
  distanceKm: number;
  speedLimitKmh: number;
  baseCongestion: number; // 1.0 = free flow, 2.0 = heavy traffic
}

export const BENGALURU_DEPOT: RoadNode = {
  id: "hub-koramangala",
  name: "Koramangala Fulfillment Hub",
  area: "Koramangala 4th Block",
  lat: 12.9352,
  lng: 77.6245,
  isHub: true,
};

export const BENGALURU_NODES: RoadNode[] = [
  BENGALURU_DEPOT,
  { id: "n-mgroad", name: "MG Road Trinity Circle", area: "MG Road", lat: 12.9746, lng: 77.6197 },
  { id: "n-indiranagar", name: "Indiranagar 100ft Rd", area: "Indiranagar", lat: 12.9784, lng: 77.6408 },
  { id: "n-domlur", name: "Domlur Flyover", area: "Domlur", lat: 12.9609, lng: 77.6387 },
  { id: "n-hal", name: "HAL Old Airport Rd", area: "HAL", lat: 12.9592, lng: 77.6695 },
  { id: "n-marathahalli", name: "Marathahalli Bridge", area: "Marathahalli", lat: 12.9591, lng: 77.7012 },
  { id: "n-whitefield", name: "Whitefield ITPL Gate", area: "Whitefield", lat: 12.9854, lng: 77.7366, isHub: true },
  { id: "n-hoodi", name: "Hoodi Junction", area: "Hoodi", lat: 12.9918, lng: 77.7161 },
  { id: "n-krpuram", name: "KR Puram Hanging Bridge", area: "KR Puram", lat: 13.0012, lng: 77.6795 },
  { id: "n-byappanahalli", name: "Baiyappanahalli Depot", area: "Baiyappanahalli", lat: 12.9907, lng: 77.6524 },
  { id: "n-ulsoor", name: "Ulsoor Lake Junction", area: "Ulsoor", lat: 12.9817, lng: 77.6285 },
  { id: "n-shivajinagar", name: "Shivajinagar Bus Stand", area: "Shivajinagar", lat: 12.9857, lng: 77.6057 },
  { id: "n-mekhri", name: "Mekhri Circle", area: "Sadashivanagar", lat: 13.0124, lng: 77.5835 },
  { id: "n-hebbal", name: "Hebbal Flyover", area: "Hebbal", lat: 13.0358, lng: 77.597, isHub: true },
  { id: "n-yelahanka", name: "Yelahanka New Town", area: "Yelahanka", lat: 13.0994, lng: 77.5963 },
  { id: "n-yeshwanthpur", name: "Yeshwanthpur Circle", area: "Yeshwanthpur", lat: 13.0226, lng: 77.5549 },
  { id: "n-peenya", name: "Peenya Industrial Area", area: "Peenya", lat: 13.0285, lng: 77.5197 },
  { id: "n-rajajinagar", name: "Rajajinagar Navrang", area: "Rajajinagar", lat: 12.9982, lng: 77.553 },
  { id: "n-majestic", name: "Majestic Kempegowda", area: "Majestic", lat: 12.9767, lng: 77.5713 },
  { id: "n-lalbagh", name: "Lalbagh West Gate", area: "Basavanagudi", lat: 12.9498, lng: 77.5801 },
  { id: "n-jayanagar", name: "Jayanagar 4th Block", area: "Jayanagar", lat: 12.9299, lng: 77.5848 },
  { id: "n-banashankari", name: "Banashankari TTMC", area: "Banashankari", lat: 12.9255, lng: 77.5468 },
  { id: "n-jpnagar", name: "JP Nagar 6th Phase", area: "JP Nagar", lat: 12.9063, lng: 77.5857 },
  { id: "n-btm", name: "BTM Layout Udupi Garden", area: "BTM Layout", lat: 12.9166, lng: 77.6101 },
  { id: "n-silkboard", name: "Silk Board Junction", area: "Silk Board", lat: 12.9177, lng: 77.6238 },
  { id: "n-hsr", name: "HSR Layout 27th Main", area: "HSR Layout", lat: 12.9121, lng: 77.6446 },
  { id: "n-bellandur", name: "Bellandur Ecospace ORR", area: "Bellandur", lat: 12.9279, lng: 77.6762 },
  { id: "n-ecity", name: "Electronic City Phase 1", area: "Electronic City", lat: 12.8452, lng: 77.6602, isHub: true },
];

export const BENGALURU_SEGMENTS: RoadSegment[] = [
  { id: "seg-kora-domlur", name: "Inner Ring Rd (Koramangala–Domlur)", from: "hub-koramangala", to: "n-domlur", distanceKm: 3.6, speedLimitKmh: 40, baseCongestion: 1.25 },
  { id: "seg-kora-mg", name: "Richmond–Koramangala Link", from: "hub-koramangala", to: "n-mgroad", distanceKm: 5.1, speedLimitKmh: 38, baseCongestion: 1.32 },
  { id: "seg-kora-lalbagh", name: "Hosur Rd–Lalbagh Spur", from: "hub-koramangala", to: "n-lalbagh", distanceKm: 5.4, speedLimitKmh: 36, baseCongestion: 1.28 },
  { id: "seg-kora-btm", name: "20th Main BTM–Koramangala", from: "hub-koramangala", to: "n-btm", distanceKm: 2.8, speedLimitKmh: 34, baseCongestion: 1.22 },
  { id: "seg-kora-silk", name: "Hosur Rd (Koramangala–Silk Board)", from: "hub-koramangala", to: "n-silkboard", distanceKm: 2.3, speedLimitKmh: 35, baseCongestion: 1.55 },
  { id: "seg-kora-hsr", name: "Agara–Koramangala Link", from: "hub-koramangala", to: "n-hsr", distanceKm: 3.7, speedLimitKmh: 38, baseCongestion: 1.18 },

  { id: "seg-domlur-ind", name: "100ft Rd (Domlur–Indiranagar)", from: "n-domlur", to: "n-indiranagar", distanceKm: 2.3, speedLimitKmh: 35, baseCongestion: 1.3 },
  { id: "seg-domlur-hal", name: "HAL Old Airport Rd (Domlur–HAL)", from: "n-domlur", to: "n-hal", distanceKm: 3.5, speedLimitKmh: 42, baseCongestion: 1.25 },
  { id: "seg-domlur-mg", name: "Old Airport Rd–Trinity", from: "n-domlur", to: "n-mgroad", distanceKm: 2.9, speedLimitKmh: 36, baseCongestion: 1.35 },

  { id: "seg-hal-maratha", name: "HAL Rd (HAL–Marathahalli)", from: "n-hal", to: "n-marathahalli", distanceKm: 3.8, speedLimitKmh: 42, baseCongestion: 1.45 },
  { id: "seg-maratha-bellandur", name: "Outer Ring Rd (Marathahalli–Bellandur)", from: "n-marathahalli", to: "n-bellandur", distanceKm: 4.8, speedLimitKmh: 48, baseCongestion: 1.5 },
  { id: "seg-maratha-whitefield", name: "Varthur Rd (Marathahalli–Whitefield)", from: "n-marathahalli", to: "n-whitefield", distanceKm: 5.5, speedLimitKmh: 42, baseCongestion: 1.42 },
  { id: "seg-maratha-hoodi", name: "ITPL Main Rd (Marathahalli–Hoodi)", from: "n-marathahalli", to: "n-hoodi", distanceKm: 4.1, speedLimitKmh: 40, baseCongestion: 1.38 },

  { id: "seg-hoodi-whitefield", name: "ITPL Rd (Hoodi–Whitefield)", from: "n-hoodi", to: "n-whitefield", distanceKm: 2.6, speedLimitKmh: 38, baseCongestion: 1.32 },
  { id: "seg-hoodi-krpuram", name: "Whitefield Main Rd (Hoodi–KR Puram)", from: "n-hoodi", to: "n-krpuram", distanceKm: 4.4, speedLimitKmh: 42, baseCongestion: 1.4 },
  { id: "seg-krpuram-byap", name: "Old Madras Rd (KR Puram–Baiyappanahalli)", from: "n-krpuram", to: "n-byappanahalli", distanceKm: 3.4, speedLimitKmh: 45, baseCongestion: 1.35 },
  { id: "seg-byap-ind", name: "CMH Rd (Baiyappanahalli–Indiranagar)", from: "n-byappanahalli", to: "n-indiranagar", distanceKm: 2.2, speedLimitKmh: 35, baseCongestion: 1.25 },
  { id: "seg-krpuram-hebbal", name: "Outer Ring Rd North (KR Puram–Hebbal)", from: "n-krpuram", to: "n-hebbal", distanceKm: 11.4, speedLimitKmh: 55, baseCongestion: 1.3 },

  { id: "seg-ind-ulsoor", name: "100ft–Ulsoor Lake Corridor", from: "n-indiranagar", to: "n-ulsoor", distanceKm: 1.8, speedLimitKmh: 34, baseCongestion: 1.25 },
  { id: "seg-ulsoor-mg", name: "Ulsoor–Trinity MG Rd", from: "n-ulsoor", to: "n-mgroad", distanceKm: 1.6, speedLimitKmh: 32, baseCongestion: 1.3 },
  { id: "seg-ulsoor-shivaji", name: "Kamaraj Rd (Ulsoor–Shivajinagar)", from: "n-ulsoor", to: "n-shivajinagar", distanceKm: 2.8, speedLimitKmh: 32, baseCongestion: 1.35 },
  { id: "seg-mg-shivaji", name: "Cubbon Rd (MG Rd–Shivajinagar)", from: "n-mgroad", to: "n-shivajinagar", distanceKm: 2.2, speedLimitKmh: 34, baseCongestion: 1.28 },
  { id: "seg-mg-majestic", name: "Kasturba–KG Rd (MG Rd–Majestic)", from: "n-mgroad", to: "n-majestic", distanceKm: 5.8, speedLimitKmh: 35, baseCongestion: 1.4 },
  { id: "seg-mg-lalbagh", name: "Richmond–Lalbagh Rd", from: "n-mgroad", to: "n-lalbagh", distanceKm: 5.2, speedLimitKmh: 36, baseCongestion: 1.26 },

  { id: "seg-shivaji-mekhri", name: "Jayamahal Rd (Shivajinagar–Mekhri)", from: "n-shivajinagar", to: "n-mekhri", distanceKm: 4.3, speedLimitKmh: 44, baseCongestion: 1.22 },
  { id: "seg-mekhri-hebbal", name: "Bellary Rd NH-44 (Mekhri–Hebbal)", from: "n-mekhri", to: "n-hebbal", distanceKm: 3.4, speedLimitKmh: 52, baseCongestion: 1.35 },
  { id: "seg-hebbal-yelahanka", name: "Airport Elevated Expwy (Hebbal–Yelahanka)", from: "n-hebbal", to: "n-yelahanka", distanceKm: 7.5, speedLimitKmh: 65, baseCongestion: 1.12 },
  { id: "seg-hebbal-yesh", name: "ORR West (Hebbal–Yeshwanthpur)", from: "n-hebbal", to: "n-yeshwanthpur", distanceKm: 5.4, speedLimitKmh: 48, baseCongestion: 1.28 },
  { id: "seg-mekhri-yesh", name: "CV Raman Rd (Mekhri–Yeshwanthpur)", from: "n-mekhri", to: "n-yeshwanthpur", distanceKm: 3.9, speedLimitKmh: 42, baseCongestion: 1.24 },

  { id: "seg-yesh-peenya", name: "Tumkur Rd NH-48 (Yeshwanthpur–Peenya)", from: "n-yeshwanthpur", to: "n-peenya", distanceKm: 4.2, speedLimitKmh: 48, baseCongestion: 1.38 },
  { id: "seg-yesh-rajaji", name: "Dr Rajkumar Rd (Yeshwanthpur–Rajajinagar)", from: "n-yeshwanthpur", to: "n-rajajinagar", distanceKm: 3.1, speedLimitKmh: 38, baseCongestion: 1.25 },
  { id: "seg-rajaji-majestic", name: "Chord Rd–Okalipuram (Rajajinagar–Majestic)", from: "n-rajajinagar", to: "n-majestic", distanceKm: 3.7, speedLimitKmh: 36, baseCongestion: 1.35 },
  { id: "seg-majestic-lalbagh", name: "JC Rd (Majestic–Lalbagh)", from: "n-majestic", to: "n-lalbagh", distanceKm: 3.6, speedLimitKmh: 34, baseCongestion: 1.32 },
  { id: "seg-rajaji-banashankari", name: "West of Chord Rd (Rajajinagar–Banashankari)", from: "n-rajajinagar", to: "n-banashankari", distanceKm: 9.2, speedLimitKmh: 44, baseCongestion: 1.26 },

  { id: "seg-lalbagh-jaya", name: "RV Rd (Lalbagh–Jayanagar)", from: "n-lalbagh", to: "n-jayanagar", distanceKm: 2.5, speedLimitKmh: 36, baseCongestion: 1.18 },
  { id: "seg-jaya-btm", name: "Bannerghatta–BTM Link", from: "n-jayanagar", to: "n-btm", distanceKm: 3.3, speedLimitKmh: 38, baseCongestion: 1.24 },
  { id: "seg-jaya-jp", name: "11th Main (Jayanagar–JP Nagar)", from: "n-jayanagar", to: "n-jpnagar", distanceKm: 2.8, speedLimitKmh: 36, baseCongestion: 1.16 },
  { id: "seg-jaya-bana", name: "Kanakapura Link (Jayanagar–Banashankari)", from: "n-jayanagar", to: "n-banashankari", distanceKm: 4.4, speedLimitKmh: 40, baseCongestion: 1.2 },
  { id: "seg-bana-jp", name: "ORR South (Banashankari–JP Nagar)", from: "n-banashankari", to: "n-jpnagar", distanceKm: 4.9, speedLimitKmh: 44, baseCongestion: 1.22 },
  { id: "seg-jp-btm", name: "ORR (JP Nagar–BTM Layout)", from: "n-jpnagar", to: "n-btm", distanceKm: 3.2, speedLimitKmh: 42, baseCongestion: 1.32 },

  { id: "seg-btm-silk", name: "ORR Bottleneck (BTM–Silk Board)", from: "n-btm", to: "n-silkboard", distanceKm: 1.7, speedLimitKmh: 32, baseCongestion: 1.72 },
  { id: "seg-silk-hsr", name: "ORR (Silk Board–HSR Layout)", from: "n-silkboard", to: "n-hsr", distanceKm: 2.6, speedLimitKmh: 40, baseCongestion: 1.48 },
  { id: "seg-hsr-bellandur", name: "Outer Ring Rd (HSR–Bellandur)", from: "n-hsr", to: "n-bellandur", distanceKm: 4.2, speedLimitKmh: 48, baseCongestion: 1.45 },
  { id: "seg-silk-ecity", name: "Hosur Rd Elevated (Silk Board–Electronic City)", from: "n-silkboard", to: "n-ecity", distanceKm: 9.6, speedLimitKmh: 62, baseCongestion: 1.26 },
  { id: "seg-hsr-ecity", name: "Haralur–Hosa Rd Bypass (HSR–Electronic City)", from: "n-hsr", to: "n-ecity", distanceKm: 10.4, speedLimitKmh: 45, baseCongestion: 1.2 },
  { id: "seg-jp-ecity", name: "NICE Peripheral Rd (JP Nagar–Electronic City)", from: "n-jpnagar", to: "n-ecity", distanceKm: 12.8, speedLimitKmh: 72, baseCongestion: 1.08 },
];

export const DISRUPTION_PRESETS = [
  {
    segmentId: "seg-btm-silk",
    label: "Silk Board Flyover Gridlock",
    severity: "SEVERE" as const,
    multiplier: 2.5,
  },
  {
    segmentId: "seg-hsr-bellandur",
    label: "Outer Ring Rd Bellandur Waterlogging Closure",
    severity: "CLOSED" as const,
    multiplier: 99,
  },
  {
    segmentId: "seg-maratha-whitefield",
    label: "Marathahalli–Whitefield Metro Work Bottleneck",
    severity: "SEVERE" as const,
    multiplier: 2.1,
  },
  {
    segmentId: "seg-silk-ecity",
    label: "Hosur Elevated Expressway Maintenance Lane Closure",
    severity: "CLOSED" as const,
    multiplier: 99,
  },
  {
    segmentId: "seg-krpuram-hebbal",
    label: "KR Puram–Hebbal ORR Peak Monsoon Slowdown",
    severity: "MODERATE" as const,
    multiplier: 1.6,
  },
];
