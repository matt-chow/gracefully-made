// v3 gate 1 concept data: each room as blockout boxes in logical tiles (x → SE, y → SW; z/h in art px, a person ≈ 37).
// n = legend pin. Flat pieces (rugs, mats) have h 0. Walls north (y = 0) and west (x = 0) stand; south/east are cut away.

const B = (n, label, x, y, w, d, h, c, more = {}) => ({ n, label, x, y, w, d, h, c, ...more });
const _ = (x, y, w, d, h, c, more = {}) => ({ x, y, w, d, h, c, ...more });
const chairs = (xs, y, c, d = 0.5) => xs.map((x) => _(x, y, 0.5, d, 12, c));
const plant = (x, y, s = 0.7) => [_(x, y, s, s, 10, '#b5603f'), _(x + 0.05, y + 0.05, s - 0.1, s - 0.1, 14, '#4f7f3a', { z0: 10 })];
const hang = (x, y) => _(x, y, 0.5, 0.5, 8, '#5f8f43', { z0: 46 });
const books = (x, y, w, d, h, z0 = 0) => _(x, y, w, d, h, '#5a3a26', { z0 });

// ── Café, ground floor ── bar stations keep their exact x along the back wall, so recipes, hotkeys and VS still line up
const cafe = {
  id: 'cafe', title: 'Gracefully Made · ground floor', was: '24×16', w: 20, d: 12, wallH: 64,
  sub: 'Espresso bar along the back wall, queue by the door, window booths, a raised sofa nook and stairs up to the lounge.',
  floor: '#9a6844', wall: '#e8d9bb',
  windows: [
    { wall: 'n', a: 1.2, b: 11.2, z0: 30, z1: 52, c: '#2c3a33' }, // chalk menu boards over the bar
    { wall: 'n', a: 12.8, b: 17, z0: 22, z1: 50, c: '#9fc6d8' }, // window over the sink
    { wall: 'n', a: 0, b: 20, z0: 0, z1: 14, c: '#2f5d46' }, // green wainscot
    { wall: 'w', a: 4.6, b: 9.4, z0: 24, z1: 52, c: '#9fc6d8' },
  ],
  doors: [{ face: 's', at: 2.8, w: 1.8, label: '▼ front door' }, { face: 'e', at: 5.2, w: 1.4, label: '▶ side door (patio)' }],
  items: [
    B(1, 'Espresso back bar: every station keeps its x (cups → syrups)', 1, 0.6, 10.6, 1.1, 18, '#e9e4dc'),
    _(4, 0.8, 1.6, 0.7, 14, '#b7bcc4', { z0: 18 }), _(2.6, 0.8, 1, 0.6, 12, '#3d4a44', { z0: 18 }), _(6, 0.8, 1, 0.6, 10, '#b7bcc4', { z0: 18 }),
    _(7.4, 0.8, 0.8, 0.6, 8, '#b87333', { z0: 18 }), _(8.4, 0.7, 1.1, 0.8, 16, '#cfd6da', { z0: 18 }), _(9.7, 0.8, 1, 0.5, 12, '#8b3a2b', { z0: 18 }),
    B(2, 'Front counter: register, pickup, recipe book, tablet', 1, 4, 7.6, 0.9, 18, '#2f5d46'),
    _(1, 4, 7.6, 0.9, 2, '#e9e4dc', { z0: 18 }),
    B(3, 'Pastry case (glass) closes the counter run', 8.6, 4, 3, 0.9, 24, '#cfe3e6', { op: 0.9 }),
    _(8.8, 4.2, 2.6, 0.5, 6, '#e0a35a', { z0: 10 }),
    B(4, 'Wash-up: sink and dish return', 12.8, 0.6, 4.4, 1.1, 18, '#cfd6da'),
    B(5, 'Queue lane, roped, straight from the door', 1.2, 5.4, 2.6, 5.4, 0, '#c9a24a'),
    _(3.9, 5.6, 0.2, 0.2, 18, '#c9a24a'), _(3.9, 8.2, 0.2, 0.2, 18, '#c9a24a'),
    B(6, 'Planter partition: queue vs. seating', 4.6, 5.6, 0.5, 3.6, 16, '#7a4a2c'), _(4.6, 5.6, 0.5, 3.6, 8, '#4f7f3a', { z0: 16 }),
    B(7, 'Bean & mug retail shelf (browse while you wait)', 0.05, 5.2, 0.5, 3.6, 46, '#6d4529'),
    B(8, 'Bistro tables on a rug (player furniture zone)', 6, 5.8, 7.4, 3.2, 0, '#b5603f'),
    _(6.8, 6.6, 1, 1, 14, '#6d4529'), ...chairs([6.2, 8], 6.85, '#4a2f20'),
    _(10.4, 6.4, 1, 1, 14, '#6d4529'), ...chairs([9.8, 11.6], 6.65, '#4a2f20'),
    B(9, 'Window booths ×3 along the street window', 5.6, 9.8, 2.4, 1.9, 0, '#7a3b3b'),
    ...[5.6, 8.6, 11.6].flatMap((x) => [_(x, 9.8, 0.6, 1.8, 20, '#7a3b3b'), _(x + 0.75, 10.1, 0.9, 1.2, 14, '#6d4529'), _(x + 1.8, 9.8, 0.6, 1.8, 20, '#7a3b3b')]),
    B(10, 'Raised sofa nook: two sofas, coffee tables, floor lamp', 14.6, 6.6, 5.2, 5.2, 6, '#8a5a3c'),
    _(15, 7.2, 4.4, 3.4, 0, '#b0453a', { z0: 6 }),
    _(15.2, 7, 2, 0.9, 16, '#7a4a6a', { z0: 6 }), _(17.8, 7, 2, 0.9, 16, '#7a4a6a', { z0: 6 }),
    _(15.4, 8.6, 1.4, 0.7, 9, '#6d4529', { z0: 6 }), _(18, 8.6, 1.4, 0.7, 9, '#6d4529', { z0: 6 }), _(19.1, 10.6, 0.5, 0.5, 40, '#e8c46a', { z0: 6 }),
    B(11, 'Stairs up to the lounge', 18, 0.3, 1.8, 2.8, 0, '#6d4529'),
    ...[0, 1, 2, 3, 4, 5].map((i) => _(18, 0.3 + i * 0.45, 1.8, 0.45, 60 - i * 10, '#7a5034')),
    B(12, 'Pendant lamps and hanging pothos over the bar', 5, 2.6, 0.5, 0.5, 6, '#e8c46a', { z0: 56 }),
    _(8.4, 2.6, 0.5, 0.5, 6, '#e8c46a', { z0: 56 }), _(2, 2.6, 0.5, 0.5, 6, '#e8c46a', { z0: 56 }),
    hang(7, 9.6), hang(10, 9.6), hang(13, 9.6),
    ...plant(19, 3.6, 0.9), ...plant(13.5, 5.2), ...plant(0.6, 9.4),
    _(1, 11, 1, 0.6, 0, '#7a4a2c'), // door mat
  ],
  people: [{ x: 2.4, y: 3.2, c: '#2f5d46' }, { x: 6.6, y: 2.6, c: '#2f5d46' }, { x: 2.4, y: 6.2, c: '#c46a4a' }, { x: 2.4, y: 7.2, c: '#5a6fa0' },
    { x: 16.4, y: 8.1, c: '#d9a441', sit: true }, { x: 9.6, y: 10.6, c: '#8a6aa8', sit: true }],
  palette: ['#9a6844', '#e8d9bb', '#2f5d46', '#e9e4dc', '#c9a24a', '#7a3b3b', '#7a4a6a', '#b5603f'],
  notes: ['Room shrinks 24×16 → 20×12: the bar keeps every station x, so', 'recipes, hotkeys, staff jobs and Barista VS don\'t move.', 'Flow: door → queue lane → register → pickup → seats or out.',
    'Booths and the nook are fixed seating; the bistro rug is where', 'players place and rotate furniture. Displaced pieces go to storage.'],
};

