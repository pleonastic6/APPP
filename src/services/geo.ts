export type Coordinate = [number, number];
type Located = { id: string; coordinate: Coordinate | null };
function valid(coordinate: Coordinate | null): coordinate is Coordinate {
  return Array.isArray(coordinate) && coordinate.length === 2 &&
    coordinate.every(Number.isFinite) && Math.abs(coordinate[0]) <= 180 && Math.abs(coordinate[1]) <= 90;
}
export function distanceMeters(a: Coordinate, b: Coordinate): number {
  if (!valid(a) || !valid(b)) return Infinity;
  const rad = Math.PI / 180;
  const lat = (b[1] - a[1]) * rad;
  const lon = (b[0] - a[0]) * rad;
  const h = Math.sin(lat / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(lon / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}
export function nearestPark<T extends Located>(position: Coordinate, parks: readonly T[]): T | null {
  if (!valid(position)) return null;
  let nearest: T | null = null;
  let best = Infinity;
  for (const park of parks) {
    if (!valid(park.coordinate)) continue;
    const distance = distanceMeters(position, park.coordinate);
    if (distance < best) { nearest = park; best = distance; }
  }
  return nearest;
}
export interface ProximityOptions { enterMeters?: number; exitMeters?: number; cooldownMs?: number }
export function createProximityTracker(options: ProximityOptions = {}) {
  const enter = options.enterMeters ?? 100;
  const exit = options.exitMeters ?? 150;
  const cooldown = options.cooldownMs ?? 60000;
  if (![enter, exit, cooldown].every(Number.isFinite) || enter <= 0 || exit <= enter || cooldown < 0) {
    throw new RangeError('Ungültige Näherungsschwellen');
  }
  const states = new Map<string, { inside: boolean; announced: boolean; lastAlert: number }>();
  let lastTime = -Infinity;
  return {
    update(position: Coordinate, parks: readonly Located[], nowMs: number): string[] {
      if (!valid(position) || !Number.isFinite(nowMs) || nowMs < lastTime) return [];
      lastTime = nowMs;
      const alerts: string[] = [];
      const seen = new Set<string>();
      for (const park of parks) {
        if (!park.id || seen.has(park.id) || !valid(park.coordinate)) continue;
        seen.add(park.id);
        const distance = distanceMeters(position, park.coordinate);
        const state = states.get(park.id) ?? { inside: false, announced: false, lastAlert: -Infinity };
        if (state.inside && distance >= exit) { state.inside = false; state.announced = false; }
        if (!state.inside && distance <= enter) state.inside = true;
        if (state.inside && !state.announced && nowMs - state.lastAlert >= cooldown) {
          alerts.push(park.id);
          state.announced = true;
          state.lastAlert = nowMs;
        }
        states.set(park.id, state);
      }
      return alerts;
    },
    reset(): void { states.clear(); lastTime = -Infinity; },
  };
}
