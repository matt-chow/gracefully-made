// Interactive harness: `npm run campus [-- --seed N]`, or pipe commands in (`echo "sim-day" | npm run campus`).
import { createInterface } from 'node:readline';
import { LEASES, canLease } from './contractor.ts';
import { NODES } from './graph.ts';
import { advanceMinutes, cleanGym, clockLabel, collectMugs, invariants, leaseWing, newCampus, postFlyer, resetRoutes, restockGymRentals } from './simulation.ts';
import { PATRON_STATES, WING_IDS, type CampusState } from './types.ts';

const seedArg = process.argv.indexOf('--seed');
let s: CampusState = newCampus(seedArg > 0 ? Number(process.argv[seedArg + 1]) || 1 : 1);

function status(s: CampusState) {
  const states = PATRON_STATES.map((st) => `${st} ${s.patrons.filter((p) => p.state === st).length}`).join(' · ');
  const g = s.gym, lines = [
    `${clockLabel(s)}   cash $${s.cash.toFixed(2)}   reputation ${s.reputation.toFixed(1)}`,
    `patrons ${s.patrons.length}: ${states}   queue ${s.queue.length}`,
    `leases: ${WING_IDS.map((w) => `${w} ${s.leases[w] ? '✓' : canLease(s, w).ok ? `available $${LEASES[w].cash}` : `locked (rep ${LEASES[w].reputation}, $${LEASES[w].cash})`}`).join(' | ')}`,
    `mugs: ${s.mugStock} on the shelf, ${s.strayMugs.length} stray${s.strayMugs.length ? ` (${[...new Set(s.strayMugs.map((m) => NODES[m.at].label))].join(', ')})` : ''}`,
    `flyers: ${s.flyers.map((f) => f.type).join(', ') || 'none'}`,
    `totals: ${s.stats.served} served, ${s.stats.balked} balked, ${s.stats.climbs} climbs, $${s.stats.revenue.toFixed(2)} revenue`,
  ];
  if (g.isUnlocked) lines.push(
    `gym: cleanliness ${g.cleanliness.toFixed(0)} · freshness ${g.setFreshness.toFixed(0)} · passes ${g.activePassCount} · shoes ${g.rentals.shoesAvailable} · chalk ${g.rentals.chalkBagsAvailable}`,
    `walls: ${g.nodes.map((n) => `${n.id}[${n.holdColorTheme}] ${n.occupants.length}/${n.capacity}`).join('  ')}`,
  );
  return lines.join('\n');
}

const HELP = `commands: status | tick <mins> | lease <${WING_IDS.join('|')}> | reset-routes | clean-gym | restock-rentals
          post-flyer <bouldering_comp|boardgame_night|exam_fuel> | collect-mugs | sim-day | new [seed] | help | quit`;

export function run(line: string): string {
  const [cmd, arg] = line.trim().split(/\s+/);
  const r = (x: { msg: string }) => x.msg;
  switch (cmd) {
    case undefined: case '': return '';
    case 'status': return status(s);
    case 'tick': {
      const n = Number(arg);
      if (!Number.isInteger(n) || n < 1 || n > 60 * 24 * 30) return 'usage: tick <minutes 1–43200>';
      advanceMinutes(s, n);
      const bad = invariants(s);
      return `+${n} min → ${clockLabel(s)}${bad.length ? `\nINVARIANT BROKEN: ${bad.join('; ')}` : ''}`;
    }
    case 'sim-day': advanceMinutes(s, 1440); return status(s);
    case 'lease': return r(leaseWing(s, arg ?? ''));
    case 'reset-routes': return r(resetRoutes(s));
    case 'clean-gym': return r(cleanGym(s));
    case 'restock-rentals': return r(restockGymRentals(s));
    case 'post-flyer': return r(postFlyer(s, arg ?? ''));
    case 'collect-mugs': return r(collectMugs(s));
    case 'new': s = newCampus(Number(arg) || 1); return `new campus, seed ${s.seed}`;
    case 'help': return HELP;
    default: return `unknown command "${cmd}"\n${HELP}`;
  }
}

if (import.meta.main) {
  const rl = createInterface({ input: process.stdin, output: process.stdout, prompt: 'campus> ', terminal: process.stdin.isTTY });
  console.log(`${HELP}\n\n${status(s)}`);
  rl.prompt();
  rl.on('line', (line) => {
    if (/^(quit|exit)$/.test(line.trim())) return rl.close();
    const out = run(line);
    if (out) console.log(out);
    rl.prompt();
  });
}
