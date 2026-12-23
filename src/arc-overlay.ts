import * as THREE from "three";
import { latLonToVector3 } from "./geo";
import type { PinRecord } from "./types";

const RADIUS = 1.014;
const DEG_STEP = Math.PI / 90;

export interface ArcDef {
  name: string;
  color: string;
}

export class ArcOverlay {
  private readonly group = new THREE.Group();
  private readonly materials = new Set<THREE.Material>();
  private readonly geometries = new Set<THREE.BufferGeometry>();
  private active = new Set<string>();

  constructor(private readonly globeGroup: THREE.Group) {
    this.group.name = "fg-arc-overlay";
    this.globeGroup.add(this.group);
  }

  setActive(names: Set<string>): void {
    this.active = new Set(names);
  }

  render(pins: PinRecord[], year: number, arcColors: Map<string, string>): void {
    this.clear();
    const byArc = new Map<string, PinRecord[]>();
    for (const pin of pins) {
      if (pin.lat === null || pin.lon === null) continue;
      if (pin.startYear !== null && year < pin.startYear) continue;
      // allow undated pins; if endYear exists respect it
      if (pin.endYear !== null && year > pin.endYear) continue;
      for (const arc of pin.arc ?? []) {
        if (!this.active.has(arc)) continue;
        const list = byArc.get(arc) ?? [];
        list.push(pin);
        byArc.set(arc, list);
      }
    }

    for (const [arc, list] of byArc) {
      const sorted = [...list].sort((a, b) => (a.arcOrder ?? a.startYear ?? 999999) - (b.arcOrder ?? b.startYear ?? 999999) || a.title.localeCompare(b.title));
      for (let i = 0; i < sorted.length - 1; i++) {
        const a = sorted[i];
        const b = sorted[i + 1];
        if (a.lat === null || a.lon === null || b.lat === null || b.lon === null) continue;
        const line = this.createArcLine(a.lat, a.lon, b.lat, b.lon, arcColors.get(arc) ?? "#f4c95d");
        if (line) this.group.add(line);
      }
    }
  }

  dispose(): void {
    this.clear();
    this.group.removeFromParent();
  }

  private clear(): void {
    for (const child of [...this.group.children]) {
      this.group.remove(child);
      const any = child as THREE.Line;
      any.geometry?.dispose();
      const mat = any.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose()); else mat?.dispose();
    }
    this.geometries.clear();
    this.materials.clear();
  }

  private createArcLine(lat1: number, lon1: number, lat2: number, lon2: number, colorHex: string): THREE.Line | null {
    const from = latLonToVector3(lat1, lon1, 1);
    const to = latLonToVector3(lat2, lon2, 1);
    const angle = Math.acos(THREE.MathUtils.clamp(from.dot(to), -1, 1));
    const steps = Math.max(2, Math.ceil(angle / DEG_STEP));
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      pts.push(new THREE.Vector3().copy(from).lerp(to, t).normalize().multiplyScalar(RADIUS));
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(pts);
    const material = new THREE.LineDashedMaterial({
      color: new THREE.Color(colorHex),
      transparent: true,
      opacity: 0.95,
      dashSize: 0.03,
      gapSize: 0.015,
      depthWrite: false,
    });
    const line = new THREE.Line(geometry, material);
    line.computeLineDistances();
    line.renderOrder = 2;
    line.frustumCulled = false;
    this.geometries.add(geometry);
    this.materials.add(material);
    return line;
  }
}
