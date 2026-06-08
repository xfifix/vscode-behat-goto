import * as vscode from "vscode";

const STEP_KEYWORDS = /^\s*(Given|When|Then|And|But)\s+/i;

export interface ParsedStep {
  text: string;
  line: number;
}

export function extractStepAtPosition(
  document: vscode.TextDocument,
  position: vscode.Position
): ParsedStep | null {
  const lineText = document.lineAt(position.line).text;
  const match = lineText.match(STEP_KEYWORDS);

  if (!match) {
    return null;
  }

  const rawStepText = lineText.slice(match[0].length).trim();

  if (!rawStepText) {
    return null;
  }

  // Behat strip les guillemets doubles avant le matching des paramètres.
  // On fait pareil pour que '"RES-001"' matche un pattern ':reservationId'.
  const stepText = rawStepText.replace(/"([^"]*)"/g, "$1");

  return {
    text: stepText,
    line: position.line,
  };
}