// ── Café, upstairs lounge (2nd floor) ── replaces the bare staff floor; staff keep a corner to rest in
const cafeUp = {
  id: 'cafe-up', title: 'Gracefully Made · upstairs lounge', was: '24×16 staff room', w: 14, d: 10, wallH: 60,
  sub: 'Quiet overflow seating under the mansard: a window seat, a long table, vinyl, and a staff corner behind the shelves.',
  floor: '#8a5a3c', wall: '#d8c3a0',
  windows: [{ wall: 'n', a: 1.4, b: 3.2, z0: 18, z1: 48 }, { wall: 'n', a: 4.2, b: 6, z0: 18, z1: 48 }, { wall: 'w', a: 2.6, b: 4.4, z0: 18, z1: 48 }, { wall: 'n', a: 0, b: 14, z0: 0, z1: 12, c: '#6d4529' }],
  doors: [{ face: 'n', at: 12.4, w: 1.8, label: '' }],
  items: [
    B(1, 'Stairs down to the café', 11.5, 0.3, 1.8, 2.6, 0, '#6d4529'), ...[0, 1, 2, 3, 4].map((i) => _(11.5, 0.3 + i * 0.5, 1.8, 0.5, 8 + i * 2, '#7a5034')),
    _(11.2, 2.9, 2.4, 0.15, 16, '#4a2f20'),
    B(2, 'Dormer window seat with cushions', 0.9, 0.3, 5.6, 0.9, 10, '#6d4529'), _(1, 0.35, 5.4, 0.8, 3, '#c97b5a', { z0: 10 }),
    B(3, 'Long communal table (6 seats)', 2.4, 3.4, 4.6, 1.1, 14, '#7a5034'), ...chairs([2.6, 3.8, 5, 6.2], 2.75, '#4a2f20'), ...chairs([2.6, 3.8, 5, 6.2], 4.6, '#4a2f20'),
    B(4, 'Reading corner: sofa, armchairs, rug, lamp', 0.8, 6.2, 5, 3.2, 0, '#7a3b3b'), _(1.2, 8.4, 2.4, 0.9, 16, '#2f5d46'), _(4.3, 6.6, 0.9, 0.9, 16, '#2f5d46'), _(1.6, 7, 1.2, 0.7, 9, '#6d4529'), _(0.5, 6.1, 0.5, 0.5, 40, '#e8c46a'),
    B(5, 'Record player and vinyl crates', 0.05, 4.6, 0.6, 1.2, 18, '#6d4529'), _(0.1, 4.7, 0.5, 0.6, 3, '#222', { z0: 18 }),
    B(6, 'Bookshelf partition hides the staff corner', 8, 4.2, 0.5, 4.4, 40, '#6d4529'), books(8.02, 4.3, 0.46, 4.2, 30, 6),
    B(7, 'Staff corner: two sofas, vending, coffee table (off-duty staff rest here)', 9, 5, 4.6, 4.6, 0, '#4a5a7a'),
    _(9.3, 8.4, 2, 0.9, 16, '#7a4a6a'), _(11.8, 8.4, 1.6, 0.9, 16, '#7a4a6a'), _(10.2, 6.8, 1.4, 0.7, 9, '#6d4529'), _(12.6, 5.2, 1, 0.7, 40, '#8b3a2b'),
    ...plant(7.2, 0.4, 0.8), ...plant(6.4, 8.8), hang(3, 6), hang(5, 2.2),
  ],
  people: [{ x: 3.2, y: 2.4, c: '#5a6fa0', sit: true }, { x: 2.2, y: 9, c: '#c46a4a', sit: true }, { x: 10.4, y: 9.3, c: '#2f5d46', sit: true }],
  palette: ['#8a5a3c', '#d8c3a0', '#2f5d46', '#7a3b3b', '#7a4a6a', '#c97b5a', '#e8c46a'],
  notes: ['Seats count toward café seating when the upstairs is bought.', 'Staff rest stays (today\'s WIP sofas move into the corner).',
    'Storage (3rd floor) stays as the uncommitted WIP has it.'],
};

