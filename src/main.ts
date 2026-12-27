import './style.css';
import * as THREE from 'three';
import { DhakaAudioEngine } from './engine/audio';
import { CollisionWorld } from './engine/collision';
import { PlayerController } from './engine/player';
import { CampusMiniMap } from './ui/minimap';
import { buildWillesCampusCore } from './world/campusCore';
import { buildKakrailNeighborhood } from './world/kakrailContext';
import { buildLivingSchoolSimulation } from './world/livingSchool';
import { createCampusMaterials } from './world/materials';

// =========================================================================
// DHAKA ATMOSPHERE & LIGHTING PRESETS (Morning Shift / Tiffin / Dismissal / Monsoon)
// =========================================================================
interface AtmospherePreset {
  id: string;
  label: string;
  icon: string;
  skyTop: number;
  skyHorizon: number;
  fogColor: number;
  fogDensity: number;
  sunPos: [number, number, number];
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  isMonsoon: boolean;
}

const ATMOSPHERES: AtmospherePreset[] = [
  {
    id: 'morning',
    label: 'Morning Shift',
    icon: '🌅',
    skyTop: 0x3b7ec9,
    skyHorizon: 0xd9e8f5,
    fogColor: 0xd6e5f2,
    fogDensity: 0.0024,
    sunPos: [78, 56, 48],
    sunColor: 0xfff0d4,
    sunIntensity: 2.35,
    hemiSky: 0x9ec9f2,
    hemiGround: 0x6b6052,
    hemiIntensity: 0.92,
    isMonsoon: false,
  },
  {
    id: 'tiffin',
    label: 'Tiffin Break',
    icon: '☀️',
    skyTop: 0x2972c4,
    skyHorizon: 0xcbe2f5,
    fogColor: 0xcbe0f2,
    fogDensity: 0.0019,
    sunPos: [28, 105, 36],
    sunColor: 0xfffaf0,
    sunIntensity: 2.65,
    hemiSky: 0xb0d8fa,
    hemiGround: 0x7c7366,
    hemiIntensity: 1.0,
    isMonsoon: false,
  },
  {
    id: 'dismissal',
    label: 'Day Dismissal',
    icon: '🌇',
    skyTop: 0x2c4b7d,
    skyHorizon: 0xf2b57c,
    fogColor: 0xe8b98a,
    fogDensity: 0.0032,
    sunPos: [-92, 28, 42],
    sunColor: 0xffb86b,
    sunIntensity: 2.25,
    hemiSky: 0xf0be8e,
    hemiGround: 0x594538,
    hemiIntensity: 0.78,
    isMonsoon: false,
  },
  {
    id: 'monsoon',
    label: 'Dhaka Monsoon',
    icon: '🌧️',
    skyTop: 0x3b4959,
    skyHorizon: 0x8b98a6,
    fogColor: 0x8492a0,
    fogDensity: 0.0056,
    sunPos: [30, 65, 30],
    sunColor: 0xcbd8e6,
    sunIntensity: 1.1,
    hemiSky: 0x8fa0b2,
    hemiGround: 0x454a50,
    hemiIntensity: 0.95,
    isMonsoon: true,
  },
];

