import * as vscode from "vscode";
import { ContextScanner } from "./contextScanner";
import {
  BehatDefinitionProvider,
  BehatHoverProvider,
} from "./definitionProvider";

let scanner: ContextScanner;
let statusBarItem: vscode.StatusBarItem;

export async function activate(
  context: vscode.ExtensionContext
): Promise<void> {
  scanner = new ContextScanner();

  statusBarItem = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Left,
    100
  );
  statusBarItem.text = "$(sync~spin) Behat: scanning...";
  statusBarItem.show();

  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders || workspaceFolders.length === 0) {
    statusBarItem.text = "$(warning) Behat: no workspace";
    return;
  }

  const workspaceRoot = workspaceFolders[0].uri.fsPath;

  // Scan initial
  await performScan(workspaceRoot);

  // Watcher sur les fichiers Context.php
  const config = vscode.workspace.getConfiguration("behatGoto");
  const globPattern = config.get<string>(
    "contextFilePattern",
    "**/*Context.php"
  );

  const watcher = vscode.workspace.createFileSystemWatcher(
    new vscode.RelativePattern(workspaceFolders[0], globPattern)
  );

  watcher.onDidChange(async (uri) => {
    scanner.invalidateFile(uri.fsPath);
    await performScan(workspaceRoot);
  });

  watcher.onDidCreate(async () => {
    await performScan(workspaceRoot);
  });

  watcher.onDidDelete(async (uri) => {
    scanner.invalidateFile(uri.fsPath);
    await performScan(workspaceRoot);
  });

  // Enregistrer les providers pour les fichiers .feature
  const selector: vscode.DocumentSelector = [
    { language: "feature" },
    { pattern: "**/*.feature" },
  ];

  const definitionProvider = new BehatDefinitionProvider(scanner);
  const hoverProvider = new BehatHoverProvider(scanner);

  context.subscriptions.push(
    vscode.languages.registerDefinitionProvider(selector, definitionProvider),
    vscode.languages.registerHoverProvider(selector, hoverProvider),
    watcher,
    statusBarItem
  );

  // Commande manuelle pour re-scanner
  const rescanCommand = vscode.commands.registerCommand(
    "behatGoto.rescan",
    async () => {
      await performScan(workspaceRoot);
      vscode.window.showInformationMessage("Behat: re-scan terminé ✅");
    }
  );

  context.subscriptions.push(rescanCommand);

  statusBarItem.command = "behatGoto.rescan";
  statusBarItem.tooltip = "Cliquer pour re-scanner les step definitions";
}

async function performScan(workspaceRoot: string): Promise<void> {
  statusBarItem.text = "$(sync~spin) Behat: scanning...";

  try {
    const definitions = await scanner.scan(workspaceRoot);
    statusBarItem.text = `$(check) Behat: ${definitions.length} steps`;
  } catch (err) {
    statusBarItem.text = "$(error) Behat: erreur scan";
    vscode.window.showErrorMessage(`Behat Goto: erreur lors du scan: ${err}`);
  }
}

export function deactivate(): void {
  statusBarItem?.dispose();
}
