export interface StepDefinition {
  pattern: string;
  regex: RegExp;
  filePath: string;
  line: number;
  methodName: string;
}

/**
 * Convertit un pattern Behat en RegExp.
 * Gère :
 *   - Les paramètres style :param  → (.+)
 *   - Les paramètres style {param} → (.+)
 *   - Les tokens Turnip optionnels  (word) → (?:word)?
 *   - Les patterns déjà en regex (commençant par /)
 */
export function behatPatternToRegex(pattern: string): RegExp | null {
  try {
    // Pattern natif regex : /^some regex$/
    const nativeRegex = pattern.match(/^\/(.+)\/([gimsuy]*)$/);
    if (nativeRegex) {
      return new RegExp(nativeRegex[1], nativeRegex[2]);
    }

    let regexStr = pattern
      // Échapper les caractères spéciaux regex (sauf ceux qu'on va remplacer)
      .replace(/[.+*?^${}()|[\]\\]/g, (char) => {
        // On va gérer { } nous-mêmes pour les params Turnip
        if (char === "{" || char === "}") return char;
        return "\\" + char;
      })
      // Params style Turnip {param} → capturer n'importe quoi
      .replace(/\{[^}]+\}/g, "(.+)")
      // Params style Behat :param → capturer n'importe quoi
      .replace(/:([a-zA-Z_][a-zA-Z0-9_]*)/g, "(.+)")
      // Tokens optionnels style (word) - déjà échappé en \(word\), on les rend optionnels
      .replace(/\\\(([^)]+)\\\)/g, "(?:$1)?");

    return new RegExp(`^${regexStr}$`, "i");
  } catch {
    return null;
  }
}

export function matchStep(
  stepText: string,
  definitions: StepDefinition[]
): StepDefinition[] {
  return definitions.filter((def) => {
    try {
      return def.regex.test(stepText);
    } catch {
      return false;
    }
  });
}
