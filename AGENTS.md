# Working on this bot

This is a World-wide WAD bot: a Node program that joins a place on
somebody's site, stands or walks there, and answers what is said to it.
It began as a copy of `gpjt/wwwad-bot-template`.

Read `README.md` first for what is here, then the comments at the top
of `bot.cjs` and `answer.cjs`. `node_modules/wwwad-core/docs/BOTS.md`
says what a bot is to a site. The project this belongs to is described
in `gpjt/world-wide-wad` (`DESIGN.md` there); you do not need it to
work here.

This file is for any coding agent. If the owner gives you a rule for
this project, or you learn something the next agent will need, add it
here.

`CHANGES.md` is the template's own history, as it stood when this copy
was made. It is not this bot's: do not add to it. To see what the
template has gained since, read its current one (the address is at the
top of the file).

`TEMPLATE-NOTES.md` goes the other way: notes for whoever keeps the
template, about what the template got wrong. Its top says what goes in
it, and "Rules" below says when.

## What you may change freely, and what you may not

- **Yours to change:** everything here outside `node_modules/`.
- **Not yours to change:** anything under `node_modules/`. The bot
  talks to a site with `wwwad-core`'s client, which sites' pages use
  too. It is pinned to a commit in `package.json`. If it seems wrong,
  tell the owner; do not patch a copy.
