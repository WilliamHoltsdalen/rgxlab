import { getCapabilities, LANGUAGE_FLAGS } from "./capabilities";

/**
 * Convert a block tree to regex string safely for a given language.
 * Uses a conservative portable subset; advanced features respect capability matrix.
 *
 * @param {import('./capabilities').RegexLanguage} language
 * @param {Array<any>} blocks
 * @param {{ flags?: { i?: boolean, m?: boolean, s?: boolean, u?: boolean, g?: boolean, y?: boolean } }} [options]
 */
export function buildRegex(language, blocks, options = {}) {
  const caps = getCapabilities(language);
  const positions = [];
  
  function processBlock(block, absoluteStart = 0) {
    let result = "";
    
    switch (block.kind) {
      case "group": {
        const openParen = "(";
        const name = block.name ? `?<${block.name}>` : "";
        const openPart = openParen + name;
        
        // Process children with proper absolute positioning
        const childrenResults = [];
        let childStart = absoluteStart + openPart.length;
        
        for (const child of (block.children ?? [])) {
          const childResult = processBlock(child, childStart);
          childrenResults.push(childResult);
          childStart += childResult.length;
        }
        
        const content = childrenResults.join("");
        const closeParen = ")";
        result = openPart + content + closeParen + quantToString(block.quant);
        break;
      }
      case "choice": {
        const openParen = "(?:";
        const optionResults = [];
        let optionStart = absoluteStart + openParen.length;
        
        for (let i = 0; i < (block.options ?? []).length; i++) {
          const option = block.options[i] ?? [];
          
          let optionContent;
          if (option.length === 1) {
            // Single block - process directly
            optionContent = processBlock(option[0], optionStart);
          } else if (option.length > 1) {
            // Multiple blocks - convert to group for proper highlighting
            const groupBlock = { 
              id: `choice-group-${i}`, 
              kind: "group", 
              children: option, 
              quant: null 
            };
            optionContent = processBlock(groupBlock, optionStart);
          } else {
            // Empty option - skip
            optionContent = "";
          }
          
          optionResults.push(optionContent);
          
          // Update position for next option (this is needed for highlighting)
          optionStart += optionContent.length;
          if (i < (block.options?.length ?? 0) - 1) {
            optionStart += 1; // Account for the "|" separator
          }
        }
        
        const opts = optionResults.join("|");
        const closeParen = ")";
        // IMPORTANT: include quantifier for choice blocks
        result = openParen + opts + closeParen + quantToString(block.quant);
        break;
      }
      default: {
        result = emitBlock(language, caps, block);
        break;
      }
    }
    
    const endPos = absoluteStart + result.length;
    positions.push({
      blockId: block.id,
      start: absoluteStart,
      end: endPos,
      text: result
    });
    
    return result;
  }
  
  let currentPos = 0;
  const body = blocks.map((b) => {
    const result = processBlock(b, currentPos);
    currentPos += result.length;
    return result;
  }).join("");
  
  const flags = options.flags ?? {};
  const flagMap = LANGUAGE_FLAGS[language] ?? {};
  const enabledFlags = Object.entries(flags)
    .filter(([, on]) => Boolean(on))
    .map(([k]) => flagMap[k] ?? "")
    .join("");
  return { 
    body, 
    flags: enabledFlags, 
    source: `/${escapeSlashes(body)}/${enabledFlags}`,
    positions 
  };
}

function escapeSlashes(s) {
  return String(s).replaceAll("/", "\\/");
}

function quantToString(q) {
  if (!q) return "";
  if (q.min === 0 && q.max === null) return q.lazy ? "*?" : "*";
  if (q.min === 1 && q.max === null) return q.lazy ? "+?" : "+";
  if (q.min === 0 && q.max === 1) return q.lazy ? "??" : "?";
  if (q.min === q.max) return `{${q.min}}${q.lazy ? "?" : ""}`;
  if (q.max == null) return `{${q.min},}${q.lazy ? "?" : ""}`;
  return `{${q.min},${q.max}}${q.lazy ? "?" : ""}`;
}

function escapeLiteral(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function emitBlock(language, caps, block) {
  switch (block.kind) {
    case "literal": {
      return escapeLiteral(block.value) + quantToString(block.quant);
    }
    case "digit":
      return "\\d" + quantToString(block.quant);
    case "word":
      return "\\w" + quantToString(block.quant);
    case "whitespace":
      return "\\s" + quantToString(block.quant);
    case "any":
      return "." + quantToString(block.quant);
    case "start":
      return "^";
    case "end":
      return "$";
    case "boundary":
      return "\\b" + quantToString(block.quant);
    case "group": {
      const content = (block.children ?? []).map((c) => emitBlock(language, caps, c)).join("");
      const name = block.name ? `?<${block.name}>` : "";
      return `(${name}${content})` + quantToString(block.quant);
    }
    case "charset": {
      const raw = (block.sets ?? []).join("");
      return `[${raw}]` + quantToString(block.quant);
    }
    case "choice": {
      const opts = (block.options ?? []).map((opt) => opt.map((c) => emitBlock(language, caps, c)).join("")).join("|");
      return `(?:${opts})` + quantToString(block.quant);
    }
    case "lookahead": {
      const content = (block.assertion ?? []).map((c) => emitBlock(language, caps, c)).join("");
      return `(?=${content})`;
    }
    case "neg_lookahead": {
      const content = (block.assertion ?? []).map((c) => emitBlock(language, caps, c)).join("");
      return `(?!${content})`;
    }
    case "lookbehind": {
      if (!caps.lookbehind) return ""; // skip if unsupported
      const content = (block.assertion ?? []).map((c) => emitBlock(language, caps, c)).join("");
      return `(?<=${content})`;
    }
    case "neg_lookbehind": {
      if (!caps.lookbehind) return "";
      const content = (block.assertion ?? []).map((c) => emitBlock(language, caps, c)).join("");
      return `(?<!${content})`;
    }
    default:
      return "";
  }
}

export { quantToString };


