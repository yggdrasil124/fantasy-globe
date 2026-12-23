import * as THREE from "three";
import { latLonToVector3, type LatLon } from "./geo";
import type { GlobeRoute } from "./types";

const DEG_STEP = Math.PI / 90;
const ROUTE_RADIUS = 1.011;

export class RouteLayer {
  private readonly group = new THREE.Group();
  private readonly savedGroup = new THREE.Group();
  private readonly draftGroup = new THREE.Group();
  private readonly materials = new Set<THREE.Material>();
  private readonly geometries = new Set<THREE.BufferGeometry>();

  constructor(
    private readonly globeGroup: THREE.Group,
  ) {
    this.group.name = "fg-route-layer";
    this.group.add(this.savedGroup, this.draftGroup);
    this.globeGroup.add(this.group);
  }

  setRoutes(routes: GlobeRoute[]): void {
    this.disposeGroup(this.savedGroup);
    for (const route of routes) {
      const color = new THREE.Color(route.color || "#7dd3fc");
      const line = this.createLine(route.points, color, 0.9, false);
      if (line) this.savedGroup.add(line);
      const pts = route.points.map((p) => latLonToVector3(p.lat, p.lon, ROUTE_RADIUS + 0.003));
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      const m = new THREE.PointsMaterial({ color, size: 0.018, transparent: true, opacity: 0.9, depthWrite: false });
      const dots = new THREE.Points(g, m);
      dots.renderOrder = 2;
      this.geometries.add(g); this.materials.add(m);
      this.savedGroup.add(dots);
    }
  }

  setDraft(points: LatLon[]): void {
    this.disposeGroup(this.draftGroup);
    if (!points.length) return;
    const color = new THREE.Color("#7dd3fc");
    if (points.length > 1) {
      const line = this.createLine(points, color, 0.7, false);
      if (line) this.draftGroup.add(line);
    }
    const pts = points.map((p) => latLonToVector3(p.lat, p.lon, ROUTE_RADIUS + 0.004));
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    const m = new THREE.PointsMaterial({ color, size: 0.024, transparent: true, opacity: 0.95, depthWrite: false });
    const dots = new THREE.Points(g, m);
    dots.renderOrder = 3;
    this.geometries.add(g); this.materials.add(m);
    this.draftGroup.add(dots);
  }

  dispose(): void {
    this.disposeGroup(this.savedGroup);
    this.disposeGroup(this.draftGroup);
    this.group.removeFromParent();
  }

  private disposeGroup(group: THREE.Group): void {
    for (const child of [...group.children]) {
      group.remove(child);
      const anyChild = child as THREE.Line | THREE.Points;
      anyChild.geometry?.dispose();
      const mat = anyChild.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((mm) => mm.dispose());
      else mat?.dispose();
    }
  }

  private createLine(points: LatLon[], color: THREE.Color, opacity: number, closed: boolean): THREE.Line | null {
    const samples = densify(points, ROUTE_RADIUS, closed);
    if (samples.length < 2) return null;
    const geometry = new THREE.BufferGeometry().setFromPoints(samples);
    const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    this.geometries.add(geometry); this.materials.add(material);
    const line = new THREE.Line(geometry, material);
    line.renderOrder = 2;
    line.frustumCulled = false;
    return line;
  }
}

function densify(points: LatLon[], radius: number, closed = false): THREE.Vector3[] {
  if (points.length < 2) return [];
  const ordered = closed && points.length >= 3 ? [...points, points[0]] : points;
  const samples: THREE.Vector3[] = [];
  for (let index = 0; index < ordered.length - 1; index += 1) {
    const from = latLonToVector3(ordered[index].lat, ordered[index].lon, 1);
    const to = latLonToVector3(ordered[index + 1].lat, ordered[index + 1].lon, 1);
    const angle = Math.acos(THREE.MathUtils.clamp(from.dot(to), -1, 1));
    const steps = Math.max(1, Math.ceil(angle / DEG_STEP));
    for (let step = 0; step < steps; step += 1) {
      const t = step / steps;
      samples.push(new THREE.Vector3().copy(from).lerp(to, t).normalize().multiplyScalar(radius));
    }
  }
  const last = ordered[ordered.length - 1];
  samples.push(latLonToVector3(last.lat, last.lon, radius));
  return samples;
}
