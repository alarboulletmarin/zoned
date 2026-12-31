import type { Lexicon } from "./types";

const UNITS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const below100 = (n: number): string => (n < 20 ? UNITS[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${UNITS[n % 10]}` : ""}`);

const lexicon: Lexicon = {
  spell(n) {
    if (n === 1) return ["one", "a", "an"];
    if (n < 100) return [below100(n)];
    const head = n < 200 ? ["one hundred", "a hundred", "hundred"] : [`${UNITS[Math.floor(n / 100)]} hundred`];
    return n % 100 === 0 ? head : head.flatMap((h) => [`${h} ${below100(n % 100)}`, `${h} and ${below100(n % 100)}`]);
  },
  thousand: { word: "thousand", one: ["one thousand", "a thousand", "thousand"], glue: " " },
  article: ["a", "an"],
  durations: { "half an hour": 1800, "half hour": 1800, "quarter of an hour": 900, "three quarters of an hour": 2700, "half a minute": 30 },
  half: ["and a half"],
  hour: ["hour", "hours", "hr", "hrs"],
  minute: ["minute", "minutes", "mins"],
  second: ["second", "seconds", "secs"],
  kilometre: ["kilometre", "kilometres", "kilometer", "kilometers", "kms", "k's"],
  metre: ["metre", "metres", "meter", "meters"],
  mile: ["mile", "miles", "mi"],
  times: ["times", "reps of", "repeats of", "sets of", "rounds of"],
  zone: ["zone"],
  zones: {
    1: ["very easy", "slow", "slowly", "gentle", "recovery run"],
    2: ["easy", "jog", "jogging", "easy run", "steady", "relaxed", "comfortable", "endurance", "aerobic"],
    3: ["tempo", "moderate", "moderately"],
    4: ["threshold", "at threshold", "cruise"],
    5: ["fast", "hard", "vo2max", "vma", "mas", "quick", "quickly"],
    6: ["sprint", "sprints", "all out", "max", "flat out"],
  },
  warmup: ["warm up", "warmup", "warming up", "w/u"],
  cooldown: ["cool down", "cooldown", "warm down", "cooling down", "c/d"],
  rec: ["recovery", "recoveries", "rest", "recover", "recovery jog", "jog recovery", "easy jog recovery", "off", "float"],
  lap: ["until the lap button", "until i press lap", "until lap", "lap button", "lap", "open"],
  strides: ["strides", "stride", "accelerations"],
  countable: ["strides", "stride", "accelerations", "sprints", "sprint", "hills", "hill repeats", "hill sprints"],
  drills: ["drills", "drill"],
  hill: ["uphill", "hill", "hills", "hill repeats", "hill sprints", "climb"],
  walk: ["walk", "walking", "walked"],
  race: ["pace", "race pace", "effort"],
  halfMarathon: ["half marathon", "half", "hm"],
  marathon: ["marathon", "mp"],
  percent: ["percent", "per cent"],
  percentOf: ["of my", "of the", "of"],
  vma: ["vma", "mas", "vo2max"],
  perKm: ["per km", "per kilometre", "per kilometer", "a km", "min km"],
  at: ["at"],
  within: ["in"],
  to: ["to", "or"],
  link: ["and", "with", "then", "of", "a", "an", "between", "plus"],
  then: ["then", "and", "after", "afterwards", "followed by", "finally", "finish", "next", "plus"],
  filler: ["a", "an", "of", "the", "at", "in", "on", "with", "for", "by", "to", "my", "i", "do", "run", "running", "each", "every", "between", "rep", "reps", "repeat", "repeats", "set", "sets", "interval", "intervals", "block", "blocks", "pace", "effort", "efforts", "about", "around", "session", "workout", "some", "is", "it", "zone", "km", "um", "uh", "please", "so", "down", "back", "well", "good", "very"],
};
export default lexicon;
