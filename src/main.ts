import './style.css';
import * as THREE from 'three';
import { DhakaAudioEngine } from './engine/audio';
import { CollisionWorld } from './engine/collision';
import { DHAKA_ATMOSPHERES, DhakaLightingPipeline } from './engine/lighting';
import { PlayerController } from './engine/player';
import { CampusMiniMap } from './ui/minimap';
import { buildWillesCampusCore } from './world/campusCore';
import { BotanicalFoliageFactory } from './world/foliage';
import { buildKakrailNeighborhood } from './world/kakrailContext';
import { buildLivingSchoolSimulation } from './world/livingSchool';
import { createCampusMaterials } from './world/materials';

// =========================================================================
// QUICK-TELEPORT NOSTALGIA LANDMARKS (1:1 Coordinates)
// =========================================================================
const TELEPORTS: Record<string, { pos: THREE.Vector3; yaw: number; pitch: number; label: string }> = {
  gate: {
    pos: new THREE.Vector3(-13.2, 0.04, 55.4),
    yaw: 0.0,
    pitch: 0.14,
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

function getZoneDescription(pos: THREE.Vector3): { title: string; sub: string; inClassroom: boolean } {
  const fl =
    pos.y >= 39
      ? '12F Roof'
      : pos.y >= 19
        ? '6F Roof'
        : pos.y >= 4.6 && pos.z > 42
          ? 'Bridge Deck'
          : `Floor ${Math.max(1, Math.round(pos.y / 3.4) + 1)}`;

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
    return { title: '12-Story New Academic Tower', sub: `Classrooms & Labs • ${fl}`, inClassroom: true };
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

function boot(): void {
  const root = document.getElementById('canvas-root')!;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  root.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.12, 650);

  // Physical Sky + Live HDR IBL Reflections + 4K Shadows + Subtle Bloom Post-Processing!
  const lighting = new DhakaLightingPipeline(renderer, scene, camera);

  // Shared PBR Materials, Botanical Alpha-Cutout Foliage, Collision & Spatial Dhaka Audio
  const mats = createCampusMaterials();
  const foliage = new BotanicalFoliageFactory();
  const collision = new CollisionWorld();
  const audio = new DhakaAudioEngine();

  // DOM Elements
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

  const campusArtifacts = buildWillesCampusCore(scene, mats, foliage, collision, {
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

  const traffic = buildKakrailNeighborhood(scene, mats, foliage, collision, showInfoModal);

  const living = buildLivingSchoolSimulation(
    scene,
    collision,
    campusArtifacts.fans,
    campusArtifacts.flagMesh,
    campusArtifacts.fountainOrigin,
    traffic,
    mats.courtyardConcrete
  );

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

  const minimapCanvas = document.getElementById('minimap-canvas') as HTMLCanvasElement;
  const minimap = new CampusMiniMap(minimapCanvas, (wx, wz) => {
    const gy = collision.getGroundHeight(wx, wz, 0.2);
    player.teleportTo(new THREE.Vector3(wx, gy, wz), player.yaw, 0);
    showToast(`Teleported to (${wx.toFixed(0)}m, ${wz.toFixed(0)}m) on 1:1 Map`);
  });

  let atmoIndex = 0;
  const applyAtmosphere = (idx: number) => {
    atmoIndex = idx % DHAKA_ATMOSPHERES.length;
    const a = DHAKA_ATMOSPHERES[atmoIndex];
    lighting.applyPreset(a);
    weatherIcon.textContent = a.icon;
    weatherLabel.textContent = a.label;
  };
  applyAtmosphere(0);

  btnWeather.addEventListener('click', () => {
    applyAtmosphere(atmoIndex + 1);
    showToast(`Dhaka Atmosphere: ${DHAKA_ATMOSPHERES[atmoIndex].label}`);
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
  tpButtons.forEach((b) => b.addEventListener('click', () => b.dataset.tp && goToLandmark(b.dataset.tp)));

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

  const tpOrder = ['gate', 'courtyard', 'shaheed', 'classroom', 'canteen', 'fountain', 'overbridge', 'rooftop'];
  window.addEventListener('keydown', (e) => {
    if (!splash.classList.contains('fade-out')) return;
    if (e.code === 'KeyT') {
      applyAtmosphere(atmoIndex + 1);
      showToast(`Dhaka Atmosphere: ${DHAKA_ATMOSPHERES[atmoIndex].label}`);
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

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    lighting.resize(window.innerWidth, window.innerHeight);
  });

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

  const clock = new THREE.Clock();
  let lastHudTick = 0;

  function animate(): void {
    requestAnimationFrame(animate);
    const dt = clock.getDelta();
    const elapsed = clock.getElapsedTime();

    if (!entered) {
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

    const isMonsoon = DHAKA_ATMOSPHERES[atmoIndex].isMonsoon;
    living.update(dt, elapsed, player.position, isMonsoon);
    lighting.update(elapsed);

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

    lighting.render();
  }

  animate();
}

boot();