// ── Library ──
const library = {
  id: 'library', title: 'Library (community partnership)', was: '24×16', w: 16, d: 10, wallH: 72,
  sub: 'Dark academia: shelves to the ceiling, a fire, a long study table, window alcoves and a locked archive behind an arch.',
  floor: '#5a3a26', wall: '#2f4a3a',
  windows: [{ wall: 'w', a: 3.4, b: 5.2, z0: 20, z1: 60, c: '#8fb0b8' }, { wall: 'n', a: 0, b: 16, z0: 0, z1: 16, c: '#4a2f20' }],
  doors: [{ face: 's', at: 9.2, w: 1.8, label: '▼ door' }],
  items: [
    B(1, 'Shelves to the ceiling with a rolling ladder', 0.6, 0.05, 3.4, 0.6, 66, '#4a2f20'), books(0.62, 0.1, 3.36, 0.5, 52, 8),
    _(6.4, 0.05, 3.4, 0.6, 66, '#4a2f20'), books(6.42, 0.1, 3.36, 0.5, 52, 8), _(8.8, 0.65, 0.5, 0.2, 60, '#8a6a3a'),
    B(2, 'Fireplace with a chesterfield and two wingbacks', 4.2, 0.1, 2, 0.6, 46, '#8a7a6a'), _(4.6, 0.5, 1.2, 0.2, 14, '#e07a3a'),
    _(3.8, 1.8, 0.9, 0.9, 18, '#7a2a2a'), _(5.8, 1.8, 0.9, 0.9, 18, '#7a2a2a'), _(4, 3.2, 2.4, 0.9, 16, '#5a1e1e'), _(3.2, 1.2, 4, 3, 0, '#7a3b3b'),
    B(3, 'West wall stacks + community request board', 0.05, 0.7, 0.6, 2.6, 66, '#4a2f20'), books(0.07, 0.75, 0.5, 2.5, 52, 8), _(0.05, 5.6, 0.1, 1.4, 22, '#c9a77a', { z0: 24 }),
    B(4, 'Long study table, green banker\'s lamps (free study)', 1.6, 5.2, 5, 1.2, 14, '#6d4529'), ...chairs([1.8, 3, 4.2, 5.4], 4.6, '#3a2418'), ...chairs([1.8, 3, 4.2, 5.4], 6.5, '#3a2418'),
    _(2.4, 5.5, 0.4, 0.4, 10, '#2f6b3a', { z0: 14 }), _(4.8, 5.5, 0.4, 0.4, 10, '#2f6b3a', { z0: 14 }),
    B(5, 'Circulation desk: requests, returns, collections', 9.6, 5.8, 3.2, 1, 18, '#4a2f20'), _(10.2, 5.9, 0.4, 0.4, 12, '#c9a24a', { z0: 18 }),
    B(6, 'Book drop and returns cart', 8.2, 7.8, 0.9, 0.6, 16, '#8a6a3a'),
    B(7, 'Archive behind an arch (unlocks with Culture rep)', 10.2, 0.2, 5.6, 3.2, 0, '#3a2a20'),
    _(10, 0, 0.25, 3.6, 40, '#2f4a3a'), _(10, 3.4, 2.2, 0.25, 40, '#2f4a3a'), _(13.6, 3.4, 2.4, 0.25, 40, '#2f4a3a'), _(12.2, 3.4, 1.4, 0.25, 6, '#2f4a3a', { z0: 34 }),
    _(10.6, 0.2, 5, 0.6, 44, '#4a2f20'), _(10.6, 1.6, 3.6, 0.6, 32, '#6d4529'), _(14.8, 1.4, 0.9, 1.2, 22, '#8a7a5a'),
    B(8, 'Reading alcoves ×2 by the windows, brass lamps', 14, 4.4, 2, 2, 0, '#7a3b3b'),
    _(13.8, 4.2, 2.2, 0.3, 22, '#4a2f20'), _(13.8, 6.8, 2.2, 0.3, 22, '#4a2f20'), _(13.8, 9.4, 2.2, 0.3, 16, '#4a2f20'),
    _(14.6, 4.9, 0.9, 0.9, 18, '#7a2a2a'), _(14.6, 7.5, 0.9, 0.9, 18, '#7a2a2a'), _(14.2, 5.9, 0.3, 0.3, 36, '#c9a24a'), _(14.2, 8.5, 0.3, 0.3, 36, '#c9a24a'),
    B(9, 'Card catalogue and globe', 0.3, 7.8, 1.2, 0.6, 22, '#6d4529'), _(2, 8.6, 0.6, 0.6, 20, '#5a7a8a'),
    ...plant(12.8, 8.8, 0.8), ...plant(7.2, 3.8),
  ],
  people: [{ x: 11.2, y: 5.2, c: '#4a2f20' }, { x: 3, y: 4.4, c: '#5a6fa0', sit: true }, { x: 5.6, y: 6.7, c: '#c46a4a', sit: true }, { x: 15, y: 5.8, c: '#8a6aa8', sit: true }, { x: 9.4, y: 8.8, c: '#2f5d46' }],
  palette: ['#5a3a26', '#2f4a3a', '#4a2f20', '#7a2a2a', '#c9a24a', '#2f6b3a', '#c9a77a'],
  notes: ['Loop: a visitor asks for a book → fetch it from a shelf → desk.', 'Returns pile up in the drop → shelve them by colour band.',
    'Complete a collection (3–5 books) → Culture rep + a community gift.', 'Study table and alcoves are free for players (sit, read, study).'],
};