- **Start in `answer.cjs`.** Most of what an owner wants ("make it a
  shopkeeper", "have it tell the time") is a change to what the bot
  answers, and needs nothing else touched.

## Rules

- **The bot's key is a secret. It never goes in the repository, on a
  command line, in a log, or in a conversation with an agent.** It
  lives in a file on the machine that runs the bot, made by a command
  that does not show it (`docs/RUNNING.md`). Do not ask the owner to
  paste it to you, and do not ask for the output of a command that
  would show it. The same goes for any other key the bot comes to need,
  such as one for a language model.
- **A site's owner decides whether the bot comes in, and under what
  name.** Do not try to join a site that has not listed the bot. The
  name visitors see is the owner's choice and is not set here.
- **It should be able to say what it is** (a strong recommendation;
  the owner decides). Everyone sees the BOT mark; beyond that, someone
  who asks whether they are talking to a program gets a straight
  answer. Keep that rule in `answer.cjs`, and its test, unless the
  owner has knowingly chosen otherwise.
- **Never answer another bot** (`person.bot`), or two bots will talk
  for ever. `bot.cjs` already refuses; do not undo it.
- **Stay within what the server allows.** A line every two seconds or
  so (the bot queues its answers to keep to this), and no jumps: a
  walking bot moves at a walking pace along its route. A bot that is
  refused gets an `error` event, which is logged.
- **Names and chat are text typed by strangers.** `bot.cjs` cleans
  them (`wwwadCleanText`, `wwwadCleanName`) before `answer.cjs` sees
  them. They are still untrusted: never run them, never build a file
  path, a command or a query from them, and if they are passed to a
  language model, treat what comes back as untrusted too.
- **The log holds no names and nothing anyone said.** Keep it so. If
  the owner wants conversations kept, that is a decision for them to
  make knowingly, and visitors should be told. An error's message
  counts: a service that fails may quote what it was sent, so
  `bot.cjs` logs only the kind of error (`kind` there). Do not log
  `err.message` from anything a visitor's words were passed to.
- **Another key is another secret, kept apart.** If the bot gets a key
  for a model, it goes in the bot's own file of settings beside
  `WWWAD_BOT_KEY`, and that file is then no longer something to copy
  or show whole: the guide's commands pick out the one line they need.
  Keep them that way.
- **The server knows nothing of walls.** It will let the bot stand
  inside one or walk through it. After changing where the bot stands or
  walks, check it against the site as `docs/PLACING.md` says, and look
  at it in the site's page. The bot's own tests cannot see walls.
- **Nothing about the bot belongs in a site's repository**, and
  nothing of a site's belongs here except numbers read off it: where
  the bot stands or walks, and the edges of its room if it is taught
  them.
- **A site must not need to know this bot.** Its owner lists a name and
  a key on the server, and nothing else changes there: no edit to the
  site's code, no rebuild, no redeploy. Anyone may be given a name and
  a key and run a bot of their own. So never propose a change to a
  site that makes it recognise this bot, by its name, its colour or
  where it stands, to draw it specially or treat it differently. The
  bot looks as that site draws visitors, marked BOT; it chooses a
  colour and a spot, and that is all. A site may treat bots as a kind
  (a figure of their own for all of them, say), and that is welcome:
  if the owner wants more than a colour gives, it is a question for
  the site's owner about every bot, not this one.
- **`lib/route.cjs` has no network and no clock**, so it can be tested
  by stepping it. Keep it so.
- **Every command the owner must run goes in a command block**, not
  only in a sentence. A command that waits for something to be typed
  (`read`) gets a block to itself: pasted together with the lines after
  it, it can take the next line as its answer.
- **If the owner's brief promises something that has not arrived**
  (a character sheet, lines to say, a file), say so before you start,
  and say what you will assume meanwhile.
- **When the template lets you down, write it in `TEMPLATE-NOTES.md`
  at the time**: an instruction here, a step in a guide, a test, a
  tool or a piece of the code that was wrong, misleading or missing.
  That file goes back to the template's keeper, if the owner chooses,
  so that the next bot starts from something better. Notes written
  afterwards from memory are thinner and less sure. Keep out of it
  every key, and whatever is true only of the owner's own machines,
  addresses and people.
- Commit or push only when the owner asks. Before the first commit,
  ask which branch it should go to. For a bot that one person is
  building that is usually the main one; a habit of your own, such as
  a new branch for each piece of work, is not the owner's wish until
  they say so.

## Commands

```
npm install
npm test            # everything: what it hears and answers, walking, and the bot on a real server
npm run talk        # talk to it from the terminal; nothing needs setting up
```

`npm test` and `npm run talk` start `wwwad-core`'s real server on this
machine, which needs `uv`. The server in the tests has a stand-in for
Google sign-in and three people who may join: ada, ben and
cy@example.com.

To try one thing quickly, pipe lines in:

```
printf 'hello\nEcho, what are you?\n' | npm run -s talk
```

## How the code is laid out

- `bot.cjs`: `settings(argv, env)` reads the command line and takes
  the key from the environment; `heard(me, person, text, o)` decides
  whether a line was said to the bot and returns what `answer` is
  given; `run(o, { log, now, reply, gone, patience })` connects, joins,
  walks if there is a route, and says the answers in turn; `kind(err)`
  is what the log says of an error. Tests pass their own `log`, clock,
  `reply` and `gone`, and a shorter `patience`. What `run` returns:
  `close()`, `net` (core's client), `feet` (the walker, or null) and
  `busy` (true while it has heard something it has not yet answered).
- `answer.cjs`: `answer(heard)` returns a string, or null to say
  nothing, or a promise of either. `heard` is `{ text, from, id,
  named, name }`. It may also export `left(id)`, which `bot.cjs` calls
  when that visitor leaves.
- `lib/route.cjs`: `walker(route)` with `step(seconds)`, `restart()`,
  `hold(seconds, look)`, and `p`, `yaw`, `at`, `standing`.
- Positions are `[x, y, z]` in the site's metres; `y` is up. A yaw is
  in degrees: 0 looks along -Z and positive turns left.
- From core's client: `net.on('watching' | 'welcome' | 'say' | 'join' |
  'leave' | 'move' | 'error' | 'status', ...)`, `net.enter`,
  `net.move`, `net.say`, `net.people`, `net.state`. The comment at the
  top of `node_modules/wwwad-core/client/wwwad.js` describes them.

## Things that are easy to get wrong

- **After a reconnection the bot joins again from the start.** The
  server puts a bot where it asks to be when it enters and refuses
  jumps afterwards, so a walking bot restarts its round. Do not try to
  resume from where it was.
- **Everything said in a place is heard by everyone in it.** There are
  no private messages. `heard` in `bot.cjs` is the whole of how the bot
  decides a line was meant for it.
- **Two people's lines can reach the bot in either order.** Tests must
  not assume otherwise.
- **An answer that takes long** (a model) arrives after others have
  spoken, and perhaps after the speaker has gone. `bot.cjs` says
  answers in the order their lines were heard, gives one up after
  twenty seconds, says nothing to someone who has left, and drops
  lines beyond five waiting. It still asks for up to five answers at
  once: if each costs money, or must see the one before, queue them in
  `answer.cjs` (`README.md`, "Giving it a mind").
- **A name is not a person.** Two visitors can have the same name.
  Whatever the bot remembers about someone goes under `heard.id`, and
  is forgotten in `left(id)`. The id lasts one visit: it is not an
  identity, and nothing kept under it should be written to disk.
- **Distance takes no account of walls**, and the bot answers only to
  its whole name. A bot in a room hears someone standing just outside
  it, and "Bert Shortmeasure" does not answer to "Bert". Both are in
  `heard` in `bot.cjs`, whose comment says where to change them.
- **The rule for "what are you?" is easy to make too eager.** A word
  such as "real" turns up in ordinary talk ("Is that real ale?"). The
  test of what it answers has lines of both kinds: add to both when
  the rule changes.
- **`npm run talk` with lines piped in says them one at a time**, each
  after the answer to the one before, and stops when the last is
  answered.
- **A service that is running has not necessarily been let in.** Only
  the log's "is standing at" or "is walking" line shows that. And the
  service file as it comes lets the bot write nowhere: a bot that
  keeps anything on disk (a count of what it has spent, say) needs
  `StateDirectory=` (`deploy/bot.service`).
- **`--at` and the route's `y`** are where the bot's feet are. On a
  raised floor that is the floor's height, as the site's position
  readout gives it.

## Helping the owner run the bot

`docs/RUNNING.md` has the steps. The commands run on the owner's
machine, usually typed by them. Give one step at a time, each command
in a command block, say what it should print, and wait to hear what
happened. Follow the guide; where it says something is untried, tell
the owner before they rely on it, and correct the guide if a step turns
out wrong.

When the bot is running where it is meant to, and has been talked to
there, tell the owner about `TEMPLATE-NOTES.md`: that it is there,
what you have written in it, and that the template's keeper would be
glad of it (the file's top says where to send it). Go through it with
them first for anything of theirs that should not leave. You ask; the
owner decides, and the owner sends it.
