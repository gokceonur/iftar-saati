export interface City {
  /** Licence plate code, 1–81. People in Türkiye use it as a short name for a province. */
  plate: number;
  slug: string;
  name: string;
  /** Diyanet district id of the provincial centre. */
  id: string;
  lat: number;
  lng: number;
}

/**
 * One city's official times, packed to keep pages small.
 * Each entry in `days` is one day after `from`: six "HHMM" values in the order of `VAKITLER`.
 */
export interface CityTimes {
  from: string;
  days: string[];
}

/** First day of a hijri month, taken from the official calendar and never computed. */
export interface HijriMonth {
  start: string;
  year: number;
  month: number;
}
