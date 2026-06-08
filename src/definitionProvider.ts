import * as vscode from "vscode";
import { extractStepAtPosition } from "./stepParser";
import { ContextScanner } from "./contextScanner";
import { matchStep, StepDefinition } from "./patternMatcher";

export class BehatDefinitionProvider implements vscode.DefinitionProvider {
  constructor(private readonly scanner: ContextScanner) {}

  async provideDefinition(
    document: vscode.TextDocument,
    position: vscode.Position,
    token: vscode.CancellationToken
  ): Promise<vscode.Definition | vscode.LocationLink[] | null> {
    const step = extractStepAtPosition(document, position);
    if (!step) {
      return null;
    }

    const definitions = this.scanner.getAll();
    const matches = matchStep(step.text, definitions);

    if (matches.length === 0) {
      vscode.window.showInformationMessage(
        `Aucune step definition trouvée pour : "${step.text}"`
      );
      return null;
    }

    return matches.map((def) => {
      const targetUri = vscode.Uri.file(def.filePath);
      const targetPosition = new vscode.Position(def.line, 0);
      return new vscode.Location(targetUri, targetPosition);
    });
  }
}

export class BehatHoverProvider implements vscode.HoverProvider {
  constructor(private readonly scanner: ContextScanner) {}

  provideHover(
    document: vscode.TextDocument,
    position: vscode.Position,
    token: vscode.CancellationToken
  ): vscode.Hover | null {
    const step = extractStepAtPosition(document, position);
    if (!step) {
      return null;
    }

    const definitions = this.scanner.getAll();
    const matches = matchStep(step.text, definitions);

    if (matches.length === 0) {
      return new vscode.Hover(
        new vscode.MarkdownString(
          `⚠️ **Step non définie** : \`${step.text}\``
        )
      );
    }

    const content = matches
      .map((def) => {
        const relPath = vscode.workspace.asRelativePath(def.filePath);
        return `✅ **${def.methodName}**\n\n📄 \`${relPath}:${def.line + 1}\`\n\n_Pattern_: \`${def.pattern}\``;
      })
      .join("\n\n---\n\n");

    return new vscode.Hover(new vscode.MarkdownString(content));
  }
}
