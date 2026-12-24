/** Degrees -> radians conversion factor */
export const D2R = Math.PI / 180;
/** Radians -> degrees conversion factor */
export const R2D = 180 / Math.PI;

/** The base URL for the CosmicDS API server */
export const API_BASE_URL = "https://api.cosmicds.cfa.harvard.edu";

/**
  * Determine whether the user's device supports touch events.
  *
  * @returns Whether touch events are supported
  */
export function supportsTouchscreen(): boolean {
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  return ('ontouchstart' in window) || ('ontouchstart' in document.documentElement) || !!window.navigator.msPointerEnabled;
}

/**
  * Determine whether a given user agent string describes a mobile device.
  * This is done via a regex match against common user agent string pieces.
  *
  * @returns Whether the user agent string describes a mobile device
  */
export function isMobile(userAgent: string): boolean {
  return (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent));
}

/** Blur the current active element, if there is one */
export function blurActiveElement() {
  const active = document.activeElement;
  if (active instanceof HTMLElement) {
    active.blur();
  }
}

/**
  * Filter an array in place (as opposed to .filter, which creates a new array).
  * Modified from https://stackoverflow.com/a/37319954
  *
  * @param array The array to filter
  * @param condition The filtering condition. Elements for which this returns true are retained
  * @template T
  */
export function filterInPlace<T>(array: T[], condition: (t: T) => boolean) {
  let i = 0;
  let j = 0;
  while (i < array.length) {
    const value = array[i];
    if (condition(value)) {
      array[j++] = value;
    }
    i++;
  }

  array.length = j;
}

/**
  * Determine whether a given WebGL major version is supported.
  *
  * @param version The WebGL major version
  * @returns Whether the specified WebGL version is enabled on the current browser
  */
export function isWebGLEnabled(version: 1 | 2 = 2): boolean {
  const canvas = document.createElement("canvas");
  const contextType = version == 1 ? "webgl" : "webgl2";
  const context = canvas.getContext(contextType);
  return context instanceof (version == 1 ? WebGLRenderingContext : WebGL2RenderingContext);
}

export type UserExperienceRating = "very_bad" | "poor" | "good" | "excellent";
export const DEFAULT_RATING_COLORS = ["red", "orange", "lightgreen", "green"];

export interface UserExperienceSubmissionInfo {
  // eslint-disable-next-line @typescript-eslint/naming-convention
  story_name: string;
  uuid: string;
  question: string;
  comments?: string;
  rating?: UserExperienceRating;
}

export async function submitUserExperienceRating(
  info: UserExperienceSubmissionInfo,
  apiKey: string,
  url?: string
): Promise<Response | null> {
  const body: UserExperienceSubmissionInfo = {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    story_name: info.story_name, // doesn't actually get used
    uuid: info.uuid,
    question: info.question,
  };
  if (info.comments) {
    body.comments = info.comments;
  }
  if (info.rating) {
    body.rating = info.rating;
  }
  const destination = url ?? `${API_BASE_URL}/stories/user-experience/${info.story_name}`;
  return fetch(destination, {
    method: "PUT",
    body: JSON.stringify(body),
    headers: {
      // eslint-disable-next-line @typescript-eslint/naming-convention
      "Authorization": apiKey,
      "Content-Type": "application/json",
    },
  })
    .catch(error => {
      console.error(error);
      return null;
    });
}

export interface BounceAnimationProperties {
  bounceAmount: string;
  bounceDuration: number;
  betweenBouncesDuration: number;
  bounceCount: number;
}

export function createBounceKeyframes(props: BounceAnimationProperties): Keyframe[] {
  const totalDuration = props.bounceDuration + props.betweenBouncesDuration;
  const bounceFraction = props.bounceDuration / totalDuration;
  return [
    { transform: "translateY(0)", offset: 0 },
    { transform: `translateY(-${props.bounceAmount})`, offset: 0.5 * bounceFraction },
    { transform: "translateY(0)", offset: bounceFraction },
  ];
}

export function createBounceAnimation(element: HTMLElement, props: BounceAnimationProperties): Animation {
  const keyframes = createBounceKeyframes(props);
  const totalDuration = props.bounceDuration + props.betweenBouncesDuration;
  const animation = element.animate(keyframes, {
    duration: totalDuration,
    iterations: props.bounceCount
  });
  return animation;
}

export function simpleMarkdownParse(text: string): string {
  // get ** wrapped text and replace with <strong> tags
  const boldPattern = /\*\*(.*?)\*\*/g;
  const boldReplaced = text.replace(boldPattern, '<strong>$1</strong>');
  // get * wrapped text and replace with <em> tags
  const italicPattern = /\*(.*?)\*/g;
  const italicReplaced = boldReplaced.replace(italicPattern, '<em>$1</em>');
  return italicReplaced;
}

/**
 * Restricts a given value to lie within the specified range.
 * If the value is less than the minimum, returns the minimum.
 * If the value is greater than the maximum, returns the maximum.
 * Otherwise, returns the input value unchanged.
 *
 * @param value The value to clamp
 * @param minValue The minimum allowed value
 * @param maxValue The maximum allowed value
 * @returns The restricted value
 */
export function clamp(value: number, minValue: number, maxValue: number): number {
  return Math.min(maxValue, Math.max(minValue, value));
}

/**
 * Returns a promise that will do nothing and then resolve after
 * the specified time
 *
 * @param ms The time to sleep, in milliseconds
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
