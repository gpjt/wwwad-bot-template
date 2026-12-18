// What the bot says back. This is the file to change first: everything else is the plumbing of being present in a place.
//
// answer(heard) is called for each line that was said to the bot (bot.cjs decides which lines those are), with
//   heard.text    what was said, cleaned, and without the bot's name if the line began with it. May be empty: "Echo?"
//   heard.from    the name of who said it, cleaned. Two visitors may have the same name.
//   heard.id      who said it, for as long as they are here: the same for every line from one visitor, and never two
//                 visitors' at once. It is new each time they arrive, so it is not who they are: only which of the
//                 people present. A bot that remembers a conversation, or counts what someone has asked, goes by this.
//   heard.named   true if they used the bot's name, false if they were only standing near
//   heard.name    the bot's own name, as the site's owner gave it
// It returns what to say, or null to say nothing. It may also return a promise of one of those, so a bot that has to ask
// something else for its answer (a model, a database, another service) can be written here without touching bot.cjs.
// Whatever it returns is cleaned and cut to the length of one line before it is said.
//
// bot.cjs asks for several answers at once if several lines come close together, says them in the order the lines
// were heard, gives up on one that takes more than twenty seconds, and says nothing to someone who has left. If an
// answer costs money, or must wait for the one before, see to that here: README.md, "Giving it a mind".
//
// This file may also export left(id). If it does, bot.cjs calls it when that visitor leaves, and for everybody when
// the connection drops: the moment to forget whatever was kept under their id. The echo keeps nothing, so has none.
//
// Both text and from were typed by a stranger. Treat them as untrusted wherever they go next.

// What it says to someone who asks what it is. A bot should be able to say so: keep a rule like this whatever else changes.
const AM_A_BOT = 'I am a bot. I repeat what is said to me, and that is all I do.';
// The rule looks for the question and not for a word: "Is that real ale?" is not asking, though "real" is in it. It is
// crude, and leans towards saying so: "I am a bot" to someone who did not ask costs nothing, and passing for a person
// with someone who did is the thing to avoid. Change it with its test, which has lines of both kinds.
const WHAT = '(bot|robot|ai|human|real|person|program|machine|computer|alive)';
const ASKS_WHAT_IT_IS = [
  new RegExp('\\b(are|r)\\s+(you|u)\\b.*\\b' + WHAT + '\\b', 'i'),                 // "are you a real person?"  "are you even human"
  /\b(is|was)\s+(this|that|it)\s+(an?\s+)?(real\s+)?(bot|robot|ai|program|machine|computer|person|human)\b/i,       // "is this a bot?"  but not "is that real ale?"
  /\b(who|what)\s+(are|r)\s+(you|u)\b(?!\s+\w+ing\b)/i,                           // "what are you?"  but not "what are you selling?"
  /\bam\s+i\s+(talking|speaking|chatting)\s+(to|with)\b/i,                        // "am I talking to a machine?"
];

function answer(heard) {
  if (!heard.text) return null;                            // its name alone: nothing to repeat
  if (ASKS_WHAT_IT_IS.some((asks) => asks.test(heard.text))) return AM_A_BOT;
  return heard.from + ': ' + heard.text;
}

module.exports = { answer, AM_A_BOT };