// ── Game Night ──
const gamenight = {
  id: 'gamenight', title: 'Game Night', was: '24×16', w: 16, d: 10, wallH: 60,
  sub: 'A wall of colourful boxes, private booths, two communal tables and a rental/snack counter by the door.',
  floor: '#c99a62', wall: '#d9824f',
  windows: [{ wall: 'n', a: 0, b: 16, z0: 0, z1: 12, c: '#8a5a3c' }, { wall: 'n', a: 9.4, b: 11.2, z0: 24, z1: 48, c: '#2c3a33' }],
  doors: [{ face: 's', at: 7.4, w: 1.8, label: '▼ door' }],
  items: [
    B(1, 'Game library wall: colour-sorted boxes', 3.6, 0.05, 5.6, 0.6, 52, '#7a4a2c'),
    ...[0, 1, 2, 3].map((r) => _(3.65, 0.1, 5.5, 0.5, 8, ['#d9534f', '#e2b84a', '#4f9c8f', '#5a6fa0'][r], { z0: 6 + r * 11 })),
    B(2, 'Private booths ×3 with curtains (seat groups)', 0.3, 0.4, 3, 2.6, 0, '#5a3420'),
    ...[0.4, 3.4, 6.4].flatMap((y) => [_(0.1, y - 0.1, 3.3, 0.15, 30, '#8a5a3c'), _(0.4, y, 2.8, 0.6, 18, '#4f9c8f'), _(0.6, y + 0.8, 2.4, 1.1, 14, '#6d4529'), _(0.4, y + 2.1, 2.8, 0.6, 18, '#4f9c8f')]),
    _(0.1, 9.2, 3.3, 0.15, 30, '#8a5a3c'),
    B(3, 'Communal tables ×2 on round rugs (6 seats each)', 4.6, 3.4, 4.4, 1.2, 14, '#8a5a3c'),
    _(4.2, 2.6, 5.2, 2.8, 0, '#4f9c8f'), _(4.2, 6, 5.2, 2.8, 0, '#d9534f'), _(4.6, 6.8, 4.4, 1.2, 14, '#8a5a3c'),
    ...chairs([4.8, 6.4, 8], 2.8, '#e2b84a'), ...chairs([4.8, 6.4, 8], 4.7, '#e2b84a'), ...chairs([4.8, 6.4, 8], 6.2, '#e2b84a'), ...chairs([4.8, 6.4, 8], 8.1, '#e2b84a'),
    _(5.6, 3.6, 0.8, 0.8, 3, '#f0e0b0', { z0: 14 }), _(7, 7, 1, 0.8, 3, '#f0e0b0', { z0: 14 }),
    B(4, 'Rental & snack counter (recommend, rent, serve)', 11, 5.8, 4.6, 0.9, 18, '#5a3420'), _(11, 5.8, 4.6, 0.9, 2, '#e2b84a', { z0: 18 }),
    _(15.1, 3.6, 0.8, 0.9, 40, '#cfd6da'), _(11.4, 5.9, 0.8, 0.6, 10, '#d9534f', { z0: 18 }),
    B(5, 'Arcade corner (BoredGames cabinets, free play)', 11.6, 0.3, 3.8, 0.8, 40, '#3a3a6a'),
    ...[11.7, 13, 14.3].map((x) => _(x, 0.4, 1, 0.6, 12, '#55e0d0', { z0: 28 })),
    B(6, 'Leaderboard chalkboard + pennants', 9.6, 0.05, 1.4, 0.1, 18, '#2c3a33', { z0: 26 }),
    B(7, 'Beanbag pit for big group games', 11.2, 7.6, 4.4, 2.2, 0, '#e2b84a'), _(11.6, 8, 0.9, 0.9, 10, '#d9534f'), _(13, 8.6, 0.9, 0.9, 10, '#4f9c8f'), _(14.4, 8, 0.9, 0.9, 10, '#5a6fa0'),
    ...plant(9.4, 0.5), ...plant(15.2, 2.2, 0.6), hang(10, 5), hang(3.8, 5.2),
  ],
  people: [{ x: 13, y: 5.2, c: '#5a3420' }, { x: 1.8, y: 1.5, c: '#c46a4a', sit: true }, { x: 5.2, y: 2.6, c: '#5a6fa0', sit: true }, { x: 7.6, y: 5.0, c: '#8a6aa8', sit: true }, { x: 12, y: 1.6, c: '#2f5d46' }],
  palette: ['#c99a62', '#d9824f', '#4f9c8f', '#e2b84a', '#d9534f', '#5a6fa0', '#3a3a6a'],
  notes: ['Loop: a group arrives → seat them (booth or table) → recommend', 'a game from the wall → they rent it → bring snacks → tidy up.',
    'Arcade cabinets launch BoredGames titles one at a time, free.', 'Entertainment rep unlocks more boxes and table cloths.'],
};

