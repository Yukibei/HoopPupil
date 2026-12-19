export const COURT = {
  left: 24,
  top: 34,
  width: 800,
  height: 520,
  floor: 493.69,
  rimY: 214,
  rimLeft: 674.86,
  rimRight: 741.06,
  boardX: 748.5,
  boardTop: 66,
  boardBottom: 234,
};

export const BALL_RADIUS = 19;
export const REST_X = 142;
export const REST_Y = COURT.floor - BALL_RADIUS;

const LEFT_WALL = COURT.left + BALL_RADIUS;
const RIGHT_WALL = COURT.left + COURT.width - BALL_RADIUS;
const CEILING = COURT.top + BALL_RADIUS;
const GRAVITY = 870;
const MAX_THROW_SPEED = 1150;

export interface CourtPoint {
  x: number;
  y: number;
}

export interface Flight extends CourtPoint {
  vx: number;
  vy: number;
  scored: boolean;
}

export interface HoopContact {
  kind: "board" | "rim";
  speed: number;
  direction: number;
}

export function clampToCourt(point: CourtPoint): CourtPoint {
  return {
    x: Math.max(LEFT_WALL, Math.min(RIGHT_WALL, point.x)),
    y: Math.max(CEILING, Math.min(REST_Y, point.y)),
  };
}

function assistShot(position: CourtPoint, velocity: CourtPoint): CourtPoint {
  const distanceX = (COURT.rimLeft + COURT.rimRight) / 2 - position.x;
  const distanceY = COURT.rimY - position.y;
  if (distanceX < 50 || distanceY > 26 || velocity.x < 80 || velocity.y > -120) return velocity;

  const speed = Math.hypot(velocity.x, velocity.y);
  const entryTime = Math.sqrt((2 * (1.35 * distanceX - distanceY)) / GRAVITY);
  const time = Math.max(entryTime, Math.min(1.7, distanceX / Math.max(280, velocity.x)));
  const shotX = distanceX / time;
  const shotY = distanceY / time - GRAVITY * time / 2;
  const shotSpeed = Math.hypot(shotX, shotY);
  if (speed < shotSpeed * 0.4) return velocity;

  const alignment = (velocity.x * shotX + velocity.y * shotY) / (speed * shotSpeed);
  const blend = Math.max(0, Math.min(1, (alignment - 0.78) / 0.14));
  return { x: velocity.x + (shotX - velocity.x) * blend, y: velocity.y + (shotY - velocity.y) * blend };
}

export function launchBall(position: CourtPoint, velocity: CourtPoint): Flight {
  const shot = assistShot(position, velocity);
  const scale = MAX_THROW_SPEED / Math.max(MAX_THROW_SPEED, Math.hypot(shot.x, shot.y));
  return { ...position, vx: shot.x * scale, vy: shot.y * scale, scored: false };
}

function bounceOffBoard(flight: Flight, previousX: number): HoopContact | undefined {
  const clearance = BALL_RADIUS + 4.5;
  if (Math.abs(flight.x - COURT.boardX) >= clearance
    || flight.y + BALL_RADIUS <= COURT.boardTop || flight.y - BALL_RADIUS >= COURT.boardBottom) return;
  const side = previousX < COURT.boardX ? -1 : 1;
  flight.x = COURT.boardX + side * clearance;
  if (flight.vx * side >= 0) return;
  const hit = { kind: "board", speed: Math.abs(flight.vx), direction: -side } as const;
  flight.vx *= -0.72;
  return hit;
}

function bounceOffRim(flight: Flight, rimX: number): HoopContact | undefined {
  const offsetX = flight.x - rimX;
  const offsetY = flight.y - COURT.rimY;
  const distance = Math.hypot(offsetX, offsetY);
  const clearance = BALL_RADIUS + 3.5;
  if (distance >= clearance) return;
  const normalX = distance > 0 ? offsetX / distance : -1;
  const normalY = distance > 0 ? offsetY / distance : 0;
  flight.x = rimX + normalX * clearance;
  flight.y = COURT.rimY + normalY * clearance;
  const normalSpeed = flight.vx * normalX + flight.vy * normalY;
  if (normalSpeed >= 0) return;
  flight.vx -= 1.65 * normalSpeed * normalX;
  flight.vy -= 1.65 * normalSpeed * normalY;
  return { kind: "rim", speed: -normalSpeed, direction: rimX === COURT.rimLeft ? -1 : 1 };
}

export function stepFlight(flight: Flight, seconds: number): HoopContact | undefined {
  const previousX = flight.x;
  const previousY = flight.y;
  flight.x += flight.vx * seconds;
  flight.y += flight.vy * seconds + GRAVITY * seconds ** 2 / 2;
  flight.vy += GRAVITY * seconds;

  const boardHit = bounceOffBoard(flight, previousX);
  const frontRimHit = bounceOffRim(flight, COURT.rimLeft);
  const backRimHit = bounceOffRim(flight, COURT.rimRight);

  if (!flight.scored && flight.vy > 0 && previousY < COURT.rimY && flight.y >= COURT.rimY) {
    const crossing = (COURT.rimY - previousY) / (flight.y - previousY);
    const crossingX = previousX + (flight.x - previousX) * crossing;
    const opening = BALL_RADIUS - 4;
    flight.scored = crossingX > COURT.rimLeft + opening && crossingX < COURT.rimRight - opening;
    if (flight.scored) {
      flight.vx *= 0.38;
      flight.vy *= 0.88;
    }
  }

  if (flight.x < LEFT_WALL || flight.x > RIGHT_WALL) {
    flight.x = flight.x < LEFT_WALL ? LEFT_WALL : RIGHT_WALL;
    flight.vx = (flight.x === LEFT_WALL ? 1 : -1) * Math.abs(flight.vx) * 0.65;
  }
  if (flight.y >= REST_Y) {
    flight.y = REST_Y;
    if (flight.vy > 58) {
      flight.vy *= -0.58;
      flight.vx *= 0.84;
    } else {
      flight.vy = 0;
      flight.vx *= Math.exp(-4 * seconds);
      if (Math.abs(flight.vx) < 8) flight.vx = 0;
    }
  }
  return boardHit ?? frontRimHit ?? backRimHit;
}

export function isMoving(flight: Flight): boolean {
  return flight.y < REST_Y || flight.vx !== 0 || flight.vy !== 0;
}
