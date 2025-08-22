import { Blocks as B, Q } from "./blocks";

/**
 * Common presets to quickly seed the canvas.
 */
export const Presets = {
  email() {
    return [
      B.start(),
      B.group([
        B.word(),
        B.literal("."),
        B.word(),
      ]),
      B.literal("@"),
      B.group([
        B.word(),
        B.literal("."),
        B.word(),
      ]),
      B.end(),
    ];
  },
  phoneSimple() {
    return [
      B.start(),
      B.literal("+"),
      B.withQuant(B.digit(), Q.between(1, 3)),
      B.whitespace(),
      B.withQuant(B.digit(), Q.between(6, 14)),
      B.end(),
    ];
  },
  passwordBasic() {
    return [
      B.start(),
      B.withQuant(B.word(), Q.atLeast(8)),
      B.end(),
    ];
  },
};