// ── Study lounge ──
const lounge = {
  id: 'lounge', title: 'Study Lounge', was: '24×16', w: 16, d: 10, wallH: 64,
  sub: 'Glass-and-oak study pods on the back wall, a snack conveyor in front of them, a shared desk and a nap corner.',
  floor: '#b49a7a', wall: '#8aa3b5',
  windows: [{ wall: 'w', a: 1, b: 3.4, z0: 18, z1: 54, c: '#2a3160' }, { wall: 'n', a: 0, b: 16, z0: 0, z1: 10, c: '#6d5440' }, { wall: 'n', a: 7, b: 8.4, z0: 50, z1: 60, c: '#f2c230' }],
  doors: [{ face: 's', at: 3.4, w: 1.8, label: '▼ door' }],
  items: [
    B(1, 'Study pods ×4 (glass + oak, desk, monitor, lamp)', 0.8, 0.2, 3.2, 2.4, 0, '#cfe3e6'),
    ...[0.8, 4.4, 8.8, 12.4].flatMap((x) => [_(x, 0.2, 3.2, 2.4, 4, '#8a6a4a'), _(x + 0.2, 0.3, 2.8, 0.8, 14, '#c9a77a'), _(x + 1.2, 0.4, 0.9, 0.15, 12, '#2a3160', { z0: 14 }), _(x, 0.2, 0.15, 2.4, 44, '#8a6a4a'), _(x, 2.45, 3.2, 0.15, 44, '#cfe3e6', { op: 0.55 }), _(x + 3.05, 0.2, 0.15, 2.4, 44, '#cfe3e6', { op: 0.55 })]),
    B(2, 'Snack conveyor (automation upgrade) along the pods', 0.8, 3, 14.8, 0.5, 10, '#9aa4ad'),
    B(3, 'Kitchenette: kettle, snacks, vending', 0.05, 4, 0.8, 3, 22, '#e9e4dc'), _(0.05, 4.2, 0.8, 1, 40, '#8b3a2b'),
    B(4, 'Shared desk: monitors, lamps (free study)', 4.6, 5, 6.4, 1.2, 14, '#c9a77a'), ...[5, 6.6, 8.2, 9.8].map((x) => _(x, 5.1, 0.8, 0.15, 10, '#2a3160', { z0: 14 })),
    ...chairs([5, 6.6, 8.2, 9.8], 6.4, '#3d4a44'),
    B(5, 'Pomodoro wall timer (shared or personal)', 7, 0.05, 1.4, 0.1, 10, '#f2c230', { z0: 50 }),
    B(6, 'Nap corner: low sofa, beanbags, dimmable lamp', 11.6, 6.6, 4, 3, 0, '#4a5a7a'), _(12, 8.8, 2.4, 0.9, 12, '#7a4a6a'), _(12.4, 7, 0.9, 0.9, 10, '#c97b5a'), _(14.4, 7.2, 0.9, 0.9, 10, '#4f9c8f'), _(15, 9, 0.4, 0.4, 30, '#e8c46a'),
    B(7, 'Front desk: rent a pod, buy refreshments', 1.6, 7.4, 2.6, 0.9, 18, '#8a6a4a'),
    ...plant(4.3, 3.7, 0.6), ...plant(10.6, 8.8), ...plant(0.4, 8.6), hang(2.2, 5), hang(13, 4.6),
  ],
  people: [{ x: 2.4, y: 1.3, c: '#5a6fa0', sit: true }, { x: 10.4, y: 1.3, c: '#c46a4a', sit: true }, { x: 7, y: 6.9, c: '#8a6aa8', sit: true }, { x: 2.8, y: 8.8, c: '#2f5d46' }, { x: 13, y: 8.5, c: '#d9a441', sit: true }],
  palette: ['#b49a7a', '#8aa3b5', '#cfe3e6', '#8a6a4a', '#c9a77a', '#2a3160', '#f2c230'],
  notes: ['Loop: students rent pods at the desk → they order snacks →', 'you carry them (or the conveyor does, once upgraded) → pods pay.',
    'Pomodoro: one shared timer on the wall, or a personal one.', 'Ambient study mode: sit at the desk, HUD fades, rain + lo-fi.'],
};

