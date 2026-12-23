import { App, normalizePath } from "obsidian";
import * as THREE from "three";

export type TextureKind = "color" | "data";

export class TextureLoader {
  private readonly cache = new Map<string, Promise<THREE.Texture>>();

  constructor(
    private readonly app: App,
    private readonly renderer: THREE.WebGLRenderer,
  ) {}

  load(path: string, kind: TextureKind = "color"): Promise<THREE.Texture> {
    const normalized = normalizePath(path);
    const key = `${kind}:${normalized}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    const promise = this.loadUncached(normalized, kind).catch((error) => {
      this.cache.delete(key);
      throw error;
    });
    this.cache.set(key, promise);
    return promise;
  }

  private async loadUncached(
    path: string,
    kind: TextureKind,
  ): Promise<THREE.Texture> {
    if (!(await this.app.vault.adapter.exists(path))) {
      throw new Error(`Missing map asset: ${path}`);
    }

    const data = await this.app.vault.adapter.readBinary(path);
    const blob = new Blob([data], { type: mimeFor(path) });
    const url = URL.createObjectURL(blob);

    try {
      const texture = await new THREE.TextureLoader().loadAsync(url);
      texture.colorSpace =
        kind === "color" ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.magFilter = THREE.LinearFilter;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.generateMipmaps = true;
      texture.anisotropy = Math.min(
        8,
        this.renderer.capabilities.getMaxAnisotropy(),
      );
      texture.needsUpdate = true;
      return texture;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  dispose(): void {
    for (const pending of this.cache.values()) {
      void pending.then((texture) => texture.dispose()).catch(() => undefined);
    }
    this.cache.clear();
  }
}

function mimeFor(path: string): string {
  const lower = path.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".avif")) return "image/avif";
  return "image/png";
}
