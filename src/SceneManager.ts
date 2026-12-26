import { App } from "obsidian";
import * as THREE from "three";
import { resolveAssetPath } from "./AssetConfig";
import { vector3ToLatLon, type LatLon } from "./geo";
import { TextureLoader } from "./TextureLoader";
import type {
  FantasyGlobeSettings,
  LayerDefinition,
  LoadedLayer,
  WorldConfig,
} from "./types";

export interface SceneCallbacks {
  onStatus: (message: string | null) => void;
  onError: (message: string) => void;
  onPointerMove: (event: PointerEvent) => void;
  onPointerLeave: () => void;
  onCanvasClick: (event: PointerEvent) => void;
  onFrame?: () => void;
}

interface OverlayEntry {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  texture: THREE.Texture | null;
}

const CAMERA_MIN_RADIUS = 1.42;
const CAMERA_MAX_RADIUS = 7;
const CAMERA_START_RADIUS = 3.15;
const CAMERA_START_PHI = Math.PI / 2 - 0.14;

export class SceneManager {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(42, 1, 0.01, 140);
  readonly renderer: THREE.WebGLRenderer;
  readonly globeGroup = new THREE.Group();

  private readonly container: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly abort = new AbortController();
  private readonly resizeObserver: ResizeObserver;
  private readonly textureLoader: TextureLoader;
  private readonly sphere: THREE.Mesh;
  private readonly material: THREE.MeshStandardMaterial;
  private readonly overlayGeometry: THREE.SphereGeometry;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly fillLight: THREE.DirectionalLight;
  private readonly ambientLight: THREE.AmbientLight;
  private readonly overlays = new Map<string, OverlayEntry>();
  private readonly layers = new Map<string, LoadedLayer>();
  private readonly callbacks: SceneCallbacks;

  private config: WorldConfig | null = null;
  private folder = "";
  private settings: FantasyGlobeSettings;
  private baseId = "";
  private heightTexture: THREE.Texture | null = null;
  private animationFrame = 0;
  private running = false;
  private lastFrame = 0;
  private disposed = false;

  private theta = 0;
  private phi = CAMERA_START_PHI;
  private radius = CAMERA_START_RADIUS;
  private targetTheta = 0;
  private targetPhi = CAMERA_START_PHI;
  private targetRadius = CAMERA_START_RADIUS;

  private pointerDown = false;
  private pointerId = -1;
  private downX = 0;
  private downY = 0;
  private lastX = 0;
  private lastY = 0;
  private pointerMoved = false;
  private readonly pointers = new Map<number, { x: number; y: number }>();
  private pinchDistance = 0;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private readonly hitPoint = new THREE.Vector3();