// ── Climbing gym ── the one room allowed to stay big: lead/belay walls on both side walls, a bouldering block in the middle
const holds = (wall, a, b, z0, z1, n, seed) => Array.from({ length: n }, (_, i) => { const t = a + ((i * 37 + seed) % 97) / 97 * (b - a), z = z0 + ((i * 53 + seed * 7) % 89) / 89 * (z1 - z0); return { wall, a: t, b: t + 0.22, z0: z, z1: z + 4, c: ['#d9534f', '#f2c230', '#4f9c8f', '#8a6aa8', '#e07a3a'][i % 5] }; });
const ropes = (wall, at) => at.flatMap((t) => [{ wall, a: t, b: t + 0.06, z0: 0, z1: 150, c: '#f0ead8' }, ...[30, 60, 90, 120].map((z) => ({ wall, a: t - 0.05, b: t + 0.11, z0: z, z1: z + 5, c: '#9aa4ad' }))]);
// holds on the block's two visible faces (south y = 10.5, east x = 15.5), drawn as tiny raised boxes
const blockHolds = Array.from({ length: 34 }, (__, i) => { const z = 6 + ((i * 53) % 89) / 89 * 52, c = ['#d9534f', '#f2c230', '#4f9c8f', '#8a6aa8', '#e07a3a'][i % 5];
  return i % 2 ? _(9.1 + ((i * 37) % 97) / 97 * 6.1, 10.5, 0.22, 0.08, 4, c, { z0: z }) : _(15.5, 5.6 + ((i * 41) % 97) / 97 * 4.6, 0.08, 0.22, 4, c, { z0: z }); });
