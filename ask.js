/* What Brain's miniature knows: a small shelf of example pages written for this website, and how to match a question to them.
   There is no language model here. The real Brain reads every manual on board. */
import { SIGNALS, SOURCES, ADVICE, mean } from './plant.js';

const ME = 'Main engine manual (example)', PU = 'Purifier manual (example)', SHIP = 'Ship’s own procedures (example)';
export const DOCS = {
  hot: { manual: ME, page: 41, title: 'One unit hotter than the others', text: ['Compare all units at a steady load. A small spread between them is normal.', 'If the fuel index of the hot unit is normal, a leaking exhaust valve or a worn fuel injector is likely.', 'Take a pressure reading of the hot unit. Low compression points to the exhaust valve.', 'If the temperature keeps rising, reduce the load.'] },
  start: { manual: ME, page: 12, title: 'Before starting', text: ['Confirm that the switchboard is live and that lube oil pressure is above 2 bar.', 'Check the starting air pressure, and that no trip is standing.', 'Start the engine, let it settle at dead slow, then raise the load in steps.'] },
  filter: { manual: ME, page: 66, title: 'Lube oil filter', text: ['A clean filter shows a pressure drop of about 0.2 bar.', 'Above 0.5 bar, change over to the clean filter.', 'Keep what the filter caught and look for metal before it is thrown away.'] },
  turbo: { manual: ME, page: 73, title: 'Turbocharger speed', text: ['Compare turbocharger speed with the record at the same load.', 'A steady loss of speed at the same load usually means dirt on the turbine or compressor.', 'Unusual noise or vibration means the load should come down and the cause be found.'] },
  sep: { manual: PU, page: 18, title: 'Starting the purifier', text: ['Start the feed pump. Never heat fuel that is standing still.', 'Turn on the heating and bring the fuel to at least 95 °C.', 'Start the bowl motor and wait for full speed.', 'Start separating only when both the speed and the temperature are right.'] },
  black: { manual: SHIP, page: 7, title: 'After a blackout', text: ['Call the bridge and the Chief Engineer.', 'Start the standby generator and close its breaker onto the dead switchboard.', 'When lube oil pressure is back, reset the main engine trip.', 'Restart the main engine only when the bridge agrees.'] },
  who: { manual: SHIP, page: 3, title: 'Who decides', text: ['Advice from MarineSense is advice. The Chief Engineer decides.', 'The bridge must agree before the main engine is slowed or stopped.'] },
};
const L = (text, cite, more) => ({ text, cite, ...more }), S = (text, cite) => L(text, cite, { step: true });

