/**
 * Core block model used by the regex builder.
 */

/** @typedef {"literal"|"digit"|"word"|"whitespace"|"any"|"start"|"end"|"group"|"charset"|"choice"|"quantifier"|"lookahead"|"lookbehind"|"neg_lookahead"|"neg_lookbehind"|"boundary"} BlockKind */

/**
 * @typedef {Object} Quantifier
 * @property {number|null} min
 * @property {number|null} max
 * @property {boolean} lazy
 */

/**
 * @typedef {Object} BlockBase
 * @property {string} id
 * @property {BlockKind} kind
 * @property {Quantifier | null} quant
 */

/**
 * @typedef {BlockBase & { value: string }} LiteralBlock
 * @typedef {BlockBase & { name?: string, children: Block[] }} GroupBlock
 * @typedef {BlockBase & { sets: string[] }} CharSetBlock
 * @typedef {BlockBase & { options: Block[][] }} ChoiceBlock
 * @typedef {BlockBase & { assertion: Block[] }} AssertionBlock
 * @typedef {BlockBase & { type: "digit"|"word"|"whitespace"|"any"|"start"|"end"|"boundary" }} SimpleBlock
 * @typedef {LiteralBlock | GroupBlock | CharSetBlock | ChoiceBlock | AssertionBlock | SimpleBlock} Block
 */

/**
 * Create a unique id for blocks
 */
function uid() {
  return Math.random().toString(36).slice(2, 10);
}

/**
 * Factories
 */
export const Blocks = {
  literal(value) {
    return { id: uid(), kind: "literal", value, quant: null };
  },
  digit() {
    return { id: uid(), kind: "digit", type: "digit", quant: null };
  },
  word() {
    return { id: uid(), kind: "word", type: "word", quant: null };
  },
  whitespace() {
    return { id: uid(), kind: "whitespace", type: "whitespace", quant: null };
  },
  any() {
    return { id: uid(), kind: "any", type: "any", quant: null };
  },
  start() {
    return { id: uid(), kind: "start", type: "start", quant: null };
  },
  end() {
    return { id: uid(), kind: "end", type: "end", quant: null };
  },
  boundary() {
    return { id: uid(), kind: "boundary", type: "boundary", quant: null };
  },
  group(children = [], name) {
    return { id: uid(), kind: "group", children, name, quant: null };
  },
  charset(sets = []) {
    return { id: uid(), kind: "charset", sets, quant: null };
  },
  choice(options = []) {
    return { id: uid(), kind: "choice", options, quant: null };
  },
  lookahead(assertion = []) {
    return { id: uid(), kind: "lookahead", assertion, quant: null };
  },
  neg_lookahead(assertion = []) {
    return { id: uid(), kind: "neg_lookahead", assertion, quant: null };
  },
  lookbehind(assertion = []) {
    return { id: uid(), kind: "lookbehind", assertion, quant: null };
  },
  neg_lookbehind(assertion = []) {
    return { id: uid(), kind: "neg_lookbehind", assertion, quant: null };
  },
  withQuant(block, quant) {
    return { ...block, quant };
  },
};

/**
 * Quantifier helpers
 */
export const Q = {
  exactly(n) {
    return { min: n, max: n, lazy: false };
  },
  atLeast(n) {
    return { min: n, max: null, lazy: false };
  },
  between(min, max) {
    return { min, max, lazy: false };
  },
  optional() {
    return { min: 0, max: 1, lazy: false };
  },
  oneOrMore() {
    return { min: 1, max: null, lazy: false };
  },
  zeroOrMore() {
    return { min: 0, max: null, lazy: false };
  },
  lazify(q) {
    return { ...q, lazy: true };
  },
};