// =========================================================================
// QUICK-TELEPORT NOSTALGIA LANDMARKS (1:1 Coordinates)
// =========================================================================
const TELEPORTS: Record<string, { pos: THREE.Vector3; yaw: number; pitch: number; label: string }> = {
  gate: {
    pos: new THREE.Vector3(-13.2, 0.04, 55.2),
    yaw: 0.0,
    pitch: 0.15,
    label: 'Kakrail Main Gate',
  },
  courtyard: {
    pos: new THREE.Vector3(-12.5, 0.02, 29.0),
    yaw: -0.14,
    pitch: 0.04,
    label: 'Central Courtyard & Field',
  },
  shaheed: {
    pos: new THREE.Vector3(-7.2, 0.02, -3.5),
    yaw: 0.0,
    pitch: 0.05,
    label: 'Campus Shaheed Minar',
  },
  classroom: {
    pos: new THREE.Vector3(-27.2, 0.0, 21.6),
    yaw: 0.2,
    pitch: 0.05,
    label: 'Room 101 — Physics Class',
  },
  canteen: {
    pos: new THREE.Vector3(3.0, 0.02, 15.5),
    yaw: -Math.PI / 2,
    pitch: 0.05,
    label: 'Willes School Canteen',
  },
  fountain: {
    pos: new THREE.Vector3(4.5, 0.08, -21.5),
    yaw: 0.0,
    pitch: 0.02,
    label: 'Inner Show Garden & Fountain',
  },
  overbridge: {
    pos: new THREE.Vector3(7.0, 5.4, 59.5),
    yaw: 0.56,
    pitch: 0.04,
    label: 'Kakrail Foot Overbridge',
  },
  rooftop: {
    pos: new THREE.Vector3(-22.6, 40.8, 25.0),
    yaw: -0.78,
    pitch: -0.26,
    label: '12th Floor Panoramic Rooftop',
  },
};

