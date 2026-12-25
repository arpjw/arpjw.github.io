/** Small deterministic teaching examples, not experimental results. */
export const rewards = [1, 0, 2];
export function discountedRewards(gamma: number): number[] {
  return rewards.map((reward, step) => reward * gamma ** step);
}
/** Synchronous Bellman backups on a one-action chain. The last state is terminal. */
export function bellmanSweep(values: readonly number[], gamma = 0.9): number[] {
  return values.map((_, index) => index === values.length - 1 ? 0
    : (index === values.length - 2 ? 1 : 0) + gamma * values[index + 1]);
}
export const waypoints = [[44, 146], [126, 124], [210, 138], [294, 90], [378, 100], [462, 50]] as const;
/** A geometric planning schematic, deliberately not an optimization benchmark. */
export function planPath(step: number, offset = 0): string {
  return waypoints.slice(step).map(([x, y], index) => `${index ? 'L' : 'M'} ${x} ${y + (index ? offset : 0)}`).join(' ');
}
