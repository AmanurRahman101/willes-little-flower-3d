import * as THREE from 'three';
import { CollisionWorld, Interactable } from './collision';
import { SeatSpot } from '../world/classrooms';

export class PlayerController {
  public readonly camera: THREE.PerspectiveCamera;
  public readonly position = new THREE.Vector3(-13.2, 0.04, 55.2);
  public yaw = 0;    // 0 faces -Z (straight north into Willes Main Gate!)
  public pitch = 0.15;
  public droneMode = false;
  public isSeated = false;

  private readonly velocity = new THREE.Vector3();
  private readonly keys = new Set<string>();
  private readonly eyeHeight = 1.68;
  private isGrounded = true;
  private walkBobPhase = 0;
  private isPointerLocked = false;
  private isMouseDragging = false;
  private lastMouseX = 0;
  private lastMouseY = 0;

  // Mobile virtual joystick state
  private joyX = 0;
  private joyY = 0;
  private lookTouchId: number | null = null;
  private lastTouchX = 0;
  private lastTouchY = 0;

  private savedStandPos = new THREE.Vector3();
  private activeInteractable: Interactable | null = null;

  private readonly dom: HTMLElement;
  private readonly collision: CollisionWorld;
  private readonly onInteractPrompt: (prompt: string | null) => void;
  private readonly onLockChange: (locked: boolean) => void;

  constructor(
    camera: THREE.PerspectiveCamera,
    dom: HTMLElement,
    collision: CollisionWorld,
    onInteractPrompt: (prompt: string | null) => void,
    onLockChange: (locked: boolean) => void
  ) {
    this.camera = camera;
    this.dom = dom;
    this.collision = collision;
    this.onInteractPrompt = onInteractPrompt;
    this.onLockChange = onLockChange;

    this.bindInputs();
    this.syncCamera();
  }

  private bindInputs(): void {
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (e.code === 'Space' && !this.droneMode && this.isGrounded && !this.isSeated) {
        this.velocity.y = 5.4;
        this.isGrounded = false;
      }
      if (e.code === 'KeyE') {
        this.triggerInteract();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    // Pointer lock on click (desktop) + graceful drag-look fallback!
    this.dom.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      this.isMouseDragging = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      if (document.pointerLockElement !== this.dom && this.dom.requestPointerLock) {
        try {
          this.dom.requestPointerLock();
        } catch {
          // Fallback to drag-look if browser blocks pointer lock
        }
      }
    });

