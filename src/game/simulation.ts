export type Part = 'coil' | 'plug';
export type Car = { inspected: boolean; scanned: boolean; swapped: boolean; repaired: boolean; verified: boolean; checked: boolean; fitStep: number; plugReplaced: boolean };
export type Game = { version: 1; cash: number; minutes: number; ramps: { id: number; car: Car | null; raised: boolean }[]; orders: { part: Part; due: number }[]; inventory: Record<Part, number>; achievements: string[]; log: string[]; notice: string };
export type Action = 'buy' | 'inspect' | 'scan' | 'swap' | 'order-coil' | 'order-plug' | 'fit' | 'fit-plug' | 'check' | 'sell' | 'wait' | 'lift' | 'meter';
export const fitSteps = ['Isolate ignition', 'Disconnect coil connector', 'Remove faulty coil', 'Seat replacement coil', 'Reconnect & restore ignition'];
export function newGame(): Game { return { version: 1, cash: 1500, minutes: 480, ramps: [{ id: 1, car: null, raised: false }], orders: [], inventory: { coil: 0, plug: 0 }, achievements: [], log: ['08:00 · A new chapter. Your workshop is open.'], notice: 'Your first project is waiting on the office computer.' }; }
export function clock(minutes: number) { return `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`; }
export function money(value: number) { return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(value); }
export function act(previous: Game, action: Action): Game {
  const s: Game = structuredClone(previous); const slot = s.ramps[0]; if (!slot) return previous; const car = slot.car;
  let elapsed = 0; let message = ''; const fail = (text: string) => ({ ...previous, notice: text });
  if (action === 'wait') { elapsed = 30; message = 'Waited 30 minutes. Deliveries checked.'; }
  else if (action === 'buy') {
    if (car) return fail('Ramp 01 is occupied. Finish your current project first.');
    if (s.cash < 350) return fail('You need £350 to buy this car.');
    s.cash -= 350; slot.car = { inspected: false, scanned: false, swapped: false, repaired: false, verified: false, checked: false, fitStep: 0, plugReplaced: false }; elapsed = 15; message = 'Briar H1 purchased for £350 and delivered to Ramp 01.';
  } else if (action.startsWith('order-')) {
    const part: Part = action === 'order-coil' ? 'coil' : 'plug'; const price = part === 'coil' ? 45 : 18;
    if (!car) return fail('Buy a project car before ordering parts.');
    if (s.orders.some(o => o.part === part) || s.inventory[part] > 0) return fail('This part is already ordered or on your shelf.');
    if (s.cash < price) return fail('Not enough money for this part.');
    s.cash -= price; s.orders.push({ part, due: s.minutes + 60 }); message = `${part === 'coil' ? 'Ignition coil' : 'Spark plug'} ordered for ${money(price)}. Delivery in 60 game minutes.`;
  } else {
    if (!car) return fail('There is no vehicle on Ramp 01. Visit the computer marketplace.');
    if (action === 'lift') { slot.raised = !slot.raised; elapsed = 2; message = slot.raised ? 'Ramp raised. Vehicle secured; engine work is unavailable until lowered.' : 'Ramp lowered. Engine bay accessible.'; }
    else if (action === 'sell') {
      if (!car.verified || !car.checked) return fail('Complete a clean rescan and road check before selling.');
      s.cash += 950; slot.car = null; slot.raised = false; elapsed = 15; if (!s.achievements.includes('First sale')) s.achievements.push('First sale'); message = 'Briar H1 sold for £950. Another car back on the road.';
    } else {
      if (slot.raised) return fail('Lower the lift before working in the engine bay.');
      if (action === 'inspect') { car.inspected = true; elapsed = 10; message = 'Rough idle confirmed. Wiring looks intact; no obvious external damage.'; }
      if (action === 'scan') {
        elapsed = 5; car.scanned = true;
        if (car.repaired) { car.verified = true; if (!s.achievements.includes('First fix')) s.achievements.push('First fix'); message = 'Fault memory cleared, engine run and rescanned: no active codes. Smooth idle verified.'; }
        else message = car.swapped ? 'P0302 · Cylinder 2 misfire. The fault followed the swapped coil.' : 'P0301 · Cylinder 1 misfire detected. A code identifies a symptom, not the failed part.';
      }
      if (action === 'swap') { if (!car.scanned) return fail('Run a diagnostic scan before comparing coils.'); if (car.repaired || car.fitStep > 0) return fail('The coil test is not available during or after replacement.'); car.swapped = !car.swapped; elapsed = 15; message = car.swapped ? 'Coils 1 and 2 exchanged. Engine restarted: misfire now on cylinder 2. Coil fault confirmed.' : 'Coils returned to original positions. Misfire returns to cylinder 1.'; }
      if (action === 'meter') { elapsed = 10; message = 'Supply and ground checks pass in this simulation. This does not prove a coil is healthy under load.'; }
      if (action === 'fit') {
        if (!car.inspected || !car.scanned) return fail('Inspect and scan the car before replacing a part.');
        if (s.inventory.coil < 1) return fail('No replacement coil on the shelf. Order one and wait for delivery.');
        if (car.repaired) return fail('The replacement coil is already fitted.');
        message = `${fitSteps[car.fitStep] ?? 'Replacement'} complete.`; car.fitStep += 1; elapsed = 5;
        if (car.fitStep === 5) { car.repaired = true; s.inventory.coil -= 1; message = 'New coil fitted in the faulty coil position. Run a fresh scan to verify the repair.'; }
      }
      if (action === 'fit-plug') { if (s.inventory.plug < 1) return fail('No spark plug on the shelf.'); if (car.fitStep > 0 && !car.repaired) return fail('Finish the coil replacement first.'); s.inventory.plug -= 1; car.plugReplaced = true; elapsed = 20; message = car.repaired ? 'Spark plug replaced. No additional fault was found.' : 'Spark plug replaced, but the misfire remains. £18 spent without resolving the fault.'; }
      if (action === 'check') { if (!car.verified) return fail('Verify the repair with a clean rescan first.'); car.checked = true; elapsed = 20; message = 'Road check passed. Smooth running, no returning faults. Ready for sale.'; }
    }
  }
  s.minutes += elapsed;
  const arrived = s.orders.filter(o => o.due <= s.minutes); arrived.forEach(o => { s.inventory[o.part] += 1; }); s.orders = s.orders.filter(o => o.due > s.minutes);
  if (arrived.length) message += ` Delivery arrived: ${arrived.map(o => o.part).join(', ')}.`;
  s.notice = message; s.log = [`Day ${Math.floor(s.minutes / 1440) + 1} ${clock(s.minutes)} · ${message}`, ...s.log].slice(0, 60); return s;
}
export function loadGame(raw: string | null): Game {
  try { const s: unknown = JSON.parse(raw ?? 'null'); if (!s || typeof s !== 'object') return newGame(); const g = s as Game;
    if (g.version !== 1 || !Number.isFinite(g.cash) || g.cash < 0 || !Number.isFinite(g.minutes) || g.minutes < 480 || !Array.isArray(g.ramps) || g.ramps.length !== 1 || !g.ramps[0] || typeof g.ramps[0].raised !== 'boolean' || !Array.isArray(g.orders) || !g.orders.every(o => (o.part === 'coil' || o.part === 'plug') && Number.isFinite(o.due)) || !g.inventory || !Number.isInteger(g.inventory.coil) || !Number.isInteger(g.inventory.plug) || g.inventory.coil < 0 || g.inventory.plug < 0 || !Array.isArray(g.achievements) || !g.achievements.every(a => typeof a === 'string') || !Array.isArray(g.log) || !g.log.every(a => typeof a === 'string')) return newGame();
    const c = g.ramps[0].car; if (c !== null && (!c || !['inspected','scanned','swapped','repaired','verified','checked','plugReplaced'].every(k => typeof (c as unknown as Record<string, unknown>)[k] === 'boolean') || !Number.isInteger(c.fitStep) || c.fitStep < 0 || c.fitStep > 5)) return newGame(); return g;
  } catch { return newGame(); }
}