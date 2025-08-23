/**
 * Engine capability matrix for common regex dialects.
 * Keeps the builder portable for future language export.
 */

/** @typedef {"javascript"|"python"|"java"|"ruby"|"php"|"go"|"dotnet"} RegexLanguage */

/**
 * @typedef {Object} EngineCapabilities
 * @property {boolean} lookbehind
 * @property {boolean} namedGroups
 * @property {boolean} backreferences
 * @property {boolean} unicodeSets
 */

/** @type {Record<RegexLanguage, EngineCapabilities>} */
export const LANGUAGE_CAPABILITIES = {
  javascript: {
    lookbehind: true,
    namedGroups: true, // (?<name>...)
    backreferences: true,
    unicodeSets: true, // v-flag or \p{...} basic
  },
  python: {
    lookbehind: true,
    namedGroups: true, // (?P<name>...)
    backreferences: true,
    unicodeSets: true,
  },
  java: {
    lookbehind: true,
    namedGroups: true, // (?<name>...)
    backreferences: true,
    unicodeSets: true,
  },
  ruby: {
    lookbehind: true,
    namedGroups: true,
    backreferences: true,
    unicodeSets: true,
  },
  php: {
    lookbehind: true,
    namedGroups: true,
    backreferences: true,
    unicodeSets: true,
  },
  go: {
    // Go's RE2 engine is intentionally limited
    lookbehind: false,
    namedGroups: false,
    backreferences: false,
    unicodeSets: true,
  },
  dotnet: {
    lookbehind: true,
    namedGroups: true,
    backreferences: true,
    unicodeSets: true,
  },
};

/**
 * Maps portable flag names to language-specific flag strings.
 * This is intentionally conservative; many engines share flags.
 */
export const LANGUAGE_FLAGS = {
  javascript: { i: "i", m: "m", s: "s", u: "u", g: "g", y: "y" },
  python: { i: "i", m: "m", s: "s", u: "u" },
  java: { i: "i", m: "m", s: "s", u: "u" },
  ruby: { i: "i", m: "m", s: "m" },
  php: { i: "i", m: "m", s: "s", u: "u" },
  go: { i: "i", m: "m", s: "s", u: "u" },
  dotnet: { i: "i", m: "m", s: "s", u: "u" },
};

/**
 * @param {RegexLanguage} lang
 */
export function getCapabilities(lang) {
  return LANGUAGE_CAPABILITIES[lang] ?? LANGUAGE_CAPABILITIES.javascript;
}


