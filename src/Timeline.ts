import type { PinRecord } from "./types";

export class Timeline {
  private minYear: number;
  private maxYear: number;
  private year: number;

  constructor(minYear: number, maxYear: number, startYear: number) {
    const safeMin = Math.min(minYear, maxYear);
    const safeMax = Math.max(minYear, maxYear);
    this.minYear = safeMin;
    this.maxYear = safeMax;
    this.year = clamp(startYear, safeMin, safeMax);
  }

  setRange(minYear: number, maxYear: number): void {
    this.minYear = Math.min(minYear, maxYear);
    this.maxYear = Math.max(minYear, maxYear);
    this.year = clamp(this.year, this.minYear, this.maxYear);
  }

  setYear(year: number): void {
    this.year = clamp(year, this.minYear, this.maxYear);
  }

  getYear(): number {
    return this.year;
  }

  getMin(): number {
    return this.minYear;
  }

  getMax(): number {
    return this.maxYear;
  }

  isPinVisible(pin: PinRecord): boolean {
    if (pin.startYear !== null && this.year < pin.startYear) return false;
    if (pin.endYear !== null && this.year > pin.endYear) return false;
    return true;
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
