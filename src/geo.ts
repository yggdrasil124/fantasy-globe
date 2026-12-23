import * as THREE from "three";

const DEG2RAD = Math.PI / 180;

export interface LatLon {
  lat: number;
  lon: number;
}

export function normalizeLongitude(lon: number): number {
  let value = ((lon + 180) % 360 + 360) % 360 - 180;
  if (value === -180 && lon > 0) value = 180;
  return value;
}

export function clampLatitude(lat: number): number {
  return Math.max(-89.999, Math.min(89.999, lat));
}

export function latLonToVector3(
  lat: number,
  lon: number,
  radius = 1,
): THREE.Vector3 {
  const phi = (normalizeLongitude(lon) + 180) * DEG2RAD;
  const theta = (90 - clampLatitude(lat)) * DEG2RAD;
  return new THREE.Vector3(
    -radius * Math.cos(phi) * Math.sin(theta),
    radius * Math.cos(theta),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

export function vector3ToLatLon(point: THREE.Vector3): LatLon {
  const radius = point.length();
  if (radius === 0) return { lat: 0, lon: 0 };
  const lat = 90 - Math.acos(point.y / radius) / DEG2RAD;
  const phi = Math.atan2(point.z, -point.x);
  return {
    lat,
    lon: normalizeLongitude(phi / DEG2RAD - 180),
  };
}

export function parseCoordinate(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string") return null;
  const parsed = Number.parseFloat(value.replace(/[^\d.+-]/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseYear(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string") return null;

  const text = value.trim().toUpperCase();
  if (!text) return null;

  const match = text.match(/^(-?\d+(?:\.\d+)?)\s*(BCE|BC|CE|AD)?$/);
  if (!match) return null;

  const number = Number.parseFloat(match[1]);
  if (!Number.isFinite(number)) return null;

  if (match[2] === "BCE" || match[2] === "BC") return -Math.abs(number);
  return number;
}

export function formatYear(year: number): string {
  const rounded = Math.round(year);
  if (rounded < 0) return `${Math.abs(rounded)} BCE`;
  if (rounded === 0) return "Year 0";
  return `${rounded} CE`;
}
