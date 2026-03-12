import * as vscode from "vscode";
import { AzureAccountAuth } from "./auth/azureAccountAuth";
import { registerCommands } from "./commands/registerCommands";
import { KeyVaultService } from "./services/keyVaultService";
import { KeyVaultTreeProvider } from "./tree/keyVaultTreeProvider";

export function activate(context: vscode.ExtensionContext): void {
  const auth = new AzureAccountAuth(context.globalState);
  const keyVaultService = new KeyVaultService(auth);
  const treeProvider = new KeyVaultTreeProvider(auth, keyVaultService);

  const treeView = vscode.window.createTreeView("keyVaultSecretsViewer", {
    treeDataProvider: treeProvider
  });

  context.subscriptions.push(treeView);
  registerCommands(context, auth, treeProvider, keyVaultService);
}

export function deactivate(): void {
  // No resources to dispose explicitly.
}
