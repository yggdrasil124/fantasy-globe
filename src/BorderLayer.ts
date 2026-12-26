import * as THREE from "three";
import { latLonToVector3, type LatLon } from "./geo";
import type { GlobeBorder } from "./types";

const DEG_STEP = Math.PI / 90;
const BORDER_RADIUS = 1.008;
const FILL_RADIUS = BORDER_RADIUS - 0.001;
const DRAFT_COLOR = "#f4c95d";
const MAX_FILL_EDGE = THREE.MathUtils.degToRad(7);
const MAX_FILL_DEPTH = 5;

interface BorderLabelEntry {
  label: HTMLDivElement;
  center: THREE.Vector3;
}

export class BorderLayer {
  private readonly group = new THREE.Group();
  private readonly savedGroup = new THREE.Group();
  private readonly draftGroup = new THREE.Group();
  private readonly materials = new Set<THREE.Material>();
  private readonly geometries = new Set<THREE.BufferGeometry>();
  private readonly labels = new Map<string, BorderLabelEntry>();
  private readonly worldPosition = new THREE.Vector3();
  private readonly projected = new THREE.Vector3();
  private readonly normal = new THREE.Vector3();
  private readonly toCamera = new THREE.Vector3();
  private labelsVisible = true;

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    private readonly globeGroup: THREE.Group,
    private readonly canvas: HTMLCanvasElement,
    private readonly labelsEl: HTMLElement,
  ) {
    this.group.name = "fg-border-layer";
    this.group.add(this.savedGroup, this.draftGroup);
    this.globeGroup.add(this.group);
  }

  setBorders(borders: GlobeBorder[]): void {
    this.clearSaved();
    for (const border of borders) this.addBorder(border);
  }

  setDraft(points: LatLon[]): void {
    this.clearDraft();
    if (points.length === 0) return;

    const color = colorFor(DRAFT_COLOR);
    if (points.length > 1) {
      const line = this.createLine(points, color, 0.82);
      if (line) this.draftGroup.add(line);
    }

    if (points.length >= 3) {
      const closing = this.createLine(
        [points[points.length - 1], points[0]],
        color,
        0.5,
      );
      if (closing) this.draftGroup.add(closing);

      const fill = this.createFill(points, color, 0.12);
      if (fill) this.draftGroup.add(fill);
    }

    const vertices = points.map((point) =>
      latLonToVector3(point.lat, point.lon, BORDER_RADIUS + 0.004),
    );
    const geometry = new THREE.BufferGeometry().setFromPoints(vertices);
    const material = new THREE.PointsMaterial({
      color,
      size: 0.026,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const markers = new THREE.Points(geometry, material);
    markers.renderOrder = 3;
    this.geometries.add(geometry);
    this.materials.add(material);
    this.draftGroup.add(markers);
  }

  setLabelsVisible(visible: boolean): void {
    this.labelsVisible = visible;
    if (visible) {
      this.refreshLabels();
      return;
    }
    for (const entry of this.labels.values()) {
      entry.label.setCssStyles({ display: "none" });
    }
  }

  refreshLabels(): void {
    if (!this.labelsVisible) return;
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    for (const entry of this.labels.values()) {
      this.worldPosition.copy(entry.center);
      this.globeGroup.localToWorld(this.worldPosition);
      const facing = this.isFacingWorldPosition();
      this.projected.copy(this.worldPosition).project(this.camera);
      const behind = this.projected.z > 1;
      if (
        behind ||
        !facing ||
        Math.abs(this.projected.x) > 1.1 ||
        Math.abs(this.projected.y) > 1.1
      ) {
        entry.label.setCssStyles({ display: "none" });
        continue;
      }

      entry.label.setCssStyles({
        display: "",
        transform: `translate(-50%, -50%) translate(${(
          (this.projected.x * 0.5 + 0.5) *
          width
        ).toFixed(1)}px, ${((-this.projected.y * 0.5 + 0.5) * height).toFixed(
          1,
        )}px)`,
      });
    }
  }

  dispose(): void {
    this.clearSaved();
    this.clearDraft();
    this.group.removeFromParent();
  }

  private addBorder(border: GlobeBorder): void {
    if (border.points.length < 2) return;

    if (border.points.length >= 3) {
      if (border.fill) {
        const fill = this.createFill(
          border.points,
          colorFor(border.fill),
          0.26,
        );
        if (fill) this.savedGroup.add(fill);
      }

      const label = this.labelsEl.createDiv({ cls: "fg-region-label" });
      label.setText(border.name);
      label.setCssStyles({ display: "none" });
      this.labels.set(border.id, {
        label,
        center: centroidFor(border.points),
      });
    }

    const closed = border.points.length >= 3;
    const line = this.createLine(
      border.points,
      colorFor(border.color),
      0.92,
      closed,
    );
    if (line) this.savedGroup.add(line);
  }

  private createLine(
    points: LatLon[],
    color: THREE.Color,
    opacity: number,
    closed = false,
  ): THREE.Line | null {
    const samples = densify(points, BORDER_RADIUS, closed);
    if (samples.length < 2) return null;

    const geometry = new THREE.BufferGeometry().setFromPoints(samples);
    const material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    this.geometries.add(geometry);
    this.materials.add(material);

    const line = new THREE.Line(geometry, material);
    line.renderOrder = 2;
    line.frustumCulled = false;
    return line;
  }

  private createFill(
    points: LatLon[],
    color: THREE.Color,
    opacity: number,
  ): THREE.Mesh | null {
    const geometry = buildFillGeometry(points);
    if (!geometry) return null;

    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.geometries.add(geometry);
    this.materials.add(material);

    const mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = 1;
    mesh.frustumCulled = false;
    return mesh;
  }

  private clearSaved(): void {
    for (const entry of this.labels.values()) entry.label.remove();
    this.labels.clear();
    disposeChildren(this.savedGroup, this.geometries, this.materials);
  }

  private clearDraft(): void {
    disposeChildren(this.draftGroup, this.geometries, this.materials);
  }

  private isFacingWorldPosition(): boolean {
    this.normal.copy(this.worldPosition).normalize();
    this.toCamera.copy(this.camera.position).sub(this.worldPosition);
    return this.normal.dot(this.toCamera) > 0;
  }
}

function densify(
  points: LatLon[],
  radius: number,
  closed = false,
): THREE.Vector3[] {
  if (points.length < 2) return [];

  const ordered =
    closed && points.length >= 3 ? [...points, points[0]] : points;
  const samples: THREE.Vector3[] = [];

  for (let index = 0; index < ordered.length - 1; index += 1) {
    const from = latLonToVector3(ordered[index].lat, ordered[index].lon, 1);
    const to = latLonToVector3(
      ordered[index + 1].lat,
      ordered[index + 1].lon,
      1,
    );
    const angle = Math.acos(
      THREE.MathUtils.clamp(from.dot(to), -1, 1),
    );
    const steps = Math.max(1, Math.ceil(angle / DEG_STEP));

    for (let step = 0; step < steps; step += 1) {
      samples.push(
        interpolate(from, to, angle, step / steps).multiplyScalar(radius),
      );
    }
  }

  const last = ordered[ordered.length - 1];
  samples.push(latLonToVector3(last.lat, last.lon, radius));
  return samples;
}

function interpolate(
  from: THREE.Vector3,
  to: THREE.Vector3,
  angle: number,
  t: number,
): THREE.Vector3 {
  const sin = Math.sin(angle);
  if (Math.abs(sin) < 1e-6) return from.clone().lerp(to, t).normalize();

  return from
    .clone()
    .multiplyScalar(Math.sin((1 - t) * angle) / sin)
    .add(to.clone().multiplyScalar(Math.sin(t * angle) / sin))
    .normalize();
}

function buildFillGeometry(points: LatLon[]): THREE.BufferGeometry | null {
  if (points.length < 3) return null;

  const anchor = points[0].lon;
  const contour = points.map(
    (point) =>
      new THREE.Vector2(unwrapLongitude(point.lon, anchor), point.lat),
  );
  const faces = THREE.ShapeUtils.triangulateShape(contour, []);
  if (faces.length === 0) return null;

  const vertices = points.map((point) =>
    latLonToVector3(point.lat, point.lon, FILL_RADIUS),
  );
  const positions: number[] = [];

  for (const face of faces) {
    if (face.length !== 3) continue;
    const a = vertices[face[0]];
    const b = vertices[face[1]];
    const c = vertices[face[2]];
    if (!a || !b || !c) continue;
    subdivideTriangle(a, b, c, positions, 0);
  }

  if (positions.length === 0) return null;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  return geometry;
}

function subdivideTriangle(
  a: THREE.Vector3,
  b: THREE.Vector3,
  c: THREE.Vector3,
  positions: number[],
  depth: number,
): void {
  const maxEdge = Math.max(a.angleTo(b), b.angleTo(c), c.angleTo(a));
  if (depth >= MAX_FILL_DEPTH || maxEdge <= MAX_FILL_EDGE) {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    return;
  }

  const ab = midpoint(a, b);
  const bc = midpoint(b, c);
  const ca = midpoint(c, a);
  const next = depth + 1;
  subdivideTriangle(a, ab, ca, positions, next);
  subdivideTriangle(ab, b, bc, positions, next);
  subdivideTriangle(ca, bc, c, positions, next);
  subdivideTriangle(ab, bc, ca, positions, next);
}

function midpoint(a: THREE.Vector3, b: THREE.Vector3): THREE.Vector3 {
  const value = a.clone().add(b);
  if (value.lengthSq() < 1e-9) return a.clone();
  return value.normalize().multiplyScalar(FILL_RADIUS);
}

function centroidFor(points: LatLon[]): THREE.Vector3 {
  const sum = new THREE.Vector3();
  for (const point of points) {
    sum.add(latLonToVector3(point.lat, point.lon, 1));
  }
  if (sum.lengthSq() < 1e-9) {
    return latLonToVector3(
      points[0].lat,
      points[0].lon,
      BORDER_RADIUS + 0.004,
    );
  }
  return sum.normalize().multiplyScalar(BORDER_RADIUS + 0.004);
}

function unwrapLongitude(lon: number, anchor: number): number {
  let value = lon;
  while (value - anchor > 180) value -= 360;
  while (value - anchor < -180) value += 360;
  return value;
}

function colorFor(value: string): THREE.Color {
  try {
    const color = new THREE.Color(value);
    if (Number.isFinite(color.r) && Number.isFinite(color.g)) return color;
  } catch (error) {
    console.warn("Fantasy Globe: invalid border color", value, error);
  }
  return new THREE.Color(DRAFT_COLOR);
}

function disposeChildren(
  group: THREE.Group,
  geometries: Set<THREE.BufferGeometry>,
  materials: Set<THREE.Material>,
): void {
  for (const child of [...group.children]) {
    if (
      child instanceof THREE.Line ||
      child instanceof THREE.Mesh ||
      child instanceof THREE.Points
    ) {
      const disposable: THREE.Line | THREE.Mesh | THREE.Points = child;
      const geometry: THREE.BufferGeometry = disposable.geometry;
      geometry.dispose();
      geometries.delete(geometry);
      const assigned = disposable.material;
      const list: THREE.Material[] = Array.isArray(assigned) ? assigned : [assigned];
      for (const material of list) {
        material.dispose();
        materials.delete(material);
      }
    }
    child.removeFromParent();
  }
}
