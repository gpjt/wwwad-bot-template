#!/usr/bin/env node
// A World-wide WAD bot to start your own from. It joins a place, stands where it is told or walks a fixed round, and
// answers what is said to it. What it answers is in answer.cjs, and as it comes that is an echo: "Ada: hello".
// It is an ordinary client of the protocol (wwwad-core's client/wwwad.js, the same file a page uses), let in by a key
// that the site's owner gave it: see wwwad-core's docs/BOTS.md.
//
//   WWWAD_BOT_KEY=<the key>  node bot.cjs --url wss://example.org/ws --at 5,1.5,-8 --yaw 180
//   WWWAD_BOT_KEY=<the key>  node bot.cjs --url wss://example.org/ws --route route.example.json
//
//   --url      the site's WebSocket address: its page's address with wss:// (or ws://) and /ws
//   --at       where to stand, x,y,z in the site's metres. Give this or --route, not both.
//   --yaw      which way to face when standing, in degrees (0 looks along -Z, positive turns left). Default 0.
//   --route    a file that says where to walk: see lib/route.cjs and route.example.json.
//   --colour   its colour, as #rrggbb. Default #f5f0e4.
//   --near     how close someone must be for anything they say to count as said to the bot, in metres. Default 3.
//   --hail     how close someone must be for the bot to answer to its name, in metres. Default 12.
//
// The key comes from the environment and not from the command line, where anyone on the machine could read it.
// The bot's name is not set here: the site's owner chose it, in the site's list of bots, and the server tells the bot.
//
// What counts as said to it, since everything said in a place is heard by everyone there:
//   - anything said by someone within --near metres of it, or
//   - anything with its name in it, from someone within --hail metres: "Echo, hello".
// It never answers another bot, or two bots would talk for ever, and it never says more than the server allows (one
// line every two seconds or so; the rest wait their turn, and beyond a few they are dropped).
// Answers are said in the order their lines were heard, however long each took to work out, and an answer for
// someone who has left by the time it is ready is not said.
// What it logs: that it arrived, and what went wrong. Never what anyone said, or who said it.

const fs = require('node:fs');
const { wwwadConnect, wwwadCleanText, wwwadCleanName, WWWAD_SAY_LENGTH } = require('wwwad-core/client/wwwad.js');
const { walker, length } = require('./lib/route.cjs');
const { answer, left } = require('./answer.cjs');

