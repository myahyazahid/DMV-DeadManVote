export const newMotion = () => ({
  vx: 0, vz: 0, gait: 0, mounted: false, lean: 0, impact: 0,
  buffer: 0, grace: 0, pace: 0,
});
export type MotionState = ReturnType<typeof newMotion>;
export const damp = (k: number, dt: number) => 1 - Math.exp(-k * dt);
export const angleDelta = (d: number) => Math.atan2(Math.sin(d), Math.cos(d));

export function jumpRequested(m: MotionState, airborne: boolean, dt: number) {
  if (!airborne) m.grace = .12;
  if (m.buffer > 0 && m.grace > 0) {
    m.buffer = m.grace = 0;
    return true;
  }
  m.buffer = Math.max(0, m.buffer - dt);
  m.grace = Math.max(0, m.grace - dt);
  return false;
}

type Input = {
  ahead: number; side: number; sprint: boolean; slow: boolean; focus: boolean;
  mounted: boolean; wet: boolean; airborne: boolean; enabled: boolean;
};

// Camera and body headings are independent. Only focused movement strafes.
export function steer(m: MotionState, i: Input, view: number, yaw: number, dt: number) {
  if (!i.enabled || i.mounted !== m.mounted) {
    m.vx = m.vz = m.gait = m.lean = 0;
    m.mounted = i.mounted;
    if (!i.enabled) return yaw;
  }
  const { ahead, side, mounted, sprint, slow, focus } = i;
  const limit = i.wet ? .5 : 1;
  if (mounted) {
    const target = ahead * (ahead < 0 ? 3 : slow ? 3.5 : sprint ? 13 : 7) * limit;
    const braking = target * m.gait < 0 || Math.abs(target) < Math.abs(m.gait);
    m.gait += Math.sign(target - m.gait) * Math.min(Math.abs(target - m.gait), dt * (braking ? 22 : 15));
    const rate = 3.3 / (1 + Math.abs(m.gait) * .12);
    yaw -= side * rate * dt;
    m.vx = Math.sin(yaw) * m.gait;
    m.vz = Math.cos(yaw) * m.gait;
    return yaw;
  }
  const moving = !!(ahead || side);
  const direction = view - Math.atan2(side, ahead);
  const target = moving ? (slow || focus ? 2.5 : sprint ? 8.5 : 5) * limit : 0;
  const dx = target * Math.sin(direction) - m.vx;
  const dz = target * Math.cos(direction) - m.vz;
  const acceleration = (moving ? 8.5 / .18 : 8.5 / .14) * (i.airborne ? .55 : 1);
  const step = Math.min(1, acceleration * dt / Math.max(.00001, Math.hypot(dx, dz)));
  m.vx += dx * step;
  m.vz += dz * step;
  const delta = focus || moving ? angleDelta((focus ? view : direction) - yaw) : 0;
  m.lean += (Math.max(-1, Math.min(1, delta)) * (moving && !focus ? .11 : 0) - m.lean) * damp(11, dt);
  return yaw + delta * damp(17, dt);
}
