import { Blocks as B, Q } from "./blocks";

/**
 * Common presets to quickly seed the canvas.
 */
export const Presets = {
  email() {
    // ^[A-Za-z0-9._%+\-]+@(?:[A-Za-z0-9\-]+\.)+[A-Za-z]{2,24}$
    return [
      B.start(),
      B.withQuant(B.charset(["A-Za-z0-9._%+\\-"]), Q.oneOrMore()),
      B.literal("@"),
      // (label\.)+
      B.withQuant(
        B.group([
          B.withQuant(B.charset(["A-Za-z0-9\\-"]), Q.oneOrMore()),
          B.literal("."),
        ]),
        Q.oneOrMore(),
      ),
      // TLD
      B.withQuant(B.charset(["A-Za-z"]), Q.between(2, 24)),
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
  urlSimple() {
    // ^https?:\/\/(?:localhost|(?:[A-Za-z0-9\-]+\.)+[A-Za-z]{2,24})(?::\d+)?(?:\/[^\s]*)?$
    const scheme = B.choice([[B.literal("http")], [B.literal("https")]]);
    const hostname = B.choice([
      [B.literal("localhost")],
      [
        B.group([
          B.withQuant(
            B.group([
              B.withQuant(B.charset(["A-Za-z0-9\\-"]), Q.oneOrMore()),
              B.literal("."),
            ]),
            Q.oneOrMore(),
          ),
          B.withQuant(B.charset(["A-Za-z"]), Q.between(2, 24)),
        ]),
      ],
    ]);
    const port = B.withQuant(
      B.group([B.literal(":"), B.withQuant(B.digit(), Q.oneOrMore())]),
      Q.optional(),
    );
    const path = B.withQuant(
      B.group([
        B.literal("/"),
        B.withQuant(B.charset(["^\\s"]), Q.zeroOrMore()),
      ]),
      Q.optional(),
    );
    return [B.start(), scheme, B.literal("://"), hostname, port, path, B.end()];
  },
  ipv4() {
    // ^(25[0-5]|2[0-4]\d|1\d\d|\d\d|\d)(\.(25[0-5]|2[0-4]\d|1\d\d|\d\d|\d)){3}$
    const octet = B.choice([
      [B.literal("25"), B.charset(["0-5"])],
      [B.literal("2"), B.charset(["0-4"]), B.digit()],
      [B.literal("1"), B.digit(), B.digit()],
      [B.digit(), B.digit()],
      [B.digit()],
    ]);
    const dotOctet = B.group([B.literal("."), octet]);
    return [B.start(), octet, B.withQuant(dotOctet, Q.exactly(3)), B.end()];
  },
  dateISO() {
    // ^\d{4}-\d{2}-\d{2}$
    return [
      B.start(),
      B.withQuant(B.digit(), Q.exactly(4)),
      B.literal("-"),
      B.withQuant(B.digit(), Q.exactly(2)),
      B.literal("-"),
      B.withQuant(B.digit(), Q.exactly(2)),
      B.end(),
    ];
  },
  hexColor() {
    // ^#(?:[A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$
    const six = [B.withQuant(B.charset(["A-Fa-f0-9"]), Q.exactly(6))];
    const three = [B.withQuant(B.charset(["A-Fa-f0-9"]), Q.exactly(3))];
    return [B.start(), B.literal("#"), B.choice([six, three]), B.end()];
  },
  username() {
    // ^[A-Za-z0-9_]{3,16}$
    return [
      B.start(),
      B.withQuant(B.charset(["A-Za-z0-9_"]), Q.between(3, 16)),
      B.end(),
    ];
  },
};


