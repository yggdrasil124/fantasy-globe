import * as THREE from "three";
import { latLonToVector3 } from "./geo";
import type { PinRecord } from "./types";

export interface PinLayerCallbacks {
  onHover: (pin: PinRecord, x: number, y: number) => void;
  onLeave: () => void;
  onOpen: (pin: PinRecord) => void;
}

interface PinMarker {
  pin: PinRecord;
  sprite: THREE.Sprite;
  label: HTMLDivElement;
  visible: boolean;
}

export class PinLayer {
  private readonly markers = new Map<string, PinMarker>();
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly worldPosition = new THREE.Vector3();
  private readonly projected = new THREE.Vector3();
  private readonly normal = new THREE.Vector3();
  private readonly toCamera = new THREE.Vector3();
  private readonly materials = new Set<THREE.SpriteMaterial>();
  private readonly textures = new Set<THREE.CanvasTexture>();
  private labelsVisible = true;
  private activePinId: string | null = null;

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    private readonly globeGroup: THREE.Group,
    private readonly canvas: HTMLCanvasElement,
    private readonly labelsEl: HTMLElement,
    private readonly callbacks: PinLayerCallbacks,
  ) {}

  setPins(pins: PinRecord[]): void {
    this.clear();
    for (const pin of pins) this.addPin(pin);
  }

  setLabelsVisible(visible: boolean): void {
    this.labelsVisible = visible;
    if (visible) {
      this.refreshLabels();
      return;
    }
    for (const marker of this.markers.values()) {
      marker.label.style.display = "none";
    }
  }

  setVisible(predicate: (pin: PinRecord) => boolean): void {
    for (const marker of this.markers.values()) {
      marker.visible = predicate(marker.pin);
      marker.sprite.visible = marker.visible;
    }
  }

  refreshLabels(): void {
    if (!this.labelsVisible) return;
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    for (const marker of this.markers.values()) {
      if (!marker.visible) {
        marker.label.style.display = "none";
        continue;
      }

      marker.sprite.getWorldPosition(this.worldPosition);
      const facing = this.isFacingWorldPosition();
      this.projected.copy(this.worldPosition).project(this.camera);
      const behind = this.projected.z > 1;
      if (
        behind ||
        !facing ||
        Math.abs(this.projected.x) > 1.2 ||
        Math.abs(this.projected.y) > 1.2
      ) {
        marker.label.style.display = "none";
        continue;
      }

      marker.label.style.display = "";
      marker.label.style.transform = `translate(-50%, -145%) translate(${(
        (this.projected.x * 0.5 + 0.5) *
        width
      ).toFixed(1)}px, ${((-this.projected.y * 0.5 + 0.5) * height).toFixed(
        1,
      )}px)`;
    }
  }

  pick(event: PointerEvent | MouseEvent): PinRecord | null {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const visibleMarkers = [...this.markers.values()]
      .filter((marker) => {
        if (!marker.visible) return false;
        marker.sprite.getWorldPosition(this.worldPosition);
        return this.isFacingWorldPosition();
      })
      .map((marker) => marker.sprite);
    const hits = this.raycaster.intersectObjects(visibleMarkers, false);
    const hit = hits[0]?.object.userData.pin as PinRecord | undefined;
    return hit ?? null;
  }

  handlePointerMove(event: PointerEvent): void {
    const pin = this.pick(event);
    if (!pin) {
      if (this.activePinId !== null) {
        this.activePinId = null;
        this.callbacks.onLeave();
      }
      return;
    }

    if (this.activePinId !== pin.id) {
      this.activePinId = pin.id;
    }
    this.callbacks.onHover(pin, event.clientX, event.clientY);
  }

  handlePointerLeave(): void {
    if (this.activePinId !== null) {
      this.activePinId = null;
      this.callbacks.onLeave();
    }
  }

  handleClick(event: PointerEvent): void {
    const pin = this.pick(event);
    if (pin) this.callbacks.onOpen(pin);
  }

  dispose(): void {
    this.clear();
  }

  private addPin(pin: PinRecord): void {
    if (pin.lat === null || pin.lon === null) return;
    const texture = this.textureFor(pin.type, pin.color);
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      alphaTest: 0.04,
    });
    this.materials.add(material);

    const sprite = new THREE.Sprite(material);
    sprite.position.copy(latLonToVector3(pin.lat, pin.lon, 1.013));
    sprite.scale.setScalar(0.048);
    sprite.renderOrder = 3;
    sprite.userData.pin = pin;
    this.globeGroup.add(sprite);

    const label = document.createElement("div");
    label.className = "fg-pin-label";
    label.textContent = pin.title;
    label.style.display = "none";
    this.labelsEl.appendChild(label);

    this.markers.set(pin.id, {
      pin,
      sprite,
      label,
      visible: true,
    });
  }

  private clear(): void {
    for (const marker of this.markers.values()) {
      marker.sprite.removeFromParent();
      marker.label.remove();
    }
    for (const material of this.materials) material.dispose();
    for (const texture of this.textures) texture.dispose();
    this.materials.clear();
    this.textures.clear();
    this.markers.clear();
    this.activePinId = null;
  }

  private isFacingWorldPosition(): boolean {
    this.normal.copy(this.worldPosition).normalize();
    this.toCamera.copy(this.camera.position).sub(this.worldPosition);
    return this.normal.dot(this.toCamera) > 0;
  }

  private textureFor(type: string, color: string): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not create pin canvas context.");

    ctx.clearRect(0, 0, 128, 128);
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(64, 58, 33, 0, Math.PI * 2);
    ctx.fillStyle = color || "#f4c95d";
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.lineWidth = 8;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(48, 88);
    ctx.lineTo(64, 118);
    ctx.lineTo(80, 88);
    ctx.closePath();
    ctx.fillStyle = color || "#f4c95d";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.fillStyle = "rgba(10, 12, 20, 0.88)";
    ctx.strokeStyle = "rgba(10, 12, 20, 0.88)";
    ctx.lineWidth = 4;
    drawGlyph(ctx, type);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    this.textures.add(texture);
    return texture;
  }
}

function drawGlyph(ctx: CanvasRenderingContext2D, type: string): void {
  const normalized = type.toLowerCase();

  if (normalized === "resource") {
    ctx.fillRect(53, 47, 22, 22);
    return;
  }

  if (normalized === "landmark") {
    ctx.beginPath();
    ctx.moveTo(64, 42);
    ctx.lineTo(81, 65);
    ctx.lineTo(64, 84);
    ctx.lineTo(47, 65);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (normalized === "region") {
    ctx.beginPath();
    ctx.arc(64, 59, 13, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }

  if (normalized === "capital") {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 === 0 ? 15 : 7;
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const x = 64 + Math.cos(angle) * radius;
      const y = 58 + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (normalized === "port") {
    ctx.beginPath();
    ctx.arc(64, 52, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(64, 60);
    ctx.lineTo(64, 74);
    ctx.moveTo(54, 68);
    ctx.quadraticCurveTo(64, 80, 74, 68);
    ctx.stroke();
    return;
  }

  ctx.beginPath();
  ctx.arc(64, 59, 11, 0, Math.PI * 2);
  ctx.fill();
}
