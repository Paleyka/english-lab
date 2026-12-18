// Answer normalisation: case, whitespace, typographic quotes, punctuation,
// contractions (both directions) and British / American spelling.

const CONTRACTIONS: Record<string, string[]> = {
  "won't": ['will not'],
  "can't": ['cannot', 'can not'],
  "shan't": ['shall not'],
  "ain't": ['am not', 'is not', 'are not'],
  "let's": ['let us'],
  "i'm": ['i am'],
  "n't": [' not'],
  "'re": [' are'],
  "'ve": [' have'],
  "'ll": [' will'],
  "'d": [' would', ' had'],
  "'s": [' is', ' has'],
};

const BR_AM: [RegExp, string][] = [
  [/\bcolour/g, 'color'],
  [/\bfavour/g, 'favor'],
  [/\bhonour/g, 'honor'],
  [/\bbehaviour/g, 'behavior'],
  [/\bneighbour/g, 'neighbor'],
  [/\blabour/g, 'labor'],
  [/\bhumour/g, 'humor'],
  [/\bcentre/g, 'center'],
  [/\btheatre/g, 'theater'],
  [/\bmetre/g, 'meter'],
  [/\blitre/g, 'liter'],
  [/\bprogramme/g, 'program'],
  [/\btravell(ed|ing|er|ers)\b/g, 'travel$1'],
  [/\bcancell(ed|ing)\b/g, 'cancel$1'],
  [/\blabell(ed|ing)\b/g, 'label$1'],
  [/\bmodell(ed|ing)\b/g, 'model$1'],
  [/\bfuell(ed|ing)\b/g, 'fuel$1'],
  [/\blearnt\b/g, 'learned'],
  [/\bburnt\b/g, 'burned'],
  [/\bdreamt\b/g, 'dreamed'],
  [/\bspelt\b/g, 'spelled'],
  [/\bspoilt\b/g, 'spoiled'],
  [/\bleant\b/g, 'leaned'],
  [/\bleapt\b/g, 'leaped'],
  [/\bsmelt\b/g, 'smelled'],
  [/\bgotten\b/g, 'got'],
  [/\bdefence/g, 'defense'],
  [/\blicence/g, 'license'],
  [/\boffence/g, 'offense'],
  [/\bpractise/g, 'practice'],
  [/\bjewellery/g, 'jewelry'],
  [/\bcheque/g, 'check'],
  [/\btyre/g, 'tire'],
  [/\banalys(e|ed|es|ing)\b/g, 'analyz$1'],
  [/\b(organ|real|recogn|apolog|critic|emphas|summar|minim|maxim|priorit|categor|special|global|modern|optim|util|final|author|custom|digit|standard|central|memor|visual)is(e|ed|es|ing|ation|ations)\b/g, '$1iz$2'],
  [/\benrol(l)?(ment|s)?\b/g, 'enroll$2'],
  [/\bfulfil(l)?(ment|s)?\b/g, 'fulfill$2'],
  [/\bageing\b/g, 'aging'],
  [/\bgrey\b/g, 'gray'],
];

export function basicNormalize(s: string): string {
  return s
    .normalize('NFKC')
    .replace(/[\u2018\u2019\u201A\u201B\u2032\u00B4`]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\s*([,;:!?.])\s*/g, '$1 ')
    .replace(/^[\s"'.,;:!?]+|[\s"'.,;:!?]+$/g, '') // outer punctuation
    .replace(/[,;:!?]/g, '') // inner punctuation is optional
    .replace(/\.(\s|$)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function spelling(s: string): string {
  let out = s;
  for (const [re, rep] of BR_AM) out = out.replace(re, rep);
  return out;
}

/** Expand contractions into every possible long form. Returns a set of variants. */
export function expandContractions(s: string): string[] {
  let variants = [s];
  // whole-word specials first
  for (const key of ["won't", "can't", "shan't", "ain't", "let's", "i'm"]) {
    const next: string[] = [];
    for (const v of variants) {
      if (v.includes(key)) {
        for (const rep of CONTRACTIONS[key]) next.push(v.split(key).join(rep));
      } else next.push(v);
    }
    variants = next;
  }
  for (const key of ["n't", "'re", "'ve", "'ll", "'d", "'s"]) {
    const next: string[] = [];
    for (const v of variants) {
      if (v.includes(key)) {
        const reps = CONTRACTIONS[key];
        // 's after a noun could be possessive: keep original as a variant too
        if (key === "'s") next.push(v);
        for (const rep of reps) next.push(v.split(key).join(rep));
      } else next.push(v);
    }
    variants = next.slice(0, 64);
  }
  return Array.from(new Set(variants.map((v) => v.replace(/\s+/g, ' ').trim())));
}

/** Canonical comparable forms of an answer. */
export function answerForms(s: string): Set<string> {
  const base = spelling(basicNormalize(s));
  const set = new Set<string>();
  for (const v of expandContractions(base)) {
    set.add(v);
    // "cannot" vs "can not"
    set.add(v.replace(/\bcan not\b/g, 'cannot'));
  }
  return set;
}

/** True if the given answer matches any of the accepted answers. */
export function matchesAny(given: string, accepted: string[]): boolean {
  if (!given || !given.trim()) return false;
  const g = answerForms(given);
  for (const a of accepted) {
    const forms = answerForms(a);
    for (const f of forms) if (g.has(f)) return true;
  }
  return false;
}
