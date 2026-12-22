// Hebrew stored backwards.
//
// A PDF records where glyphs go, not what order they are read in, and many
// generators write a right-to-left line from its left end. pdf.js undoes that
// for some runs and not others, so one page can hold both. The reversed ones
// are unreadable to every detector: "שם: דנה" arrives as "הנד :םש", and the date
// 22.03.1985 as 5891.30.22.
//
// Five letters have a separate form used only at the end of a word. One at the
// start of a word means the run is backwards. Punctuation gives the same
// signal: ":" follows a word, so " :ג" is reversed.

const HEBREW = /[\u05d0-\u05ea]/;
const FINAL_AT_START = /(?<![\u05d0-\u05ea"'׳״])[ךםןףץ](?=[\u05d0-\u05ea])/g;
const FINAL_AT_END = /(?<=[\u05d0-\u05ea])[ךםןףץ](?![\u05d0-\u05ea])/g;
const PUNCTUATION_BEFORE = /(?:^|\s)[:,.;?!](?=[\u05d0-\u05ea])/g;
const PUNCTUATION_AFTER = /[\u05d0-\u05ea][:,.;?!](?=\s|$)/g;

/** An address the right way round. Its reverse ends in a name, not a domain. */
const READABLE_ADDRESS = /@[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|edu|gov|info|biz|[a-z]{2})(?![\w.@-])|https?:\/\/|www\./i;

const count = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0;

/** Positive when the run reads backwards, negative when it is in order, 0 when unclear. */
function reversedScore(text: string): number {
  // `dana@x.com :דוא"ל` has its words in visual order but each one is readable.
  // Reversing it would hide the address from the detectors.
  if (READABLE_ADDRESS.test(text)) return 0;
  const letters = count(text, FINAL_AT_START) - count(text, FINAL_AT_END);
  // The same goes for any run with Latin text, where punctuation proves nothing.
  if (/[A-Za-z]/.test(text)) return letters;
  return letters * 2 + count(text, PUNCTUATION_BEFORE) - count(text, PUNCTUATION_AFTER);
}

/** Each run in reading order. Lengths never change, so offsets stay aligned. */
export function toReadingOrder(runs: readonly string[]): string[] {
  const scores = runs.map((run) => (HEBREW.test(run) ? reversedScore(run) : 0));
  // A short run such as a surname often has no evidence of its own, so it goes
  // with the rest of the page. Runs that also hold Latin text are left alone:
  // pdf.js usually has those the right way round.
  const pageReversed = scores.reduce((sum, score) => sum + Math.sign(score), 0) > 0;

  return runs.map((run, i) => {
    if (!HEBREW.test(run)) return run;
    const reversed = scores[i] > 0 || (scores[i] === 0 && pageReversed && !/[A-Za-z]/.test(run));
    return reversed ? [...run].reverse().join("") : run;
  });
}