function createSkyDome(): { mesh: THREE.Mesh; uniforms: { topColor: { value: THREE.Color }; bottomColor: { value: THREE.Color } } } {
  const uniforms = {
    topColor: { value: new THREE.Color(0x3b7ec9) },
    bottomColor: { value: new THREE.Color(0xd9e8f5) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        float t = pow(max(h, 0.0), 0.58);
        gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(320, 24, 16), mat);
  return { mesh, uniforms };
}

function getZoneDescription(pos: THREE.Vector3): { title: string; sub: string; inClassroom: boolean } {
  const fl = pos.y >= 39 ? '12F Roof' : pos.y >= 19 ? '6F Roof' : pos.y >= 4.6 && pos.z > 42 ? 'Bridge Deck' : `Floor ${Math.max(1, Math.round(pos.y / 3.4) + 1)}`;

  if (pos.y >= 39.5 && pos.x < -20 && pos.z > 10) {
    return { title: '12th Floor Panoramic Rooftop', sub: 'Overlooking Kakrail, Razmoni & Segunbagicha • Roof', inClassroom: false };
  }
  if (pos.z > 43 && pos.y >= 4.2 && Math.abs(pos.x - 7.0) < 4) {
    return { title: 'Kakrail Foot Overbridge', sub: 'Bir Uttam Samsul Alam Sarak Crossing • Elevated', inClassroom: false };
  }
  if (pos.z > 43) {
    return { title: 'Kakrail Road & Main Gate Frontage', sub: '85 Bir Uttam Samsul Alam Sarak • Near Segunbagicha', inClassroom: false };
  }
  if (pos.x >= -34 && pos.x <= -24.5 && pos.z >= 11 && pos.z <= 41) {
    return { title: '12-Story New Academic Tower', sub: `Active Classrooms & Labs • ${fl}`, inClassroom: true };
  }
  if (pos.x >= -36 && pos.x <= -24.5 && pos.z >= -15 && pos.z <= 11) {
    return { title: 'Willes Administrative Building', sub: 'Heritage Maroon Office • Est. 1956', inClassroom: true };
  }
  if (pos.x >= 13 && pos.x <= 38 && pos.z >= -45 && pos.z <= -4) {
    return { title: 'Sky-Blue Academic Building', sub: `English Version & College Block • ${fl}`, inClassroom: pos.x > 16.5 };
  }
  if (pos.x >= 6 && pos.x <= 13 && pos.z >= 1 && pos.z <= 31) {
    return { title: 'Willes School Canteen', sub: 'Tiffin Break Hangout • Ground Floor', inClassroom: false };
  }
  if (pos.z <= -17 && pos.z >= -46 && pos.x >= -8 && pos.x <= 14) {
    return { title: 'Inner Show Garden & Fountain', sub: 'Willes Little Flower Fountain & Founder Plaque', inClassroom: false };
  }
  if (Math.hypot(pos.x + 7.2, pos.z + 11.6) < 8) {
    return { title: 'Campus Shaheed Minar', sub: 'Language Martyrs Monument • Central Courtyard', inClassroom: false };
  }
  return { title: 'Central Courtyard & Playground', sub: `Willes Little Flower Campus (1:1) • ${fl}`, inClassroom: false };
}

// =========================================================================
// BOOTSTRAP THE 1:1 WILLES LITTLE FLOWER 3D WORLD
// =========================================================================
function boot(): void {
  const root = document.getElementById('canvas-root')!;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  root.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0xd6e5f2, 0.0024);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.12, 460);

  // Sky Dome & Lighting Rig
  const sky = createSkyDome();
  scene.add(sky.mesh);

  const hemiLight = new THREE.HemisphereLight(0x9ec9f2, 0x6b6052, 0.92);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff0d4, 2.35);
  sunLight.position.set(78, 56, 48);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 230;
  const d = 82;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.00045;
  scene.add(sunLight);

  // Build Materials, Collision Engine, Audio, 1:1 Campus Core, 1:1 Kakrail Context & Living School!
  const mats = createCampusMaterials();
  const collision = new CollisionWorld();
  const audio = new DhakaAudioEngine();

  // DOM References
  const splash = document.getElementById('splash-screen')!;
  const hud = document.getElementById('hud')!;
  const enterBtn = document.getElementById('enter-btn')!;
  const zoneNameEl = document.getElementById('zone-name')!;
  const zoneSubEl = document.getElementById('zone-sub')!;
  const interactPromptEl = document.getElementById('interact-prompt')!;
  const interactTextEl = document.getElementById('interact-text')!;
  const crosshairEl = document.getElementById('crosshair')!;
  const lockHintEl = document.getElementById('lock-hint')!;
  const toastEl = document.getElementById('toast-msg')!;
  const infoModal = document.getElementById('info-modal')!;
  const infoTitle = document.getElementById('info-title')!;
  const infoBody = document.getElementById('info-body')!;
  const infoClose = document.getElementById('info-close')!;
  const btnWeather = document.getElementById('btn-weather')!;
  const weatherIcon = document.getElementById('weather-icon')!;
  const weatherLabel = document.getElementById('weather-label')!;
  const btnFly = document.getElementById('btn-fly')!;
  const flyLabel = document.getElementById('fly-label')!;
  const btnBell = document.getElementById('btn-bell')!;
  const btnAudio = document.getElementById('btn-audio')!;
  const audioIcon = document.getElementById('audio-icon')!;
  const touchControls = document.getElementById('touch-controls')!;
  const touchInteractBtn = document.getElementById('touch-interact')!;

  let toastTimer: number | null = null;
  const showToast = (msg: string) => {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.add('hidden'), 2600);
  };

  const showInfoModal = (title: string, html: string) => {
    if (document.pointerLockElement) document.exitPointerLock();
    infoTitle.textContent = title;
    infoBody.innerHTML = html;
    infoModal.classList.remove('hidden');
  };
  infoClose.addEventListener('click', () => infoModal.classList.add('hidden'));

  let player!: PlayerController;

  const campusArtifacts = buildWillesCampusCore(scene, mats, collision, {
    onSitSeat: (seat) => {
      player.sitAt(seat);
      showToast(`Seated in ${seat.label} — Press W or E to stand up`);
    },
    onShowInfo: showInfoModal,
    onRingBell: () => {
      audio.ringSchoolBell();
      showToast('🔔 School Period Bell ringing across Willes campus!');
    },
  });

  const traffic = buildKakrailNeighborhood(scene, mats, collision, showInfoModal);

  const living = buildLivingSchoolSimulation(
    scene,
    collision,
    campusArtifacts.fans,
    campusArtifacts.teacherSpots,
    campusArtifacts.studentSeatTransforms,
    campusArtifacts.flagMesh,
    campusArtifacts.fountainOrigin,
    traffic,
    mats.courtyardConcrete
  );

  // Player Controller
  player = new PlayerController(
    camera,
    renderer.domElement,
    collision,
    (prompt) => {
      if (prompt) {
        interactTextEl.textContent = prompt;
        interactPromptEl.classList.remove('hidden');
        crosshairEl.classList.add('hot');
        touchInteractBtn.classList.remove('hidden');
        touchInteractBtn.textContent = prompt.split(' ')[0];
      } else {
        interactPromptEl.classList.add('hidden');
        crosshairEl.classList.remove('hot');
        touchInteractBtn.classList.add('hidden');
      }
    },
    (locked) => {
      lockHintEl.classList.toggle('locked', locked);
    }
  );

  // Live 1:1 OSM Mini-Map
  const minimapCanvas = document.getElementById('minimap-canvas') as HTMLCanvasElement;
  const minimap = new CampusMiniMap(minimapCanvas, (wx, wz) => {
    const gy = collision.getGroundHeight(wx, wz, 0.2);
    player.teleportTo(new THREE.Vector3(wx, gy, wz), player.yaw, 0);
    showToast(`Teleported to (${wx.toFixed(0)}m, ${wz.toFixed(0)}m) on 1:1 Map`);
  });

  // Atmosphere Switcher
  let atmoIndex = 0;
  const applyAtmosphere = (idx: number) => {
    atmoIndex = idx % ATMOSPHERES.length;
    const a = ATMOSPHERES[atmoIndex];
    sky.uniforms.topColor.value.setHex(a.skyTop);
    sky.uniforms.bottomColor.value.setHex(a.skyHorizon);
    fog.color.setHex(a.fogColor);
    fog.density = a.fogDensity;
    sunLight.position.set(...a.sunPos);
    sunLight.color.setHex(a.sunColor);
    sunLight.intensity = a.sunIntensity;
    hemiLight.color.setHex(a.hemiSky);
    hemiLight.groundColor.setHex(a.hemiGround);
    hemiLight.intensity = a.hemiIntensity;
    weatherIcon.textContent = a.icon;
    weatherLabel.textContent = a.label;
  };
  applyAtmosphere(0);

  btnWeather.addEventListener('click', () => {
    applyAtmosphere(atmoIndex + 1);
    showToast(`Dhaka Atmosphere: ${ATMOSPHERES[atmoIndex].label}`);
  });

  btnFly.addEventListener('click', () => {
    const flying = player.toggleDroneMode();
    flyLabel.textContent = flying ? 'Drone Fly' : 'Walk';
    btnFly.classList.toggle('active', flying);
    showToast(flying ? '🛸 Drone Free-Fly enabled (Space/Ctrl for altitude)' : '🚶 First-Person Walk mode');
  });

  btnBell.addEventListener('click', () => {
    audio.ringSchoolBell();
    showToast('🔔 School Period Bell ringing across Willes campus!');
  });

  btnAudio.addEventListener('click', () => {
    audio.start();
    const m = audio.toggleMute();
    audioIcon.textContent = m ? '🔇' : '🔊';
  });

  // Teleport Bar Buttons
  const tpButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.tp-btn'));
  const goToLandmark = (key: string) => {
    const tp = TELEPORTS[key];
    if (!tp) return;
    player.droneMode = false;
    flyLabel.textContent = 'Walk';
    btnFly.classList.remove('active');
    player.teleportTo(tp.pos, tp.yaw, tp.pitch);
    tpButtons.forEach((b) => b.classList.toggle('active', b.dataset.tp === key));
    showToast(`📍 ${tp.label}`);
  };

  tpButtons.forEach((b) => {
    b.addEventListener('click', () => {
      if (b.dataset.tp) goToLandmark(b.dataset.tp);
    });
  });

  // Floor Picker (12-Story Academic Tower / Blue Building instant floor jump)
  const floorBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('.fp-btn'));
  floorBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const f = Number(btn.dataset.floor ?? '0');
      floorBtns.forEach((b) => b.classList.toggle('active', b === btn));
      player.droneMode = false;
      if (f === 0) {
        player.teleportTo(new THREE.Vector3(-23.2, 0, 22.0), -0.45, 0);
        showToast('New Academic Tower — Ground Floor Corridor (Rooms 101–102)');
      } else if (f === 1) {
        player.teleportTo(new THREE.Vector3(-23.2, 3.4, 22.0), -0.45, 0);
        showToast('New Academic Tower — 2nd Floor Corridor (Rooms 201–202)');
      } else if (f === 2) {
        player.droneMode = true;
        flyLabel.textContent = 'Drone Fly';
        btnFly.classList.add('active');
        player.teleportTo(new THREE.Vector3(-18.0, 8.5, 24.0), 0.7, -0.1);
        showToast('3rd Floor Balcony Overlook (Drone Mode)');
      } else if (f === 5) {
        player.teleportTo(new THREE.Vector3(24.0, 20.4, -14.0), 0.65, -0.22);
        showToast('Sky-Blue Building — 6th Floor Rooftop');
      } else {
        goToLandmark('rooftop');
      }
    });
  });

  // Keyboard shortcuts
  const tpOrder = ['gate', 'courtyard', 'shaheed', 'classroom', 'canteen', 'fountain', 'overbridge', 'rooftop'];
  window.addEventListener('keydown', (e) => {
    if (!splash.classList.contains('fade-out')) return;
    if (e.code === 'KeyT') {
      applyAtmosphere(atmoIndex + 1);
      showToast(`Dhaka Atmosphere: ${ATMOSPHERES[atmoIndex].label}`);
    } else if (e.code === 'KeyF') {
      btnFly.click();
    } else if (e.code === 'KeyB') {
      btnBell.click();
    } else if (e.code === 'Escape') {
      infoModal.classList.add('hidden');
    } else if (e.code.startsWith('Digit')) {
      const n = Number(e.code.replace('Digit', '')) - 1;
      if (n >= 0 && n < tpOrder.length) goToLandmark(tpOrder[n]);
    }
  });

  // Enter Campus Splash Screen Handler (also auto-shows touch controls on mobile!)
  let entered = false;
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  enterBtn.addEventListener('click', () => {
    entered = true;
    splash.classList.add('fade-out');
    hud.classList.remove('hidden');
    if (isTouchDevice) touchControls.classList.remove('hidden');
    audio.start();
    audio.ringSchoolBell();
    if (!isTouchDevice) player.requestLock();
  });

  // Resize Handling
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Expose quick diagnostic helper for verification & screenshots
  (window as unknown as Record<string, unknown>).__willes = {
    goTo: goToLandmark,
    setWeather: (i: number) => applyAtmosphere(i),
    enterNow: () => {
      entered = true;
      splash.classList.add('fade-out');
      hud.classList.remove('hidden');
    },
    getPos: () => ({ x: player.position.x, y: player.position.y, z: player.position.z }),
  };

  // Main 60 FPS Render Loop
  const clock = new THREE.Clock();
  let lastHudTick = 0;

  function animate(): void {
    requestAnimationFrame(animate);
    const dt = clock.getDelta();
    const elapsed = clock.getElapsedTime();

    if (!entered) {
      // Cinematic gentle orbit preview around the Main Gate & Courtyard while on Splash Screen!
      const angle = elapsed * 0.12;
      camera.position.set(
        -11 + Math.sin(angle) * 26,
        11.5 + Math.sin(elapsed * 0.3) * 1.4,
        46 + Math.cos(angle) * 14
      );
      camera.lookAt(-10, 8.5, 10);
    } else {
      player.update(dt);
    }

    const isMonsoon = ATMOSPHERES[atmoIndex].isMonsoon;
    living.update(dt, elapsed, player.position, isMonsoon);

    // Update zone HUD, spatial audio, and 1:1 mini-map at 15 Hz
    if (elapsed - lastHudTick > 0.066) {
      lastHudTick = elapsed;
      const zInfo = getZoneDescription(player.position);
      if (entered) {
        zoneNameEl.textContent = zInfo.title;
        zoneSubEl.textContent = zInfo.sub;
        minimap.render(player.position.x, player.position.z, player.yaw);
        audio.update(player.position, campusArtifacts.fountainOrigin, isMonsoon, zInfo.inClassroom);
      }
    }

    renderer.render(scene, camera);
  }

  animate();
}

boot();
