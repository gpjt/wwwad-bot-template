# A World-wide WAD bot to start from

[World-wide WAD](https://github.com/gpjt/world-wide-wad) is a
cheap-and-cheerful metaverse: you do not need to be a big company to
build a world of your own. Each world is an ordinary web page that draws its
own 3D place, where visitors see each other and chat. A bot is a
program that is present in one of those places as a person is: it has a
name, stands or walks somewhere, and hears and says things. Everyone
sees it marked **BOT**.

This repository is a working bot to make your own from. It stands at a
spot, or walks a fixed round, and repeats what is said to it: say
"hello" beside it and it says "Ada: hello". It is deliberately plain.
What it answers is one small file, `answer.cjs`, and that is the place
to start changing it.

**A site knows nothing about any one bot.** Its owner lists the bot's
name and a key on the site's server, and that is all a bot needs
there: no change to the site's code, no rebuild, no redeploy. So you
can run a bot in somebody else's site, given a name and a key by its
owner, and they can let yours in without touching their place. It
also means that a bot looks as that site draws visitors, with the BOT
mark, which the server sees to. It chooses its colour and where it
stands, and that is all (in a site where a visitor's colour picks a
character, the bot's colour does too). A site may well treat bots as
a kind, and draw all of them differently from people: that is the
site's choice, and welcome. What it should not do is know yours from
another. Do not plan on a site drawing your bot specially, or
behaving differently because it is yours: the bot knows where the bar
is, and the bar knows nothing of the bot.

You will almost certainly build with a coding agent. `AGENTS.md` is
written for it, whichever one you use.

## Starting

On GitHub, press "Use this template" to make a repository of your own,
and clone it. You need Node 22 or later, and
[`uv`](https://docs.astral.sh/uv/), which runs the server that the
tests and `npm run talk` start on your machine (it fetches Python by
itself).

```
npm install
npm test
npm run talk
```

`npm run talk` needs nothing set up: no site, no key, no sign-in. It
puts the bot in a place on your own machine and stands you beside it.
Type a line and the bot answers. Ctrl-C stops it.

## Making it yours

1. **Change what it says**, in `answer.cjs`. Try it with `npm run
   talk`, and keep `npm test` passing: change the tests of what it
   answers along with the answers.
2. **Choose a site and a spot**: `docs/PLACING.md`. The examples here
   are for the courtyard of
   [`gpjt/wwwad-site-template`](https://github.com/gpjt/wwwad-site-template),
   so that you can try the bot in a site of your own first.
3. **Get it let in and run it**: `docs/RUNNING.md`. A bot joins a site
   only if the site's owner has listed it, by name, with a key.
4. **Rename things.** "Echo" appears in `package.json`,
   `deploy/bot.service`, `docs/RUNNING.md` and the tests. The name
   visitors see is not in this repository at all: the site's owner
   chooses it.

## Giving it a mind

`answer.cjs` may return a promise, so an answer can come from anywhere:
a language model, a database, a game. Nothing else needs to change.
[`gpjt/ivo-bot`](https://github.com/gpjt/ivo-bot) is a bot built this
way, a noodle cook who answers with a language model; read it for how
it keeps its key, limits what it spends, and says what it is.

What `bot.cjs` does for you, once answers take time:

- **Answers come out in the order the lines went in.** If three lines
  arrive close together it asks for all three answers at once, and
  says them in the order they were heard, however long each took.
- **An answer has twenty seconds.** After that it is given up, so that
  one call that hangs does not hold up everybody behind it. The call
  itself is not stopped: give whatever you call a time limit of its
  own, shorter than that.
- **Nobody is answered after they have left.**
- **Past five lines waiting, new ones are dropped**, not saved up.
- **An error is logged by its kind only** (`TypeError`, `Error
  ETIMEDOUT`, `APIError 429`), never its message: a service's error
  can quote what it was sent, and the log holds nothing anyone said.

What is left to you, in `answer.cjs`:

- **Who is speaking.** `heard.from` is a name, and two visitors can
  choose the same one. `heard.id` is one visitor for as long as they
  are here. Keep a conversation, or a count of what someone has asked,
  under that, and export `left` to forget it when they go:

  ```js
  const talks = new Map();                           // what has been said with each visitor, by heard.id
  async function answer(heard) {
    const talk = talks.get(heard.id) || [];
    talks.set(heard.id, talk);
    // ... work out what to say from heard.text and talk, and add both to talk ...
  }
  function left(id) { talks.delete(id); }            // bot.cjs calls this when they leave, and for everyone if the connection drops
  module.exports = { answer, left };
  ```

  The id is new each time someone arrives. It is not who they are, and
  nothing kept under it should outlast their visit.
- **How much it may cost.** Up to five answers may be asked for at
  once, and anyone can stand beside the bot and talk all day. Decide
  what you will spend before the first call, not after: a limit for
  each visitor, a limit for the day that survives a restart, and one
  call at a time if a call costs money or must see the answer before
  it. One at a time is a few lines:

  ```js
  let last = Promise.resolve();
  function oneAtATime(work) {                        // runs `work` when everything given before it has finished, well or badly
    const mine = last.then(work, work);
    last = mine.catch(() => {});
    return mine;
  }
  ```

  A bot that cannot afford an answer should still say something
  scripted.
- **Test it as a conversation.** Give the tests a stand-in for the
  model, a clock and a source of chance that you control, and run
  several turns: the same visitor twice, two visitors at once, the
  turn after a limit is reached. Then talk to the real one with `npm
  run talk`, and start with ordinary small talk before trying to trick
  it. A character asked about its day will tell everything its prompt
  says about it. What it must not tell, leave out of the prompt.

Three things that matter more once a model answers. All three are
recommendations: yours to decide, with the site's owner. What the
server enforces is less, and is the same for every bot: the name the
owner gave, the BOT mark, and the limits on how fast anyone may talk
and move.

- People should be able to find out that they are talking to a
  program. Everyone sees the BOT mark, and beyond that someone who
  asks should get a straight answer. That is less obvious than it
  sounds: a site need not draw the mark as plainly as the ones built
  so far do, and a model will happily play a person. Keep the rule in
  `answer.cjs` that says so when asked.
- What visitors type now leaves your machine. Send no more than the
  answer needs, and consider saying so somewhere they can read it.
- What they type is written by strangers. Treat it as untrusted in
  whatever you pass it to, and treat what a model makes of it as
  untrusted too.

## Things it does not do, that yours might

Neither of these is built in, and nothing stands in the way of
either: `heard` in `bot.cjs` is given each speaker's name and
position, and decides by itself whether a line was meant for the bot.

- **Answer to more than its whole name.** A bot the owner called "Bert
  Shortmeasure" does not answer to "Bert". `heard` looks for one name;
  it could look for several. Mind short ones that are also ordinary
  words.
- **Hear only inside its room.** Distance is a straight line, so a bot
  against a wall answers people on the other side of it. A bot that
  stands in a room can be given the room's edges, as numbers read off
  the site's position readout like its own spot, and pass over anyone
  outside them. It cannot learn a site's walls for itself: no site
  publishes them, and the server knows of none.

## What is here

- `bot.cjs` the bot: its settings, who it takes to be speaking to it,
  how it joins, walks and talks. The comment at the top lists the
  settings.
- `answer.cjs` what it says back.
- `lib/route.cjs` walking a fixed round. No network and no clock.
- `route.example.json` an example round, in the template site's
  courtyard.
- `tools/talk.cjs` talk to it from the terminal (`npm run talk`).
- `tools/legs.cjs` check a round against a site's real walls
  (`docs/PLACING.md`).
- `test/` its tests, which run it beside people on a real server.
- `deploy/`, `docs/RUNNING.md` running it for real.
- `AGENTS.md` for your coding agent. `CLAUDE.md` only points to it.
- `TEMPLATE-NOTES.md` notes for the template's keeper, kept by your
  coding agent as it works: what in the template was wrong, misleading
  or missing. Yours to send or not.
- `CHANGES.md` what has changed in the template, by date: for seeing
  what a later copy has that yours has not.

The bot talks to a site through
[`wwwad-core`](https://github.com/gpjt/wwwad-core), pinned to a commit
in `package.json`. Its `docs/BOTS.md` says what a bot is to a site, and
`docs/PROTOCOL.md` what passes between them.

## Licence

Apache 2.0: see `LICENSE`.