  constructor(
    app: App,
    container: HTMLElement,
    settings: FantasyGlobeSettings,
    callbacks: SceneCallbacks,
  ) {
    this.container = container;
    this.settings = settings;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setClearColor(new THREE.Color(settings.background), 1);
    this.canvas = this.renderer.domElement;
    this.canvas.className = "fg-canvas";
    this.canvas.setCssStyles({ touchAction: "none" });
    container.appendChild(this.canvas);

    this.scene.background = new THREE.Color(settings.background);
    this.scene.add(this.globeGroup);
    this.globeGroup.rotation.y = -Math.PI / 2;

    this.overlayGeometry = new THREE.SphereGeometry(1.0022, 192, 128);
    this.material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.91,
      metalness: 0.015,
      bumpScale: settings.bumpScale,
    });
    this.sphere = new THREE.Mesh(
      new THREE.SphereGeometry(1, 192, 128),
      this.material,
    );
    this.globeGroup.add(this.sphere);

    this.ambientLight = new THREE.AmbientLight(
      0xffffff,
      settings.ambientIntensity,
    );
    this.keyLight = new THREE.DirectionalLight(
      0xfff2dc,
      settings.lightIntensity,
    );
    this.keyLight.position.set(4.5, 2.2, 5.5);
    this.fillLight = new THREE.DirectionalLight(0x5c8cff, 0.38);
    this.fillLight.position.set(-4.5, -1.2, -3.5);
    this.scene.add(this.ambientLight, this.keyLight, this.fillLight);

    this.addAtmosphere();
    this.addStars();

    this.textureLoader = new TextureLoader(app, this.renderer);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
    this.addPointerEvents();
    this.updateCamera();
  }

  async initialize(
    config: WorldConfig,
    folder: string,
    settings: FantasyGlobeSettings,
  ): Promise<void> {
    this.config = config;
    this.folder = folder;
    this.settings = settings;
    this.applySettings(settings);

    this.layers.clear();
    for (const definition of config.layers) {
      this.layers.set(definition.id, {
        definition,
        visible: definition.defaultVisible ?? definition.kind === "base",
        opacity: definition.opacity ?? settings.overlayOpacity,
      });
    }

    const base =
      config.layers.find(
        (layer) => layer.kind === "base" && layer.defaultVisible,
      ) ?? config.layers.find((layer) => layer.kind === "base");

    if (!base) {
      throw new Error("world.json must contain a layer with kind \"base\".");
    }

    await this.setBaseLayer(base.id);

    if (config.heightmap?.file) {
      try {
        this.heightTexture = await this.textureLoader.load(
          resolveAssetPath(folder, config.heightmap.file),
          "data",
        );
        this.material.bumpMap = this.heightTexture;
        this.material.bumpScale = settings.bumpScale;
        this.material.needsUpdate = true;
      } catch (error) {
        console.warn("Fantasy Globe: heightmap unavailable", error);
      }
    }
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastFrame = performance.now();
    this.animationFrame = requestAnimationFrame(this.animate);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.animationFrame);
  }

  getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  getLayerState(id: string): LoadedLayer | undefined {
    return this.layers.get(id);
  }

  getBaseId(): string {
    return this.baseId;
  }

  screenToLatLon(event: { clientX: number; clientY: number }): LatLon | null {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    this.pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    this.globeGroup.updateMatrixWorld();
    const hit = this.raycaster.intersectObject(this.sphere, false)[0];
    if (!hit) return null;

    this.hitPoint.copy(hit.point);
    this.globeGroup.worldToLocal(this.hitPoint);
    return vector3ToLatLon(this.hitPoint);
  }

  async setBaseLayer(id: string): Promise<void> {
    const config = this.config;
    if (!config) throw new Error("Globe is not initialized.");
    const definition = config.layers.find(
      (layer) => layer.id === id && layer.kind === "base",
    );
    if (!definition) return;

    this.callbacks.onStatus(`Loading ${definition.label}…`);
    try {
      const texture = await this.textureLoader.load(
        resolveAssetPath(this.folder, definition.file),
        "color",
      );
      this.material.map = texture;
      this.material.needsUpdate = true;
      this.baseId = id;

      const state = this.layers.get(id);
      if (state) state.visible = true;
      this.callbacks.onStatus(null);
    } catch (error) {
      this.callbacks.onStatus(null);
      throw error;
    }
  }

  async setLayerVisible(id: string, visible: boolean): Promise<void> {
    const config = this.config;
    if (!config) return;
    const definition = config.layers.find((layer) => layer.id === id);
    if (!definition) return;

    if (definition.kind === "base") {
      if (visible) await this.setBaseLayer(id);
      return;
    }

    const state = this.layers.get(id);
    if (state) state.visible = visible;

    if (!visible) {
      const entry = this.overlays.get(id);
      if (entry) entry.mesh.visible = false;
      return;
    }

    let entry = this.overlays.get(id);
    if (!entry) {
      const material = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: state?.opacity ?? this.settings.overlayOpacity,
        depthWrite: false,
        side: THREE.FrontSide,
        blending: THREE.NormalBlending,
      });
      const mesh = new THREE.Mesh(this.overlayGeometry, material);
      mesh.renderOrder = 1;
      mesh.visible = false;
      this.globeGroup.add(mesh);
      entry = { mesh, material, texture: null };
      this.overlays.set(id, entry);
    }

    if (!entry.texture) {
      this.callbacks.onStatus(`Loading ${definition.label}…`);
      try {
        entry.texture = await this.textureLoader.load(
          resolveAssetPath(this.folder, definition.file),
          "color",
        );
        entry.material.map = entry.texture;
        entry.material.needsUpdate = true;
      } catch (error) {
        this.callbacks.onStatus(null);
        throw error;
      }
    }

    entry.mesh.visible = true;
    this.callbacks.onStatus(null);
  }

  setLayerOpacity(id: string, opacity: number): void {
    const state = this.layers.get(id);
    if (state) state.opacity = opacity;
    const entry = this.overlays.get(id);
    if (entry) {
      entry.material.opacity = opacity;
      entry.material.needsUpdate = true;
    }
  }

  applySettings(settings: FantasyGlobeSettings): void {
    this.settings = settings;
    this.scene.background = new THREE.Color(settings.background);
    this.renderer.setClearColor(new THREE.Color(settings.background), 1);
    this.material.bumpScale = settings.bumpScale;
    this.material.needsUpdate = true;
    this.ambientLight.intensity = settings.ambientIntensity;
    this.keyLight.intensity = settings.lightIntensity;

    for (const [id, state] of this.layers) {
      const entry = this.overlays.get(id);
      if (entry && state.opacity !== entry.material.opacity) {
        entry.material.opacity = state.opacity;
        entry.material.needsUpdate = true;
      }
    }
  }

  resetView(): void {
    this.targetTheta = 0;
    this.targetPhi = CAMERA_START_PHI;
    this.targetRadius = CAMERA_START_RADIUS;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stop();
    this.abort.abort();
    this.resizeObserver.disconnect();
    this.textureLoader.dispose();

    this.scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const material = mesh.material;
      if (Array.isArray(material)) {
        for (const item of material) item.dispose();
      } else if (material) {
        material.dispose();
      }
    });

    if (this.heightTexture) this.heightTexture.dispose();
    this.overlayGeometry.dispose();
    this.canvas.remove();
    this.renderer.dispose();
  }


  private addAtmosphere(): void {
    const material = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.68 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
          gl_FragColor = vec4(0.22, 0.52, 1.0, 1.0) * intensity;
        }
      `,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.075, 64, 48),
      material,
    );
    atmosphere.renderOrder = -1;
    this.scene.add(atmosphere);
  }

  private addStars(): void {
    const count = 1800;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const radius = 34 + Math.random() * 34;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi);
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: 0xcfe0ff,
      size: 0.045,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const stars = new THREE.Points(geometry, material);
    stars.renderOrder = -2;
    this.scene.add(stars);
  }

  private addPointerEvents(): void {
    const signal = this.abort.signal;

    this.canvas.addEventListener(
      "pointerdown",
      (event) => {
        if (event.button !== 0 && event.button !== 2) return;

        this.pointers.set(event.pointerId, {
          x: event.clientX,
          y: event.clientY,
        });
        this.canvas.setPointerCapture(event.pointerId);

        if (this.pointers.size === 1) {
          this.pointerDown = true;
          this.pointerId = event.pointerId;
          this.downX = event.clientX;
          this.downY = event.clientY;
          this.lastX = event.clientX;
          this.lastY = event.clientY;
          this.pointerMoved = false;
        } else if (this.pointers.size === 2) {
          this.pinchDistance = pointerDistance(this.pointers);
          this.pointerMoved = true;
        }
      },
      { signal },
    );

    this.canvas.addEventListener(
      "pointermove",
      (event) => {
        const tracked = this.pointers.get(event.pointerId);
        if (tracked) {
          tracked.x = event.clientX;
          tracked.y = event.clientY;
        }

        if (this.pointers.size === 2) {
          const distance = pointerDistance(this.pointers);
          if (this.pinchDistance > 0 && distance > 0) {
            this.targetRadius = clamp(
              this.targetRadius * (this.pinchDistance / distance),
              CAMERA_MIN_RADIUS,
              CAMERA_MAX_RADIUS,
            );
          }
          this.pinchDistance = distance;
          this.pointerMoved = true;
          return;
        }

        if (this.pointers.size === 1) {
          this.pointerDown = true;
          this.pointerId = event.pointerId;
          const dx = event.clientX - this.lastX;
          const dy = event.clientY - this.lastY;
          this.lastX = event.clientX;
          this.lastY = event.clientY;
          if (
            (event.clientX - this.downX) ** 2 +
              (event.clientY - this.downY) ** 2 >
            25
          ) {
            this.pointerMoved = true;
          }

          this.targetTheta -= dx * 0.0055;
          this.targetPhi = clamp(
            this.targetPhi - dy * 0.0055,
            0.14,
            Math.PI - 0.14,
          );
          return;
        }

        if (!this.pointerDown) this.callbacks.onPointerMove(event);
      },
      { signal },
    );

    this.canvas.addEventListener(
      "pointerup",
      (event) => {
        this.pointers.delete(event.pointerId);
        if (this.canvas.hasPointerCapture(event.pointerId)) {
          this.canvas.releasePointerCapture(event.pointerId);
        }

        if (this.pointers.size > 0) {
          const [id, position] = this.pointers.entries().next().value as [
            number,
            { x: number; y: number },
          ];
          this.pointerId = id;
          this.pointerDown = true;
          this.lastX = position.x;
          this.lastY = position.y;
          this.pointerMoved = true;
          return;
        }

        const shouldOpen = !this.pointerMoved;
        this.pointerDown = false;
        this.pinchDistance = 0;
        this.pointerId = -1;
        if (shouldOpen) this.callbacks.onCanvasClick(event);
      },
      { signal },
    );

    this.canvas.addEventListener(
      "pointercancel",
      (event) => {
        this.pointers.delete(event.pointerId);
        if (this.canvas.hasPointerCapture(event.pointerId)) {
          this.canvas.releasePointerCapture(event.pointerId);
        }
        this.pinchDistance = 0;
        this.pointerMoved = true;
        this.pointerDown = this.pointers.size > 0;
        if (!this.pointerDown) this.pointerId = -1;
      },
      { signal },
    );

    this.canvas.addEventListener(
      "pointerleave",
      () => {
        if (this.pointers.size === 0) this.callbacks.onPointerLeave();
      },
      { signal },
    );

    this.canvas.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        const factor = Math.exp(event.deltaY * 0.0008);
        this.targetRadius = clamp(
          this.targetRadius * factor,
          CAMERA_MIN_RADIUS,
          CAMERA_MAX_RADIUS,
        );
      },
      { passive: false, signal },
    );

    this.canvas.addEventListener(
      "dblclick",
      (event) => {
        event.preventDefault();
        this.resetView();
      },
      { signal },
    );
  }

  private resize(): void {
    const width = Math.max(1, this.container.clientWidth || 800);
    const height = Math.max(1, this.container.clientHeight || 600);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  private updateCamera(): void {
    this.camera.position.set(
      this.radius * Math.sin(this.phi) * Math.sin(this.theta),
      this.radius * Math.cos(this.phi),
      this.radius * Math.sin(this.phi) * Math.cos(this.theta),
    );
    this.camera.lookAt(0, 0, 0);
  }

  private animate = (): void => {
    if (!this.running) return;
    this.animationFrame = requestAnimationFrame(this.animate);
    const now = performance.now();
    const delta = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;

    if (this.settings.autoRotate && this.pointers.size === 0) {
      this.targetTheta += this.settings.autoRotateSpeed * delta * 0.25;
    }

    this.theta += (this.targetTheta - this.theta) * 0.16;
    this.phi += (this.targetPhi - this.phi) * 0.16;
    this.radius += (this.targetRadius - this.radius) * 0.16;
    this.updateCamera();

    if (!document.hidden) this.renderer.render(this.scene, this.camera);
    this.callbacks.onFrame?.();
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function pointerDistance(
  pointers: Map<number, { x: number; y: number }>,
): number {
  const [first, second] = [...pointers.values()];
  if (!first || !second) return 0;
  return Math.hypot(second.x - first.x, second.y - first.y);
}
