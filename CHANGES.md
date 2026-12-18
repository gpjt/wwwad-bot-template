# What has changed in the template

A bot made from this template is a copy: it does not follow the
template afterwards. This file says what changed and when, newest
first, so that the author of an earlier copy can see what they are
missing and whether it matters to them. Your own copy has this file as
it stood when you made it, so its top entry says how new your copy
is; the template's current one is at
https://github.com/gpjt/wwwad-bot-template/blob/main/CHANGES.md.

To take a change: if you have not touched `bot.cjs`, `lib/route.cjs`
or `tools/`, copy the template's over yours and run `npm test`.
Otherwise read the entry and make the change by hand. `answer.cjs`
and the tests of what it answers are yours, and nothing here will
replace them.

## 18 December 2026: notes for the template's keeper

From a site made from `gpjt/wwwad-site-template`, whose builder was
asked late whether notes on the template were being kept, and had kept
none. Nothing in the bot's code changes.

- **New file, `TEMPLATE-NOTES.md`.** It starts empty. An agent working
  on a bot writes there, at the time, whatever in the template was
  wrong, misleading or missing; once the bot is running, it tells the
  owner, who may send the notes as an issue on this repository. To
  take it: copy the file, and the three passages of `AGENTS.md` that
  name it.
- **Two rules in `AGENTS.md`:** say so before starting if something
  the owner's brief promised has not arrived; and ask which branch
  before the first commit.

## 18 December 2026

From what the first bot made from the template found
(`gpjt/bert-shortmeasure-bot`, whose `TEMPLATE-NOTES.md` is the
account). Commits `09658bd` and the one after it.

**Check this first, if you made a bot before this date and gave it a
second key** (for a language model, say) in the same file as
`WWWAD_BOT_KEY`. The running guide's command for a local list of bots
copied every line of that file into the list. If you ran it after
adding the second key, that key is in your site's list of bots: take
the line out, and treat the key as seen by whoever can read the list.
The commands now pick out the bot's key alone.

What an `answer.cjs` written before this date needs: nothing. It runs
as it did. What it can now use:

- **`heard.id`**: which of the people present said the line. The same
  for every line from one visitor while they are here, new each time
  they arrive. Use it, and not `heard.from`, for anything kept about a
  visitor: two visitors may have the same name.
- **`left(id)`**, an optional export beside `answer`: `bot.cjs` calls
  it when that visitor leaves, and for everyone when the connection
  drops.

What the bot now does differently, whatever `answer.cjs` is:

- **Answers are said in the order their lines were heard.** They used
  to be said as each became ready, so a quick answer could overtake a
  slow one.
- **An answer that takes more than twenty seconds is given up**, and
  logged as `TookTooLong`. There was no limit before. The call that
  was working it out is not stopped.
- **Someone who has left is not answered.** Their answers, waiting or
  still being worked out, are dropped.
- **The log line for a failed answer has changed.** It was `could not
  work out an answer: ` and the error's message; it is now that and
  the error's kind (`Error`, `Error ETIMEDOUT`, `APIError 429`). A
  service's message can quote what a visitor said, and the log holds
  nothing anyone said. If you watch the log for the old words, change
  what you watch for.
- **The echo's rule for "what are you?"** looks for the question and
  not for a word. "Is that real ale?" is echoed; "what are you?" now
  gets the straight answer, which it did not before.
- **`npm run talk` with lines piped in** says them one at a time, each
  after the answer to the one before, and stops when the last is
  answered. It used to say them all at once (the server refuses a
  sixth) and stop three seconds after the last.

For code that calls `bot.cjs` directly, as the tests do:

- `heard(...)` returns `id` as well as `text`, `from` and `named`. A
  test that compares the whole of what it returns needs the id added.
- `run(o, { log, now, reply, gone, patience })`: `gone` stands in for
  `left`, and `patience` is the time limit in milliseconds. What it
  returns has `busy` as well as `close()`, `net` and `feet`.
- `kind(err)` is exported: what the log says of an error.

In the guides: a site must not need to know any one bot (the README,
and a rule in `AGENTS.md`); running the bot on a second machine; a
site's first list of bots against a line added to one; reading the log
a few seconds after the service starts; `StateDirectory=` for a bot
that keeps something on disk; what to decide about cost before a model
answers; and two things the bot does not do that yours might (more
names to answer to, and hearing only inside its room).

`wwwad-core` moved to `7c75816`: nothing in it changes for a bot.