// --- settings ---------------------------------------------------------------------------
function settings(argv, env) {
  const given = {};
  for (let i = 0; i < argv.length; i += 2) {
    if (!argv[i].startsWith('--') || argv[i + 1] === undefined) throw new Error('expected --name value pairs, at "' + argv[i] + '"');
    given[argv[i].slice(2)] = argv[i + 1];
  }
  if (!/^wss?:\/\//.test(given.url || '')) throw new Error('--url must be the site\'s WebSocket address, like wss://example.org/ws');
  if ((given.at === undefined) === (given.route === undefined)) throw new Error('give --at (where to stand) or --route (a file that says where to walk), and not both');
  if (!env.WWWAD_BOT_KEY) throw new Error('set WWWAD_BOT_KEY to the key the site\'s owner gave this bot');
  const number = (name, otherwise) => { const n = given[name] === undefined ? otherwise : Number(given[name]); if (!Number.isFinite(n)) throw new Error('--' + name + ' must be a number'); return n; };
  const o = { url: given.url, key: env.WWWAD_BOT_KEY, colour: given.colour || '#f5f0e4', near: number('near', 3), hail: number('hail', 12) };
  if (given.route !== undefined) return { ...o, route: given.route };
  const at = given.at.split(',').map(Number);
  if (at.length !== 3 || !at.every(Number.isFinite)) throw new Error('--at must be three numbers, like 5,1.5,-8');
  return { ...o, at, yaw: number('yaw', 0) };
}

// --- was that said to the bot? ------------------------------------------------------------
// Returns what answer.cjs is given, { text, from, named, id }, or null if the line was not said to the bot.
// `me` is { name, p }: the bot's name and where it is now. Kept apart from the network so that it can be tested by itself.
// Two things it does not know, and where to teach it them if your bot needs them:
//   - Walls. Distance is a straight line, so someone within --near on the other side of a wall is heard. A bot in a
//     room can refuse anyone outside it: compare person.p with the room's edges here, before the distance.
//   - Short names. A bot is called by its whole name, as the site's owner gave it: "Bert Shortmeasure", not "Bert".
//     To answer to more, look for each of them where `name` is looked for below.
function heard(me, person, text, o) {
  if (person.bot) return null;
  let said = wwwadCleanText(text, WWWAD_SAY_LENGTH);
  const name = me.name.toLowerCase(), found = said.toLowerCase().indexOf(name);
  const letter = (c) => /[\p{L}\p{N}]/u.test(c);
  const named = found >= 0 && !letter(said.charAt(found - 1)) && !letter(said.charAt(found + name.length));      // "Echo, hi" and "hi echo", but not "Echoes are odd"
  const far = Math.hypot(person.p[0] - me.p[0], person.p[1] - me.p[1], person.p[2] - me.p[2]);                  // height counts: someone on a floor above is not near
  if (!said || far > (named ? Math.max(o.hail, o.near) : o.near)) return null;
  if (named && found === 0) said = said.slice(name.length).replace(/^[\s,:;.!?-]+/, '');                       // "Echo, hi" is heard as "hi"
  return { text: said, from: wwwadCleanName(person.appearance.name), named, id: person.id };
}

// --- what went wrong, for the log -----------------------------------------------------------
// The log holds nothing anyone said, and an error from somewhere else may quote what it was sent: a model's service
// can put a visitor's words in its message. So only the kind of error is logged: its class, and its code or HTTP
// status if it has one. To read a whole message while working on answer.cjs, catch it there, knowing what it may hold.
function kind(err) {
  const word = (v, shape) => (typeof v === 'string' && shape.test(v) ? v : '');
  const status = err && Number.isInteger(err.status) ? String(err.status) : '';
  return [word(err && err.name, /^[A-Za-z]{1,40}$/) || 'error', word(err && err.code, /^[A-Za-z0-9_]{1,40}$/), status].filter(Boolean).join(' ');
}

// --- running ------------------------------------------------------------------------------
// o is the settings. The tests pass their own log and clock, their own answer and `left` in place of answer.cjs's,
// and a shorter `patience`.
function run(o, { log = console.log, now = () => Date.now(), reply = answer, gone = left, patience = 20000 } = {}) {
  const STEP_MS = 100;                                     // a walking bot moves ten times a second, which is as often as the client sends
  const SAY_EVERY_MS = 2200;                               // the server allows a line every two seconds
  const MOST_WAITING = 5;                                  // more answers than this, waiting or being worked out, are dropped and not saved up
  const STAND_S = 6;                                       // how long a walking bot stands facing someone it has answered
  // `patience` is how long an answer may take, in milliseconds. One that takes longer is given up, so that it does not
  // hold up the answers behind it. Whatever was working it out is not stopped by this: give that a time limit of its own.
  const route = o.route ? JSON.parse(fs.readFileSync(o.route, 'utf8')) : null;
  const feet = route ? walker(route) : null;               // null for a bot that stands
  const where = () => (feet ? feet.p : o.at), facing = () => (feet ? feet.yaw : o.yaw);
  const net = wwwadConnect({ url: o.url, headers: { Authorization: 'Bearer ' + o.key }, firstTries: Infinity });       // keep trying for ever: the site may start after the bot does
  let waiting = [];                                        // one for each line heard and not yet answered, oldest first: { person, said }.
                                                           // `said` is undefined while the answer is being worked out, then the answer, or '' for none
  let name = null, lastSaid = 0, lastStep = now(), sayTimer = null, closing = false;

  function sayNext() {                                     // say the answer that has waited longest, if it is ready and the server would take it now
    sayTimer = null;
    if (net.state !== 'present') { waiting = []; return; }
    while (waiting.length && waiting[0].said === '') waiting.shift();       // nothing to say to that one
    if (!waiting.length || waiting[0].said === undefined) return;           // the oldest is still being worked out: this is called again when it is ready
    const wait = lastSaid + SAY_EVERY_MS - now();
    if (wait > 0) { sayTimer = setTimeout(sayNext, wait); return; }
    const { person, said } = waiting.shift();
    if (feet) feet.hold(STAND_S, [person.p[0], person.p[2]]);               // stop and turn to whoever spoke
    net.say(said); lastSaid = now();
    if (waiting.length) sayTimer = setTimeout(sayNext, SAY_EVERY_MS);
  }
  function inTime(work) {                                  // what `work` comes to, or an error if that takes longer than `patience`
    let timer;
    const late = new Promise((_, reject) => { timer = setTimeout(() => reject(Object.assign(new Error('the answer took too long'), { name: 'TookTooLong' })), patience); });
    return Promise.race([work, late]).finally(() => clearTimeout(timer));
  }

  const walkTimer = feet && setInterval(() => {            // walk on by however long it has been, and tell the server where the bot is now
    const t = now(), seconds = Math.min(1, (t - lastStep) / 1000); lastStep = t;
    if (net.state !== 'present') return;                   // not there: it does not walk while nobody can see it
    feet.step(seconds);
    net.move(feet.p, feet.yaw, 0);                         // the client sends this on only if it has changed
  }, STEP_MS);

  net.on('watching', ({ account }) => {                    // connected, or connected again. The server says which bot this key is; then join in.
    if (!account) { log('connected, but the server does not know this bot: is the key in the site\'s list of bots?'); return; }
    name = account.name;
    if (feet) feet.restart();                              // from the start of the round: the server puts it where it asks, and refuses jumps afterwards
    net.enter({ name, colour: o.colour }, { p: where(), yaw: facing() });
  });
  net.on('welcome', () => log(name + (feet ? ' is walking a round of ' + route.points.length + ' points and ' + Math.round(length(route)) + ' m' : ' is standing at ' + o.at.join(', '))));
  net.on('say', async ({ person, text, mine }) => {
    if (mine || name === null || net.state !== 'present') return;
    const line = heard({ name, p: where() }, person, text, o);
    if (line === null || waiting.length >= MOST_WAITING) return;
    const slot = { person, said: undefined };              // its place in the queue is kept from now, so that answers come out in the order the lines went in
    waiting.push(slot);
    let said = null;
    try { said = await inTime(Promise.resolve().then(() => reply({ ...line, name }))); } catch (err) { log('could not work out an answer: ' + kind(err)); }
    slot.said = wwwadCleanText(said === null || said === undefined ? '' : String(said), WWWAD_SAY_LENGTH).slice(0, WWWAD_SAY_LENGTH);
    if (!sayTimer) sayNext();                              // if they have left meanwhile, `slot` is no longer in the queue and nothing is said
  });
  net.on('leave', (person) => {                            // someone left, or (for everyone at once) the connection dropped
    waiting = waiting.filter((w) => w.person.id !== person.id);            // nothing is said to someone who is not there to hear it
    if (!sayTimer) sayNext();
    if (gone) gone(person.id);                             // answer.cjs may forget them: see `left` there
  });
  net.on('error', ({ code, message }) => log('the server said: ' + code + ' (' + message + ')'));
  net.on('status', ({ state }) => { if (state === 'closed' && !closing) log('not connected; trying again. If this goes on, check the address and the key.'); });
  return { close() { closing = true; clearInterval(walkTimer); clearTimeout(sayTimer); net.close(); }, net, feet, get busy() { return waiting.length > 0; } };      // busy: it has heard something it has not yet answered
}

if (require.main === module) {
  let bot;
  try { bot = run(settings(process.argv.slice(2), process.env)); } catch (err) { console.error('bot: ' + err.message); process.exit(2); }
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { bot.close(); process.exit(0); });
}

module.exports = { settings, heard, kind, run };