const gone = (p, src) => !p.s.plugged[src] && L(`I have no live reading from the ${SOURCES[src].toLowerCase()}. Pulse is not connected to it.`);
const TOPICS = [
  [/blackout|black out|lost power|no power|dead (switch|board)|recover/, (p) => ({ lines: [L(p.s.powered ? 'The switchboard is live now. After a blackout, do this in order:' : 'The switchboard is dead now. Do this in order:'), S('Call the bridge and the Chief Engineer.', ['black', 0]), S('Start the standby generator and close its breaker.', ['black', 1]), S('When lube oil pressure is back, reset the engine trip.', ['black', 2]), S('Restart the main engine when the bridge agrees.', ['black', 3])], live: ['volt', 'g1', 'g2'] })],
  [/purif|separator|separat/, (p) => ({ lines: [L(p.s.pur.process && p.s.plugged.pur ? 'It is separating now. To start it from cold:' : 'To start the purifier:'), S('Start the feed pump. Never heat fuel that is standing still.', ['sep', 0]), S('Turn on the heating and wait for 95 °C.', ['sep', 1]), S('Start the bowl motor and wait for full speed.', ['sep', 2]), S('Then start separating.', ['sep', 3])], live: ['feed', 'bowl'] })],
  [/filter|clog|block/, (p) => { const g = gone(p, 'me'); return { lines: [g || L(p.s.dp > 0.5 ? `Yes, it is blocking. The pressure drop is ${p.say('dp')}, and a clean filter shows about 0.2 bar.` : `The filter looks clean. Its pressure drop is ${p.say('dp')}.`, ['filter', 0]), L('Above 0.5 bar, change over to the clean filter and check the old one for metal.', ['filter', 1])], live: ['dp', 'lo'], plot: 'dp' }; }],
  [/turbo/, (p) => { const g = gone(p, 'me'), slow = p.s.advisories.some((a) => a.key === 'turbo' && !a.end); return { lines: [g || L(slow ? 'It is running slower than it should at this load.' : 'Its speed is normal for this load.', ['turbo', 0]), L('A steady loss of speed at the same load usually means dirt on the turbine or compressor.', ['turbo', 1])], live: ['tc', 'load'], plot: 'tc' }; }],
  [/unit|exhaust|valve|hot|cylinder/, (p, q) => {
    const g = gone(p, 'me'), d = p.s.ex[6] - mean(p.s), draw = /show|draw|plot|graph|trend/.test(q);
    if (g) return { lines: [g, L('In general, a hot unit with a normal fuel index points to its exhaust valve or injector.', ['hot', 1])] };
    if (p.s.me !== 'RUNNING') return { lines: [L('The main engine is not running, so I cannot compare its units. Ask me again when it is at a steady load.', ['hot', 0])], live: ['rpm', 'u7'] };
    if (d < 20) return { lines: [L(`Unit 7 is not running hot. It is within ${Math.max(1, Math.abs(d)).toFixed(0)} °C of the other units, which is normal.`, ['hot', 0])], live: ['u7', 'mean'], plot: 'u7' };
    if (draw) return { lines: [L(`Here is unit 7 against the other units. It is ${d.toFixed(0)} °C above them now.`)], live: [], plot: 'u7' };
    return { lines: [L(`Unit 7 is ${d.toFixed(0)} °C above the other units at the same load. With a normal fuel index, a leaking exhaust valve is likely.`, ['hot', 1]), S('Check the fuel index on unit 7.', ['hot', 1]), S('Take a pressure reading. Low compression points to the exhaust valve.', ['hot', 2]), S('If it keeps rising, reduce the load once the bridge agrees.', ['who', 1])], live: ['u7', 'mean'], plot: 'u7' };
  }],
  [/start|restart/, (p) => ({ lines: [L(p.s.me === 'RUNNING' && p.s.plugged.me ? 'The main engine is running now. To start it from rest:' : 'To start the main engine:'), S('Confirm the switchboard is live and lube oil is above 2 bar.', ['start', 0]), S('Check starting air, and that no trip is standing.', ['start', 1]), S('Start, settle at dead slow, then raise the load in steps.', ['start', 2])], live: ['volt', 'lo', 'rpm'] })],
  [/advisor|attention|wrong|problem|alarm|status|happening|fault/, (p) => { const a = p.s.advisories.filter((x) => !x.end), al = p.s.alarms.filter((x) => !x.end); return { lines: [L(a.length + al.length ? `${a.length} ${a.length === 1 ? 'advisory needs' : 'advisories need'} attention${al.length ? `, and ${al.length} ${al.length === 1 ? 'alarm is' : 'alarms are'} active` : ''}.` : 'Nothing needs attention now.'), ...al.map((x) => L(`Alarm: ${x.text}.`)), ...a.map((x) => L(`${ADVICE[x.key].title}.`))], live: a.map((x) => ADVICE[x.key].sig) }; }],
  [/who|decide|approve|allowed|permission|chief/, () => ({ lines: [L('The Chief Engineer decides. What I say is advice.', ['who', 0]), L('The bridge must agree before the main engine is slowed or stopped.', ['who', 1])] })],
  [/generator|power|electric|running now/, (p) => ({ lines: [gone(p, 'dg') || L(`${['one', 'two'][p.s.dg.filter((g) => g.closed).length - 1] ? `${p.s.dg.filter((g) => g.closed).length === 1 ? 'One generator is' : 'Two generators are'} on the switchboard` : 'No generator is on the switchboard'}, at ${p.say('volt')}.`)], live: ['g1', 'g2', 'rpm'] })],
];
const COMMON = new Set(['the', 'what', 'is', 'of', 'main', 'engine', 'now', 'how', 'show', 'me', 'a', 'in', 'and', 'mean', 'units', 'out']);
export function answer(question, plant) {
  const q = question.toLowerCase(), words = q.match(/[a-z0-9]+/g) || [];
  // A plain question about one reading gets that reading.
  const near = Object.keys(SIGNALS).map((k) => [SIGNALS[k][1].toLowerCase().match(/[a-z0-9]+/g).filter((w) => !COMMON.has(w) && words.includes(w)).length, k]).sort((a, b) => b[0] - a[0])[0];
  const reading = (k) => ({ lines: [L(plant.read(k) === null ? gone(plant, SIGNALS[k][0]).text : `${SIGNALS[k][1]} is ${plant.say(k)} now.`)], live: [], plot: k });
  if (/^(what('s| is)|show|how (fast|much|high))/.test(q) && near[0] >= 2) return reading(near[1]);
  const topic = TOPICS.find(([re]) => re.test(q)); if (topic) return topic[1](plant, q);
  if (/speed|rpm|fast/.test(q)) return reading('rpm'); if (/\bload\b/.test(q)) return reading('load'); if (/oil/.test(q)) return reading('lo'); if (/water/.test(q)) return reading('jw');
  if (near[0]) return reading(near[1]);
  return { lines: [L('I found nothing about that in the manuals I have here. I will not guess.'), L('This is a small example. Try asking about the main engine, the purifier, the generators or a blackout.')] };
}
export const SUGGEST = (p) => [
  ...(p.s.powered ? [] : ['What do I do after a blackout?']), ...(p.s.faults.exhaust ? ['Why is unit 7 running hot?'] : []), ...(p.s.dp > 0.5 ? ['Is the oil filter blocking?'] : []),
  'What needs attention now?', 'How do I start the purifier?', 'Show the turbocharger speed', 'What do I do after a blackout?', 'How do I start the main engine?', 'Who decides?',
].filter((q, i, all) => all.indexOf(q) === i);