const gym = {
  id: 'gym', title: 'Climbing Gym', was: '24×16', w: 26, d: 18, wallH: 150,
  sub: 'Lead and belay routes up both tall side walls, a freestanding bouldering block in the middle ringed by mats, reception by the door.',
  floor: '#8c8f93', wall: '#c9c2b6',
  windows: [{ wall: 'n', a: 0.4, b: 18, z0: 6, z1: 146, c: '#d8cfbf' }, { wall: 'w', a: 0.4, b: 12, z0: 6, z1: 146, c: '#b9b0a2' },
    ...holds('n', 0.6, 17.6, 10, 140, 90, 3), ...holds('w', 0.6, 11.6, 10, 140, 64, 11),
    ...ropes('n', [2.4, 5.4, 8.4, 11.4, 14.4]), ...ropes('w', [2.4, 5.4, 8.4]),
    { wall: 'w', a: 13, b: 16.4, z0: 40, z1: 52, c: '#6d4529' }, // hangboard
    { wall: 'n', a: 19.4, b: 23.4, z0: 70, z1: 110, c: '#9fc6d8' }], // clerestory window over the lockers
  doors: [{ face: 's', at: 19.4, w: 2, label: '▼ door' }],
  items: [
    B(1, 'Lead & belay wall (back): 5 rope lines, top-out at 140 px', 0.4, 0.3, 17.6, 1.8, 0, '#3d4a6a'),
    B(2, 'Lead & belay wall (side): 3 rope lines', 0.3, 2.1, 1.8, 10, 0, '#3d4a6a'),
    B(3, 'Bouldering block: freestanding, climbable on every face', 9, 5.6, 6.5, 4.9, 64, '#d8cfbf'),
    _(7.4, 6.6, 1.6, 3.2, 40, '#cbbfa8'), // lower slab wing
    _(10, 6.2, 4.4, 3.6, 3, '#e8dfcf', { z0: 64 }), // top-out deck
    ...blockHolds,
    _(6.2, 4.2, 11, 7.8, 5, '#2f3a5a'), B(4, 'Crash mats ringing the block (soft falls, no injuries)', 6.2, 10.8, 11, 1.2, 0, '#2f3a5a', { z0: 5 }),
    B(5, 'Route-setting table + hold bins (hold-selection puzzle)', 19, 5.4, 2.6, 1.2, 16, '#8a6a4a'),
    _(19.2, 5.5, 0.6, 0.6, 6, '#d9534f', { z0: 16 }), _(20, 5.5, 0.6, 0.6, 6, '#f2c230', { z0: 16 }), _(20.8, 5.5, 0.6, 0.6, 6, '#4f9c8f', { z0: 16 }),
    B(6, 'Lockers + rental shoe wall', 18.8, 0.1, 6.8, 0.8, 44, '#4f7f9c'),
    B(7, 'Reception: check-in, day passes, rentals', 21.6, 12.4, 4, 1, 18, '#5d6670'), _(21.6, 12.4, 1, 3.4, 18, '#5d6670'), _(22, 12.6, 0.4, 0.4, 8, '#f2c230', { z0: 18 }),
    B(8, 'Training corner: hangboard, campus rungs, benches', 0.4, 12.6, 4.6, 5, 0, '#2c2c34'), _(1.6, 13.4, 2.6, 0.7, 12, '#6d4529'), _(1.6, 15.6, 2.6, 0.6, 10, '#3d4a44'),
    B(9, 'Glass rail + viewing lounge (sofas, juice cart)', 7, 14, 10, 3.6, 0, '#7a4a2c'), _(7, 13.6, 10, 0.15, 16, '#cfe3e6', { op: 0.6 }),
    _(7.6, 14.8, 2.4, 0.9, 16, '#4f7f9c'), _(11, 14.8, 2.4, 0.9, 16, '#4f7f9c'), _(14.2, 14.8, 2.2, 0.9, 16, '#4f7f9c'), _(9.6, 16.4, 1.4, 0.7, 9, '#6d4529'), _(16.4, 16.6, 0.8, 0.6, 18, '#e2b84a'),
    B(10, 'Chalk bucket + water station', 19, 2.2, 1.2, 0.7, 24, '#cfd6da'),
    ...plant(5.6, 16.6, 0.9), ...plant(17.6, 13.2, 0.8), ...plant(25, 8.4, 0.9), hang(20, 9), hang(4, 9),
  ],
  people: [
    { x: 5.4, y: 0.25, z: 70, c: '#d9534f' }, { x: 11.4, y: 0.25, z: 105, c: '#4f9c8f' }, { x: 0.25, y: 5.4, z: 55, c: '#8a6aa8' }, // on lead
    { x: 5.5, y: 2.4, c: '#f2c230' }, { x: 11.5, y: 2.4, c: '#5a6fa0' }, { x: 2.4, y: 5.6, c: '#e07a3a' }, // belayers
    { x: 12, y: 10.75, z: 22, c: '#c46a4a' }, { x: 15.75, y: 7.4, z: 34, c: '#2f5d46' }, { x: 12.4, y: 8, z: 67, c: '#d9a441' }, // bouldering, one topped out
    { x: 10.4, y: 11.4, c: '#5a6fa0' }, { x: 23, y: 11.8, c: '#5d6670' }, { x: 8.6, y: 15.3, c: '#8a6aa8', sit: true }, { x: 20.2, y: 4.6, c: '#2f5d46' },
  ],
  palette: ['#8c8f93', '#c9c2b6', '#3d4a6a', '#2f3a5a', '#f2c230', '#d9534f', '#4f9c8f', '#4f7f9c'],
  notes: ['Loop: check climbers in → rent shoes → they boulder or tie in', 'to lead with a belay partner → buy passes and challenges.',
    'Puzzle: pick holds from the bins to set a route on the block;', 'your routes stay up for NPCs and friends. Falls land on soft',
    'mats: no injuries. Recreation rep unlocks wall colours and a 2nd block.'],
};

