import { computed, ref, watch, type Ref } from "vue";

export interface CreateTrackingTimerOptions {
  active: Ref<boolean>;
}

/**
 * This is a utility function that manages the relevant state for a timer that tracks
 * when a condition is true (i.e. when a certain window or tab is open).
 * This keeps track of the amount of time that the value of the provided ref 
 * (which could also be a computed) is true
 */
export function createTrackingTimer(options: CreateTrackingTimerOptions) {

  let startTimestamp: number | null = options.active.value ? Date.now() : null;
  let storedTimeMs = 0;

  watch(options.active, (active: boolean) => {
    const now = Date.now();
    if (active) {
      startTimestamp = now; 
    } else if (startTimestamp !== null) {
      storedTimeMs += (now - startTimestamp);
      startTimestamp = null;
    }
  });

  function getStartTime(): number | null {
    return startTimestamp;
  }

  function getTotalTime(): number {
    let total = storedTimeMs;
    if (options.active.value && startTimestamp !== null) {
      total += (Date.now() - startTimestamp);
    }
    return total;
  }

  function reset() {
    storedTimeMs = 0;
    startTimestamp = options.active.value ? Date.now() : null;
  }

  return {
    getStartTime,
    getTotalTime,
    reset,
  };

}

export function createValuesTrackingTimer<V, K=V>(options: {
  reference: Ref<V>;
  trackNullish?: boolean;
  key?: (value: V) => K;
}) {
  const active = options.trackNullish ? ref(true) : computed(() => options.reference.value != null);
  const timer = createTrackingTimer({ active });
  const getKey = options.key ?? ((v: V) => v as unknown as K);
  const times: Map<K, number> = new Map();

  watch(options.reference, (_value: V, oldValue: V) => {
    if (!(options.trackNullish || oldValue)) {
      return;
    }
    const oldKey = getKey(oldValue);
    const time = timer.getTotalTime();
    const oldTime = (times.get(oldKey) ?? 0) + time;
    times.set(oldKey, oldTime);
    timer.reset();
  });

  function getTime(value: V): number | undefined {
    const key = getKey(value);
    const current = (key === getKey(options.reference.value));
    let time = times.get(key);
    if (time != undefined && current) {
      time = (time ?? 0) + timer.getTotalTime();
    }
    return time;
  }

  function reset() {
    times.clear();
    timer.reset();
  }

  return {
    active,
    timer,
    getTime,
    getKey,
    reset,
  };
}