    window.addEventListener('mouseup', () => {
      this.isMouseDragging = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (this.isPointerLocked) {
        this.yaw -= e.movementX * 0.0022;
        this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * 0.0022, -1.42, 1.42);
      } else if (this.isMouseDragging) {
        const dx = e.clientX - this.lastMouseX;
        const dy = e.clientY - this.lastMouseY;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.yaw -= dx * 0.0045;
        this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0045, -1.42, 1.42);
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.isPointerLocked = document.pointerLockElement === this.dom;
      this.onLockChange(this.isPointerLocked);
    });

    // Mobile Touch Look (anywhere on canvas)
    this.dom.addEventListener(
      'touchstart',
      (e) => {
        if (this.lookTouchId !== null) return;
        const t = e.changedTouches[0];
        this.lookTouchId = t.identifier;
        this.lastTouchX = t.clientX;
        this.lastTouchY = t.clientY;
      },
      { passive: true }
    );

    this.dom.addEventListener(
      'touchmove',
      (e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === this.lookTouchId) {
            const dx = t.clientX - this.lastTouchX;
            const dy = t.clientY - this.lastTouchY;
            this.lastTouchX = t.clientX;
            this.lastTouchY = t.clientY;
            this.yaw -= dx * 0.0052;
            this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0052, -1.35, 1.35);
          }
        }
      },
      { passive: true }
    );

    const endLook = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.lookTouchId) {
          this.lookTouchId = null;
        }
      }
    };
    this.dom.addEventListener('touchend', endLook, { passive: true });
    this.dom.addEventListener('touchcancel', endLook, { passive: true });

    // Mobile Virtual Joystick Setup
    const joyZone = document.getElementById('joystick-zone');
    const joyKnob = document.getElementById('joystick-knob');
    if (joyZone && joyKnob) {
      let joyTouchId: number | null = null;
      let cx = 0;
      let cy = 0;
      const maxR = 36;

      joyZone.addEventListener(
        'touchstart',
        (e) => {
          e.stopPropagation();
          const t = e.changedTouches[0];
          joyTouchId = t.identifier;
          const rect = joyZone.getBoundingClientRect();
          cx = rect.left + rect.width / 2;
          cy = rect.top + rect.height / 2;
        },
        { passive: true }
      );

      joyZone.addEventListener(
        'touchmove',
        (e) => {
          e.stopPropagation();
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (t.identifier === joyTouchId) {
              let dx = t.clientX - cx;
              let dy = t.clientY - cy;
              const d = Math.hypot(dx, dy);
              if (d > maxR) {
                dx = (dx / d) * maxR;
                dy = (dy / d) * maxR;
              }
              this.joyX = dx / maxR;
              this.joyY = -dy / maxR;
              joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
            }
          }
        },
        { passive: true }
      );

      const resetJoy = (e: TouchEvent) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === joyTouchId) {
            joyTouchId = null;
            this.joyX = 0;
            this.joyY = 0;
            joyKnob.style.transform = 'translate(0px, 0px)';
          }
        }
      };
      joyZone.addEventListener('touchend', resetJoy, { passive: true });
      joyZone.addEventListener('touchcancel', resetJoy, { passive: true });
    }

    const touchJump = document.getElementById('touch-jump');
    touchJump?.addEventListener('click', () => {
      if (!this.droneMode && this.isGrounded && !this.isSeated) {
        this.velocity.y = 5.4;
        this.isGrounded = false;
      }
    });

    const touchInteract = document.getElementById('touch-interact');
    touchInteract?.addEventListener('click', () => this.triggerInteract());
  }

  public requestLock(): void {
    if (this.dom.requestPointerLock) {
      try {
        this.dom.requestPointerLock();
      } catch {
        // Ignore on mobile / blocked contexts
      }
    }
  }

  public teleportTo(pos: THREE.Vector3, yawRad: number, pitchRad = 0): void {
    this.isSeated = false;
    this.position.copy(pos);
    this.velocity.set(0, 0, 0);
    this.yaw = yawRad;
    this.pitch = pitchRad;
    this.syncCamera();
  }

  public sitAt(seat: SeatSpot): void {
    this.savedStandPos.copy(this.position);
    this.isSeated = true;
    this.droneMode = false;
    this.position.set(seat.position.x, seat.position.y - this.eyeHeight, seat.position.z);
    const dir = new THREE.Vector3().subVectors(seat.lookAt, seat.position).normalize();
    this.yaw = Math.atan2(-dir.x, -dir.z);
    this.pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.8, 0.8));
    this.syncCamera();
  }

  public standUp(): void {
    if (!this.isSeated) return;
    this.isSeated = false;
    this.position.copy(this.savedStandPos);
    this.syncCamera();
  }

  public triggerInteract(): void {
    if (this.isSeated) {
      this.standUp();
      return;
    }
    if (this.activeInteractable) {
      this.activeInteractable.onInteract();
    }
  }

  public toggleDroneMode(): boolean {
    this.isSeated = false;
    this.droneMode = !this.droneMode;
    this.velocity.set(0, 0, 0);
    if (this.droneMode && this.position.y < 1.5) {
      this.position.y += 2.5;
    }
    return this.droneMode;
  }

  public update(dt: number): void {
    const cdt = Math.min(dt, 0.05);

    // Gather movement input (keyboard + mobile virtual joystick)
    let moveF = this.joyY;
    let moveR = this.joyX;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveF += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveF -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveR += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveR -= 1;

    // Moving stands you up from a classroom bench automatically!
    if (this.isSeated) {
      if (Math.abs(moveF) > 0.25 || Math.abs(moveR) > 0.25) {
        this.standUp();
      } else {
        this.onInteractPrompt('Stand up from bench');
        this.syncCamera();
        return;
      }
    }

    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const len = Math.hypot(moveF, moveR);
    if (len > 1) {
      moveF /= len;
      moveR /= len;
    }

    // Forward & Right basis in Three.js (-Z forward at yaw = 0)
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    const forwardX = -sinY;
    const forwardZ = -cosY;
    const rightX = cosY;
    const rightZ = -sinY;

    if (this.droneMode) {
      const speed = sprint ? 28.0 : 14.5;
      const flyPitch = Math.sin(this.pitch);
      this.position.x += (forwardX * moveF + rightX * moveR) * speed * cdt;
      this.position.z += (forwardZ * moveF + rightZ * moveR) * speed * cdt;
      this.position.y += flyPitch * moveF * speed * cdt;
      if (this.keys.has('Space') || this.keys.has('KeyQ')) this.position.y += speed * 0.7 * cdt;
      if (this.keys.has('ControlLeft') || this.keys.has('KeyC')) this.position.y -= speed * 0.7 * cdt;
      this.position.y = THREE.MathUtils.clamp(this.position.y, 1.0, 95);
      this.position.x = THREE.MathUtils.clamp(this.position.x, -190, 190);
      this.position.z = THREE.MathUtils.clamp(this.position.z, -180, 180);
    } else {
      const speed = sprint ? 7.8 : 4.4;
      const targetVX = (forwardX * moveF + rightX * moveR) * speed;
      const targetVZ = (forwardZ * moveF + rightZ * moveR) * speed;

      const accel = this.isGrounded ? 14 : 4.5;
      this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, targetVX, Math.min(1, accel * cdt));
      this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, targetVZ, Math.min(1, accel * cdt));

      this.position.x += this.velocity.x * cdt;
      this.position.z += this.velocity.z * cdt;

      // Resolve horizontal wall collisions
      this.collision.resolveHorizontal(this.position, this.position.y, 0.36);

      // Gravity + exact multi-floor / staircase / overbridge ground elevation!
      this.velocity.y -= 16.5 * cdt;
      this.position.y += this.velocity.y * cdt;

      const groundY = this.collision.getGroundHeight(this.position.x, this.position.z, this.position.y);
      if (this.position.y <= groundY) {
        this.position.y = groundY;
        this.velocity.y = 0;
        this.isGrounded = true;
      } else if (this.position.y - groundY < 0.25 && this.velocity.y <= 0) {
        // Smooth stair descent snap!
        this.position.y = THREE.MathUtils.lerp(this.position.y, groundY, Math.min(1, 18 * cdt));
        this.velocity.y = 0;
        this.isGrounded = true;
      } else {
        this.isGrounded = false;
      }

      // Subtle natural walking head-bob
      const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
      if (this.isGrounded && horizSpeed > 0.3) {
        this.walkBobPhase += cdt * (sprint ? 12.5 : 8.5);
      }
    }

    this.syncCamera();
    this.checkInteractables();
  }

  private syncCamera(): void {
    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    const bob = !this.droneMode && !this.isSeated && this.isGrounded && horizSpeed > 0.3
      ? Math.sin(this.walkBobPhase) * 0.042
      : 0;

    this.camera.position.set(
      this.position.x,
      this.position.y + this.eyeHeight + bob,
      this.position.z
    );

    const euler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(euler);
  }

  private checkInteractables(): void {
    let best: Interactable | null = null;
    let bestDist = Infinity;
    const eye = this.camera.position;

    for (const item of this.collision.interactables) {
      const d = eye.distanceTo(item.position);
      if (d <= item.radius && d < bestDist) {
        best = item;
        bestDist = d;
      }
    }

    if (best !== this.activeInteractable) {
      this.activeInteractable = best;
      this.onInteractPrompt(best ? best.prompt : null);
    }
  }
}
