import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

export interface AtmospherePreset {
  id: string;
  label: string;
  icon: string;
  elevationDeg: number;
  azimuthDeg: number;
  turbidity: number;
  rayleigh: number;
  mieCoefficient: number;
  mieDirectionalG: number;
  exposure: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  fogColor: number;
  fogDensity: number;
  cloudOpacity: number;
  cloudColor: number;
  isMonsoon: boolean;
}

export const DHAKA_ATMOSPHERES: AtmospherePreset[] = [
  {
    id: 'morning',
    label: 'Morning Shift',
    icon: '🌅',
    elevationDeg: 34,
    azimuthDeg: 112,
    turbidity: 1.8,
    rayleigh: 2.15,
    mieCoefficient: 0.0022,
    mieDirectionalG: 0.84,
    exposure: 0.68,
    sunColor: 0xfff2dc,
    sunIntensity: 3.85,
    hemiSky: 0x6ea5e0,
    hemiGround: 0x5c4f42,
    hemiIntensity: 0.44,
    fogColor: 0x9ec0e2,
    fogDensity: 0.00095,
    cloudOpacity: 0.24,
    cloudColor: 0xfffdf8,
    isMonsoon: false,
  },
  {
    id: 'tiffin',
    label: 'Tiffin Break',
    icon: '☀️',
    elevationDeg: 56,
    azimuthDeg: 148,
    turbidity: 1.5,
    rayleigh: 1.85,
    mieCoefficient: 0.002,
    mieDirectionalG: 0.8,
    exposure: 0.66,
    sunColor: 0xfffcf4,
    sunIntensity: 4.1,
    hemiSky: 0x7cb4eb,
    hemiGround: 0x695e52,
    hemiIntensity: 0.48,
    fogColor: 0xa4c6e6,
    fogDensity: 0.00085,
    cloudOpacity: 0.2,
    cloudColor: 0xffffff,
    isMonsoon: false,
  },
  {
    id: 'dismissal',
    label: 'Day Dismissal',
    icon: '🌇',
    elevationDeg: 13,
    azimuthDeg: -104,
    turbidity: 6.2,
    rayleigh: 2.7,
    mieCoefficient: 0.006,
    mieDirectionalG: 0.88,
    exposure: 0.72,
    sunColor: 0xffa654,
    sunIntensity: 3.6,
    hemiSky: 0xd99b6c,
    hemiGround: 0x453429,
    hemiIntensity: 0.42,
    fogColor: 0xd6a176,
    fogDensity: 0.0018,
    cloudOpacity: 0.38,
    cloudColor: 0xffcca0,
    isMonsoon: false,
  },
  {
    id: 'monsoon',
    label: 'Dhaka Monsoon',
    icon: '🌧️',
    elevationDeg: 38,
    azimuthDeg: 135,
    turbidity: 12.0,
    rayleigh: 0.55,
    mieCoefficient: 0.018,
    mieDirectionalG: 0.65,
    exposure: 0.62,
    sunColor: 0xb6cadc,
    sunIntensity: 1.25,
    hemiSky: 0x6f8398,
    hemiGround: 0x353c42,
    hemiIntensity: 0.65,
    fogColor: 0x738496,
    fogDensity: 0.0038,
    cloudOpacity: 0.85,
    cloudColor: 0x667482,
    isMonsoon: true,
  },
];

/**
 * Subtle cinematic vignette + warm Dhaka filmic contrast grading pass.
 */
const FilmicGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    vignetteStrength: { value: 0.22 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float vignetteStrength;
    varying vec2 vUv;
    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec2 dist = vUv - 0.5;
      float vig = 1.0 - dot(dist, dist) * vignetteStrength * 1.6;
      vec3 col = texel.rgb * clamp(vig, 0.74, 1.0);
      gl_FragColor = vec4(col, texel.a);
    }
  `,
};

function createSoftCloudLayer(): { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial } {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  // Soft billowing cumulus Dhaka clouds
  for (let i = 0; i < 48; i++) {
    const cx = Math.random() * 512;
    const cy = Math.random() * 512;
    const r = 30 + Math.random() * 75;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    g.addColorStop(0, 'rgba(255,255,255,0.42)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
    color: 0xfffaf0,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(760, 760), mat);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.y = 135;
  return { mesh, mat };
}

export class DhakaLightingPipeline {
  public readonly sky: Sky;
  public readonly sunLight: THREE.DirectionalLight;
  public readonly hemiLight: THREE.HemisphereLight;
  public readonly fog: THREE.FogExp2;
  public readonly composer: EffectComposer;
  public readonly cloudMesh: THREE.Mesh;
  private readonly cloudMat: THREE.MeshBasicMaterial;
  private readonly pmrem: THREE.PMREMGenerator;
  private readonly envScene: THREE.Scene;
  private readonly envSky: Sky;
  private currentEnvRT: THREE.WebGLRenderTarget | null = null;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly bloomPass: UnrealBloomPass;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera
  ) {
    this.renderer = renderer;
    this.scene = scene;

    // 1. Physically-based Rayleigh/Mie Atmospheric Sky
    this.sky = new Sky();
    this.sky.scale.setScalar(650);
    scene.add(this.sky);

    // Separate lightweight sky scene for crisp HDR PMREM reflections (IBL!)
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.pmrem.compileEquirectangularShader();
    this.envScene = new THREE.Scene();
    this.envSky = new Sky();
    this.envSky.scale.setScalar(100);
    this.envScene.add(this.envSky);
    // Warm Dhaka ground bounce hemisphere inside IBL scene so undersides aren't black!
    const bounceGround = new THREE.Mesh(
      new THREE.SphereGeometry(50, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x8a7d6c, side: THREE.BackSide })
    );
    this.envScene.add(bounceGround);

    // 2. Soft drifting cloud layer
    const clouds = createSoftCloudLayer();
    this.cloudMesh = clouds.mesh;
    this.cloudMat = clouds.mat;
    scene.add(this.cloudMesh);

    // 3. Atmospheric Fog
    this.fog = new THREE.FogExp2(0xcfe1f2, 0.0019);
    scene.fog = this.fog;

    // 4. Hemisphere Fill + High-Res 4096x4096 Sun Shadow Caster
    this.hemiLight = new THREE.HemisphereLight(0x9ec8f2, 0x6f6254, 0.72);
    scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 3.1);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(4096, 4096);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    const d = 76;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0003;
    this.sunLight.shadow.normalBias = 0.032;
    scene.add(this.sunLight);

    // 5. Post-Processing Pipeline (RenderPass -> Subtle Sun Bloom -> Vignette -> ACES Output)
    this.composer = new EffectComposer(renderer);
    this.composer.addPass(new RenderPass(scene, camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.22, // subtle cinematic bloom
      0.55,
      0.92
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new ShaderPass(FilmicGradeShader));
    this.composer.addPass(new OutputPass());
  }

  public applyPreset(preset: AtmospherePreset): void {
    const phi = THREE.MathUtils.degToRad(90 - preset.elevationDeg);
    const theta = THREE.MathUtils.degToRad(preset.azimuthDeg);
    const sunDir = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);

    for (const s of [this.sky, this.envSky]) {
      const u = s.material.uniforms;
      u['turbidity'].value = preset.turbidity;
      u['rayleigh'].value = preset.rayleigh;
      u['mieCoefficient'].value = preset.mieCoefficient;
      u['mieDirectionalG'].value = preset.mieDirectionalG;
      u['sunPosition'].value.copy(sunDir);
    }

    // Bake real HDR Sky Environment Map for glossy PBR glass, metal, marble & wet concrete reflections!
    if (this.currentEnvRT) this.currentEnvRT.dispose();
    this.currentEnvRT = this.pmrem.fromScene(this.envScene, 0.04);
    this.scene.environment = this.currentEnvRT.texture;
    this.scene.environmentIntensity = preset.isMonsoon ? 0.48 : 0.56;

    this.sunLight.position.copy(sunDir).multiplyScalar(115);
    this.sunLight.color.setHex(preset.sunColor);
    this.sunLight.intensity = preset.sunIntensity;

    this.hemiLight.color.setHex(preset.hemiSky);
    this.hemiLight.groundColor.setHex(preset.hemiGround);
    this.hemiLight.intensity = preset.hemiIntensity;

    this.fog.color.setHex(preset.fogColor);
    this.fog.density = preset.fogDensity;

    this.cloudMat.opacity = preset.cloudOpacity;
    this.cloudMat.color.setHex(preset.cloudColor);

    this.renderer.toneMappingExposure = preset.exposure;
    this.bloomPass.strength = preset.isMonsoon ? 0.14 : 0.22;
  }

  public resize(w: number, h: number): void {
    this.composer.setSize(w, h);
    this.bloomPass.setSize(w, h);
  }

  public update(elapsed: number): void {
    const tex = this.cloudMat.map;
    if (tex) {
      tex.offset.x = (elapsed * 0.0025) % 1;
      tex.offset.y = (elapsed * 0.0012) % 1;
    }
  }

  public render(): void {
    this.composer.render();
  }
}
