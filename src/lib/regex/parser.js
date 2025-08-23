import { Blocks as B, Q } from "./blocks";

function isDigit(ch) {
  return ch >= "0" && ch <= "9";
}

function parseNumber(input, i) {
  let num = 0;
  let start = i;
  while (i < input.length && isDigit(input[i])) {
    num = num * 10 + (input.charCodeAt(i) - 48);
    i += 1;
  }
  if (i === start) return { value: null, next: i };
  return { value: num, next: i };
}

function applyQuantifier(block, input, i) {
  let min = null;
  let max = null;
  let lazy = false;
  let consumed = 0;

  const ch = input[i];
  if (ch === "*") {
    min = 0; max = null; consumed = 1;
  } else if (ch === "+") {
    min = 1; max = null; consumed = 1;
  } else if (ch === "?") {
    min = 0; max = 1; consumed = 1;
  } else if (ch === "{") {
    let j = i + 1;
    const p1 = parseNumber(input, j); j = p1.next; min = p1.value;
    if (input[j] === ",") {
      j += 1;
      const p2 = parseNumber(input, j); j = p2.next; max = p2.value;
    } else {
      max = min;
    }
    if (input[j] !== "}") return { block, next: i };
    consumed = (j - i) + 1;
  } else {
    return { block, next: i };
  }

  let next = i + consumed;
  if (input[next] === "?") {
    lazy = true; next += 1;
  }
  const q = min === 0 && max === null ? Q.zeroOrMore()
    : min === 1 && max === null ? Q.oneOrMore()
    : min === 0 && max === 1 ? Q.optional()
    : max == null ? Q.atLeast(min ?? 0)
    : Q.between(min ?? 0, max);
  const q2 = lazy ? Q.lazify(q) : q;
  return { block: B.withQuant(block, q2), next };
}

function readEscape(input, i) {
  const ch = input[i + 1];
  if (ch == null) return { kind: "literal", value: "\\", next: i + 1 };
  switch (ch) {
    case "d": return { kind: "digit", next: i + 2 };
    case "w": return { kind: "word", next: i + 2 };
    case "s": return { kind: "whitespace", next: i + 2 };
    case "b": return { kind: "boundary", next: i + 2 };
    default: return { kind: "literal", value: ch, next: i + 2 };
  }
}

function readCharClass(input, i) {
  let j = i + 1;
  let depth = 1;
  let buf = "";
  while (j < input.length) {
    const ch = input[j];
    if (ch === "\\") {
      buf += ch;
      j += 1;
      if (j < input.length) { buf += input[j]; j += 1; }
      continue;
    }
    if (ch === "]") {
      depth -= 1;
      if (depth === 0) { j += 1; break; }
    }
    buf += ch;
    j += 1;
  }
  if (depth !== 0) return { block: B.literal("["), next: i + 1 };
  return { block: B.charset([buf]), next: j };
}

function parseGroupHeader(input, i) {
  // Assumes current char is '(' and input[i+1] is '?'
  let j = i + 2;
  if (input[j] === ":") return { type: "noncap", name: undefined, next: j + 1 };
  if (input[j] === "<") {
    let k = j + 1;
    let name = "";
    while (k < input.length && input[k] !== ">") { name += input[k]; k += 1; }
    if (input[k] !== ">") return { type: "cap", name: undefined, next: i + 1 };
    return { type: "cap", name, next: k + 1 };
  }
  if (input[j] === "=") return { type: "lookahead", next: j + 1 };
  if (input[j] === "!") return { type: "neg_lookahead", next: j + 1 };
  if (input[j] === "<" && input[j + 1] === "=") return { type: "lookbehind", next: j + 2 };
  if (input[j] === "<" && input[j + 1] === "!") return { type: "neg_lookbehind", next: j + 2 };
  return { type: "cap", name: undefined, next: i + 1 };
}

function parseSequence(input, i, terminators) {
  const seq = [];
  let idx = i;
  while (idx < input.length) {
    const ch = input[idx];
    if (terminators.includes(ch)) break;

    let block = null;
    if (ch === "^") { block = B.start(); idx += 1; }
    else if (ch === "$") { block = B.end(); idx += 1; }
    else if (ch === ".") { block = B.any(); idx += 1; }
    else if (ch === "|") { break; }
    else if (ch === "\\") {
      const esc = readEscape(input, idx);
      if (esc.kind === "digit") block = B.digit();
      else if (esc.kind === "word") block = B.word();
      else if (esc.kind === "whitespace") block = B.whitespace();
      else if (esc.kind === "boundary") block = B.boundary();
      else block = B.literal(esc.value ?? "");
      idx = esc.next;
    } else if (ch === "[") {
      const cls = readCharClass(input, idx);
      block = cls.block; idx = cls.next;
    } else if (ch === "(") {
      if (input[idx + 1] === "?") {
        const hdr = parseGroupHeader(input, idx);
        idx = hdr.next;
        const inner = parseChoice(input, idx, ")");
        idx = inner.next; // positioned after ')'
        if (hdr.type === "lookahead") block = B.lookahead(inner.blockSeq);
        else if (hdr.type === "neg_lookahead") block = B.neg_lookahead(inner.blockSeq);
        else if (hdr.type === "lookbehind") block = B.lookbehind(inner.blockSeq);
        else if (hdr.type === "neg_lookbehind") block = B.neg_lookbehind(inner.blockSeq);
        else block = B.group(inner.blockSeq, hdr.name);
      } else {
        const inner = parseChoice(input, idx + 1, ")");
        idx = inner.next; // positioned after ')'
        block = B.group(inner.blockSeq);
      }
    } else if (ch === ")") {
      break;
    } else {
      block = B.literal(ch);
      idx += 1;
    }

    // Attempt to apply quantifier if present
    const qApplied = applyQuantifier(block, input, idx);
    block = qApplied.block;
    idx = qApplied.next;
    seq.push(block);
  }
  return { blockSeq: seq, next: idx };
}

function parseChoice(input, i, termChar) {
  const options = [];
  let idx = i;
  while (idx < input.length) {
    const part = parseSequence(input, idx, ["|", termChar]);
    options.push(part.blockSeq);
    idx = part.next;
    if (input[idx] === "|") { idx += 1; continue; }
    if (input[idx] === termChar) { idx += 1; break; }
    break;
  }
  if (options.length > 1) {
    return { blockSeq: [B.choice(options)], next: idx };
  }
  return { blockSeq: options[0] ?? [], next: idx };
}

export function parseRegexToBlocks(pattern) {
  const input = String(pattern ?? "");
  const top = parseChoice(input, 0, "\0");
  return top.blockSeq ?? [];
}


