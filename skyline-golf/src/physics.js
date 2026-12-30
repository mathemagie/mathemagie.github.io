export const launch = 0.199;
export const gravity = 9.81;
export const flight = 1.24;
export const perfect = 0.85;
export function charge(t) {
  const phase = t % 2.1;
  return Math.min(1, phase / 0.95, (2.1 - phase) / 0.95);
}
export function shotTime(power) {
  return flight / (0.45 + 0.55 * Math.min(1, power / perfect));
}
// Fixed launch angle for the selected window. A slower ball drops farther.
export function height(y, t, duration) {
  const f = t / duration;
  return (
    launch +
    (y - launch + (gravity * flight * flight) / 2) * f -
    (gravity * t * t) / 2
  );
}
