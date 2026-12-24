/** Every number that decides how walking feels. Units are metres and seconds. */
export const WALK = {
  /** Normal speed, and the speed while Shift is held. */
  walkSpeed: 5.76,
  jogSpeed: 8.64,
  stairFactor: 0.6,
  backFactor: 0.85,
  eyeHeight: 1.65,
  /** Time to get to walking speed, and time to stop. */
  startTime: 0.22,
  stopTime: 0.18,
  maxStepUp: 0.25,
  maxStepDown: 0.35,
  radius: 0.25,
  height: 1.78,
  /** A relaxed stroll. Stride length and rhythm at any speed are worked out from here. */
  strollSpeed: 1.4,
  /** Steps per second at a stroll. */
  cadence: 1.9,
  /** How strongly cadence rises with speed; the rest comes from a longer stride. */
  cadenceExponent: 0.46,
  /** Total head travel, lowest to highest and left to right. */
  bobVertical: 0.02,
  bobSide: 0.01,
  /** How quickly the camera follows a change in ground height. Higher is stiffer. */
  glide: 18,
};
export const FOV = { default: 70, min: 60, max: 90 };
export const TICK = 1 / 60;
