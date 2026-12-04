// Headless campus-contractor simulation: state schema. No rendering or DOM in this folder.

export const NODE_IDS = [
  'cafe_core', 'boardgame_wing', 'study_wing', 'library_annex', 'climbing_gym_ground', 'climbing_gym_mezzanine',
  'outdoor_patio', 'sunken_plaza', 'brutalist_hall_shell', 'glass_pavilion_shell', 'quad_kiosk',
] as const;
export type NodeId = (typeof NODE_IDS)[number];

export const WING_IDS = ['boardgame_wing', 'study_wing', 'library_annex', 'climbing_gym'] as const;
export type WingId = (typeof WING_IDS)[number];

export const FLYER_TYPES = ['bouldering_comp', 'boardgame_night', 'exam_fuel'] as const;
export type FlyerType = (typeof FLYER_TYPES)[number];

export const PATRON_STATES = ['arriving', 'browsing_or_climbing', 'ordering', 'waiting', 'consuming', 'leaving'] as const;
export type PatronState = (typeof PATRON_STATES)[number];

/** Why a patron came: the café alone, or one of the leased wings. */
export type Goal = 'cafe' | 'boardgame' | 'study' | 'library' | 'climb';

export interface Clock { day: number; hour: number; minute: number }

/** Campus waypoint: free (non-grid) coordinates in metres. Shells are academic buildings you can't enter. */
export interface CampusNode {
  id: NodeId;
  label: string;
  x: number;
  y: number;
  kind: 'interior' | 'outdoor' | 'shell';
  wing: WingId | null; // a node inside a leaseable wing is impassable until leased
}
export interface CampusEdge { a: NodeId; b: NodeId; metres: number }

export type ClimbType = 'boulder' | 'toprope';
export interface ClimbNode { id: string; type: ClimbType; capacity: number; occupants: number[]; holdColorTheme: string }
export interface RentalBin { shoesAvailable: number; chalkBagsAvailable: number }
export interface ClimbingWing {
  isUnlocked: boolean;
  cleanliness: number; // 0–100
  setFreshness: number; // 0–100
  activePassCount: number;
  nodes: ClimbNode[];
  rentals: RentalBin;
  boostUntil: number; // absolute minute the route-setter traffic boost ends
}

export interface Patron {
  id: number;
  state: PatronState;
  goal: Goal;
  at: NodeId;
  path: NodeId[]; // remaining waypoints; the patron walks while this is non-empty
  legLeft: number; // minutes left on the current leg
  timer: number; // minutes left in the current state's activity
  patience: number; // minutes they'll wait for a queue or a wall before giving up
  age: number; // minutes on campus
  exitTo: NodeId;
  hasPass: boolean;
  rented: boolean;
  climbsLeft: number;
  climbNode: string | null;
  orderAt: NodeId | null;
  mug: boolean; // drinking from one of the café's mugs
}

export interface StrayMug { id: number; at: NodeId; since: number }
export interface Flyer { type: FlyerType; until: number }

export interface Stats {
  arrivals: number;
  departures: number;
  served: number;
  balked: number;
  revenue: number;
  climbs: number;
  mugsCollected: number;
}

export interface CampusState {
  seed: number;
  rng: number; // PRNG state; all randomness comes from here so runs replay exactly
  clock: Clock;
  cash: number;
  reputation: number; // 0–100
  leases: Record<WingId, boolean>;
  gym: ClimbingWing;
  patrons: Patron[];
  queue: number[]; // patron ids at the café counter, first in line first
  mugStock: number;
  strayMugs: StrayMug[];
  flyers: Flyer[];
  nextId: number;
  stats: Stats;
}
