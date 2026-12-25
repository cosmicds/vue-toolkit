import type { FrameCallback } from "@wwtelescope/engine";

import type { WWTEngineStore } from "./types";

const MODIFIERS = ["ctrl", "alt", "shift", "meta"] as const;
export type Modifier = typeof MODIFIERS[number];
export type ModifierState = Record<Modifier, boolean>;

interface KeyPressInfo {
  code: string;
  modifiers?: Partial<ModifierState>;
}

type MoveAction = `move${"Up"|"Down"|"Left"|"Right"}`;
type ZoomAction = `zoom${"In"|"Out"}`;
const ROLL_ACTIONS = ["rollClockwise", "rollCounterClockwise"] as const;
type RollAction = typeof ROLL_ACTIONS[number];
type Action = MoveAction | ZoomAction | RollAction;

type ActionKeys = Record<Action,KeyPressInfo[]>;

export type WWTControlHandlerOptions = Partial<ActionKeys> & {
  target?: EventTarget;
  moveAmount?: number;
  zoomFactor?: number;
  rollMax?: number;
  rollAcceleration?: number;
  active?: boolean;
};

export class WWTKeyboardControlHandler {
  store: WWTEngineStore;
  moveAmount: number;
  zoomFactor: number;
  rollMax: number;
  rollAcceleration: number;
  target: EventTarget;

  #active: boolean;
  #keysPressed: Set<string>;
  #actionKeys: ActionKeys;
  #modifierState: ModifierState;
  #rollAmount: number;
  #keydownHandler: EventListener;
  #keyupHandler: EventListener;
  #frameCallback: FrameCallback;

  constructor(
    store: WWTEngineStore,
    options?: WWTControlHandlerOptions,
  ) {
    this.store = store;
    this.target = options?.target ?? window;

    this.moveAmount = options?.moveAmount ?? 10;
    this.zoomFactor = options?.zoomFactor ?? 1.05;
    this.rollMax = Math.abs(options?.rollMax ?? 75);
    this.rollAcceleration = options?.rollAcceleration ?? 0.7;
    this.#rollAmount = 0;

    this.#active = options?.active ?? true;
    this.#modifierState = { ctrl: false, alt: false, shift: false, meta: false };
    this.#keysPressed = new Set();
    this.#actionKeys = {
      zoomIn: options?.zoomIn ?? [{ code: "KeyI" }],
      zoomOut: options?.zoomOut ?? [{ code: "KeyO" }],
      moveUp: options?.moveUp ?? [{ code: "KeyW" }],
      moveLeft: options?.moveLeft ?? [{ code: "KeyA" }],
      moveDown: options?.moveDown ?? [{ code: "KeyS" }],
      moveRight: options?.moveRight ?? [{ code: "KeyD" }],
      rollClockwise: options?.rollClockwise ?? [{ code: "KeyQ" }],
      rollCounterClockwise: options?.rollCounterClockwise ?? [{ code: "KeyE" }],
    };

    this.#keydownHandler = ((event: KeyboardEvent) => {
      this.#keysPressed.add(event.code);
      this.#updateModifierState(event);
    }) as EventListener;

    this.#keyupHandler = ((event: KeyboardEvent) => {
      this.#keysPressed.delete(event.code);
      this.#updateModifierState(event);
    }) as EventListener;

    this.target.addEventListener("keydown", this.#keydownHandler);
    this.target.addEventListener("keyup", this.#keyupHandler);
    this.#frameCallback = () => {
      if (this.#active) {
        this.#doActions();
      }
    };
    this.store.waitForReady().then(() => {
      this.store.addFrameCallback(this.#frameCallback);
    });
  }

  [Symbol.dispose]() {
    this.target.removeEventListener("keydown", this.#keydownHandler);
    this.target.removeEventListener("keyup", this.#keyupHandler);
    this.store.removeFrameCallback(this.#frameCallback);
  }

  #updateModifierState(event: KeyboardEvent) {
    this.#modifierState = {
      ctrl: event.ctrlKey,
      alt: event.altKey,
      shift: event.metaKey,
      meta: event.metaKey,
    };
  }

  #modifierSatisfied(info: KeyPressInfo, modifier: keyof ModifierState) {
    const modifiers: Partial<ModifierState> | undefined = info.modifiers;
    const infoCheck = modifiers ? modifiers[modifier] : undefined;
    return !infoCheck || this.#modifierState[modifier];
  }

  #infoSatisfied(info: KeyPressInfo) {
    if (!(this.#keysPressed.has(info.code) || !!info.modifiers)) {
      return false;
    }
    return MODIFIERS.every(mod => this.#modifierSatisfied(info, mod));
  }

  #actionSatisfied(action: Action) {
    const keys = this.#actionKeys[action];
    return keys.some(key => this.#infoSatisfied(key));
  }

  #updateRollAmount() {
    const accCW = this.#actionSatisfied("rollClockwise") ? 1 : 0;
    const accCCW = this.#actionSatisfied("rollCounterClockwise") ? -1 : 0;
    const rollSign = Math.sign(this.#rollAmount);
    let acceleration: number;
    if (accCW === 0 && accCCW === 0) {
      if (this.#rollAmount === 0) {
        return;
      }
      acceleration = (rollSign >= 0 ? -1 : 1) * 10;
    } else {
      acceleration = accCW + accCCW;
    }
    const rollAmount = this.#rollAmount + this.rollAcceleration * acceleration;
    const rollAbs = Math.min(this.rollMax, Math.abs(rollAmount));
    const accelerationSign = Math.sign(acceleration);
    if (rollSign !== accelerationSign && rollSign !== 0) {
      this.#rollAmount = 0;
    } else {
      this.#rollAmount = rollAmount > 0 ? rollAbs : -rollAbs;
    }
  }

  #doActions() {
    // Zooming
    let zoomFactor = 1;
    if (this.#actionSatisfied("zoomIn")) {
      zoomFactor /= this.zoomFactor;
    }
    if (this.#actionSatisfied("zoomOut")) {
      zoomFactor *= this.zoomFactor;
    }
    if (zoomFactor != 1) {
      this.store.zoom(zoomFactor);
    }

    // Moving
    const move = { x: 0, y: 0 };
    if (this.#actionSatisfied("moveLeft")) {
      move.x += this.moveAmount;
    }
    if (this.#actionSatisfied("moveRight")) {
      move.x -= this.moveAmount;
    }
    if (this.#actionSatisfied("moveUp")) {
      move.y += this.moveAmount;
    }
    if (this.#actionSatisfied("moveDown")) {
      move.y -= this.moveAmount;
    }
    if (move.x != 0 || move.y != 0) {
      this.store.move(move);
    }

    // Rolling
    if (ROLL_ACTIONS.some(action => this.#actionSatisfied(action))) {
      this.#updateRollAmount();
      this.store.tilt({ x: this.#rollAmount, y: this.#rollAmount });
    }

  }

  isActive(): boolean {
    return this.#active;
  }

  setActive(active: boolean) {
    this.#active = active;
  }

}