// ── Florist ── (new interior; the street building had no room before)
const florist = {
  id: 'florist', title: 'Florist', was: 'no interior', w: 14, d: 10, wallH: 60,
  sub: 'Buckets three deep, a bouquet bench, a register by the door, and a glass greenhouse along the back.',
  floor: '#c4b59a', wall: '#e9dcc4',
  windows: [{ wall: 'n', a: 0, b: 14, z0: 4, z1: 58, c: '#bcd8c8' }, { wall: 'w', a: 0, b: 3.4, z0: 4, z1: 58, c: '#bcd8c8' }, { wall: 'w', a: 3.4, b: 10, z0: 0, z1: 12, c: '#6c8e4e' }],
  doors: [{ face: 's', at: 7.2, w: 1.8, label: '▼ door' }],
  items: [
    B(1, 'Greenhouse: raised grow beds (plants never wilt)', 0.6, 0.5, 5.4, 1.3, 10, '#6d4529'), _(0.7, 0.6, 5.2, 1.1, 10, '#5f8f43', { z0: 10 }),
    _(7.6, 0.5, 5.6, 1.3, 10, '#6d4529'), _(7.7, 0.6, 5.4, 1.1, 10, '#d97a9a', { z0: 10 }),
    _(0.6, 2.2, 5.4, 0.8, 16, '#8a6a4a'), _(0.7, 2.3, 5.2, 0.6, 8, '#e2b84a', { z0: 16 }),
    B(2, 'Glass partition with a doorway', 0, 3.4, 5.8, 0.15, 44, '#bcd8c8', { op: 0.6 }), _(7.6, 3.4, 6.4, 0.15, 44, '#bcd8c8', { op: 0.6 }), _(5.8, 3.4, 1.8, 0.15, 6, '#6c8e4e', { z0: 38 }),
    B(3, 'Bucket tiers along the wall, three deep', 0.1, 4, 1.8, 5.6, 0, '#6c8e4e'),
    ...[0, 1, 2].flatMap((t) => [4.2, 5.2, 6.2, 7.2, 8.2].map((y, i) => _(0.2 + t * 0.6, y, 0.5, 0.8, 8 + (2 - t) * 8, ['#d9534f', '#f2c230', '#d97a9a', '#8a6aa8', '#f0f0e0'][(i + t) % 5]))),
    B(4, 'Round display table with potted plants', 4.4, 5.2, 2.2, 2.2, 14, '#8a6a4a'), ...plant(4.6, 5.4, 0.6), ...plant(5.6, 6.3, 0.6),
    B(5, 'Bouquet bench: wrap, ribbon, cards', 8.4, 4, 4, 0.9, 18, '#6d4529'), _(8.6, 4.1, 0.5, 0.6, 6, '#d97a9a', { z0: 18 }), _(10.6, 4.1, 1, 0.6, 4, '#f0e0b0', { z0: 18 }),
    B(6, 'Register counter by the door', 9.6, 7.4, 3, 0.9, 18, '#6c8e4e'), _(10, 7.5, 0.6, 0.6, 8, '#c9a24a', { z0: 18 }),
    B(7, 'Hanging baskets from the beams', 3, 4.4, 0.5, 0.5, 8, '#5f8f43', { z0: 44 }), hang(6.6, 4.6), hang(9, 6.2), hang(12.6, 5.8), hang(2.4, 7.4),
    B(8, 'Pot and planter shelves', 12.9, 5.4, 1, 1.8, 36, '#8a6a4a'),
    ...plant(12.8, 8.6, 0.8), ...plant(2.4, 9, 0.6), ...plant(3.2, 9, 0.6),
  ],
  people: [{ x: 10.4, y: 3.3, c: '#6c8e4e' }, { x: 11, y: 8.9, c: '#c46a4a' }, { x: 3, y: 1.9, c: '#d9a441' }, { x: 6.4, y: 8.2, c: '#5a6fa0' }],
  palette: ['#c4b59a', '#e9dcc4', '#6c8e4e', '#d97a9a', '#f2c230', '#8a6aa8', '#bcd8c8'],
  notes: ['Loop: grow or buy stems → build a bouquet at the bench from a', 'request card → sell at the register; potted plants sell as-is.',
    'Free mode: design any bouquet, or garden in the greenhouse.', 'Beautification rep unlocks pots, ribbons and planters town-wide.'],
};

export const ROOMS = [cafe, cafeUp, library, gamenight, lounge, gym, florist];
