import * as vscode from "vscode";
import * as fs from "fs";
import * as path from "path";
import { StepDefinition, behatPatternToRegex } from "./patternMatcher";

// Annotation Behat : @Given, @When, @Then (avec ou sans espace après *)
const ANNOTATION_REGEX =
  /\*\s*@(?:Given|When|Then|And|But)\s+(.+?)(?:\s*\*\/|\s*\n\s*\*)/gi;

// Alternative : annotation sur une seule ligne dans un bloc /** ... */
const BLOCK_COMMENT_REGEX = /\/\*\*([\s\S]*?)\*\//g;
const STEP_IN_COMMENT_REGEX = /@(?:Given|When|Then|And|But)\s+(.+)/gi;

// Nom de la méthode PHP qui suit le bloc de commentaire
const METHOD_NAME_REGEX = /public\s+function\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/;

interface ScanCache {
  mtime: number;
  definitions: StepDefinition[];
}

export class ContextScanner {
  private cache = new Map<string, ScanCache>();
  private allDefinitions: StepDefinition[] = [];

  async scan(workspaceRoot: string): Promise<StepDefinition[]> {
    const config = vscode.workspace.getConfiguration("behatGoto");
    const globPattern = config.get<string>(
      "contextFilePattern",
      "**/*Context.php"
    );

    const files = await vscode.workspace.findFiles(
      globPattern,
      "**/vendor/**"
    );

    const definitions: StepDefinition[] = [];

    for (const fileUri of files) {
      const filePath = fileUri.fsPath;
      const defs = await this.scanFile(filePath);
      definitions.push(...defs);
    }

    this.allDefinitions = definitions;
    return definitions;
  }

  private async scanFile(filePath: string): Promise<StepDefinition[]> {
    try {
      const stat = fs.statSync(filePath);
      const mtime = stat.mtimeMs;

      const cached = this.cache.get(filePath);
      if (cached && cached.mtime === mtime) {
        return cached.definitions;
      }

      const content = fs.readFileSync(filePath, "utf8");
      const definitions = this.parseContextFile(content, filePath);

      this.cache.set(filePath, { mtime, definitions });
      return definitions;
    } catch {
      return [];
    }
  }

  private parseContextFile(
    content: string,
    filePath: string
  ): StepDefinition[] {
    const definitions: StepDefinition[] = [];
    const lines = content.split("\n");

    // On cherche tous les blocs de commentaires PHPDoc
    BLOCK_COMMENT_REGEX.lastIndex = 0;
    let blockMatch: RegExpExecArray | null;

    while ((blockMatch = BLOCK_COMMENT_REGEX.exec(content)) !== null) {
      const commentBlock = blockMatch[1];
      const commentEndIndex = blockMatch.index + blockMatch[0].length;

      // Chercher les annotations @Given/@When/@Then dans ce bloc
      STEP_IN_COMMENT_REGEX.lastIndex = 0;
      let annotMatch: RegExpExecArray | null;
      const patterns: string[] = [];

      while (
        (annotMatch = STEP_IN_COMMENT_REGEX.exec(commentBlock)) !== null
      ) {
        const rawPattern = annotMatch[1].trim();
        patterns.push(rawPattern);
      }

      if (patterns.length === 0) {
        continue;
      }

      // Trouver la méthode PHP qui suit ce bloc
      const afterComment = content.slice(commentEndIndex);
      const methodMatch = afterComment.match(METHOD_NAME_REGEX);

      if (!methodMatch) {
        continue;
      }

      // Calculer le numéro de ligne de la méthode
      const methodOffset =
        commentEndIndex + afterComment.indexOf(methodMatch[0]);
      const lineNumber = content.slice(0, methodOffset).split("\n").length - 1;

      for (const pattern of patterns) {
        const regex = behatPatternToRegex(pattern);
        if (!regex) {
          continue;
        }

        definitions.push({
          pattern,
          regex,
          filePath,
          line: lineNumber,
          methodName: methodMatch[1],
        });
      }
    }

    return definitions;
  }

  invalidateFile(filePath: string): void {
    this.cache.delete(filePath);
  }

  getAll(): StepDefinition[] {
    return this.allDefinitions;
  }
}
