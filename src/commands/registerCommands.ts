import * as vscode from "vscode";
import { AzureAccountAuth } from "../auth/azureAccountAuth";
import { KeyVaultService } from "../services/keyVaultService";
import { KeyVaultTreeProvider } from "../tree/keyVaultTreeProvider";
import { SecretVersionTreeItem } from "../tree/keyVaultTreeItems";
import { formatVersionMetadata } from "../utils/formatters";

export function registerCommands(
  context: vscode.ExtensionContext,
  auth: AzureAccountAuth,
  treeProvider: KeyVaultTreeProvider,
  keyVaultService: KeyVaultService
): void {
  context.subscriptions.push(
    vscode.commands.registerCommand("keyVaultSecretsViewer.refresh", () => {
      treeProvider.refresh();
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("keyVaultSecretsViewer.selectTenant", async () => {
      try {
        const tenants = await auth.getTenants();
        const selectedTenantId = auth.getSelectedTenantId();
        const selected = await vscode.window.showQuickPick(
          [
            {
              label: "Auto (all available tenants)",
              description: "Try current tenant, then fallback to all tenants if needed.",
              tenantId: ""
            },
            ...tenants.map((tenant) => ({
              label: tenant.name,
              description: tenant.id,
              detail: tenant.defaultDomain,
              tenantId: tenant.id
            }))
          ],
          {
            title: "Select Azure Tenant (Directory)",
            placeHolder: selectedTenantId
              ? `Current tenant: ${selectedTenantId}`
              : "Current mode: Auto (all tenants)"
          }
        );

        if (!selected) {
          return;
        }

        if (selected.tenantId) {
          await auth.setSelectedTenantId(selected.tenantId);
          vscode.window.showInformationMessage(`Tenant selected: ${selected.tenantId}`);
        } else {
          await auth.setSelectedTenantId(undefined);
          vscode.window.showInformationMessage("Tenant selection reset to Auto.");
        }

        treeProvider.refresh();
      } catch (error) {
        vscode.window.showErrorMessage(toErrorMessage(error));
      }
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(
      "keyVaultSecretsViewer.openSecretValue",
      async (node?: SecretVersionTreeItem) => {
        if (!node) {
          vscode.window.showWarningMessage("Select a secret version first.");
          return;
        }

        try {
          const value = await keyVaultService.getSecretVersionValue(
            node.version.vaultUri,
            node.version.name,
            node.version.version,
            node.version.tenantId
          );
          const doc = await vscode.workspace.openTextDocument({
            language: "plaintext",
            content: value
          });
          await vscode.window.showTextDocument(doc, {
            preview: true,
            preserveFocus: false
          });
        } catch (error) {
          vscode.window.showErrorMessage(toErrorMessage(error));
        }
      }
    )
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(
      "keyVaultSecretsViewer.copySecretValue",
      async (node?: SecretVersionTreeItem) => {
        if (!node) {
          vscode.window.showWarningMessage("Select a secret version first.");
          return;
        }

        try {
          const value = await keyVaultService.getSecretVersionValue(
            node.version.vaultUri,
            node.version.name,
            node.version.version,
            node.version.tenantId
          );
          await vscode.env.clipboard.writeText(value);
          vscode.window.showInformationMessage(`Copied secret value for version ${node.version.version}.`);
        } catch (error) {
          vscode.window.showErrorMessage(toErrorMessage(error));
        }
      }
    )
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(
      "keyVaultSecretsViewer.openSecretMetadata",
      async (node?: SecretVersionTreeItem) => {
        if (!node) {
          vscode.window.showWarningMessage("Select a secret version first.");
          return;
        }

        const doc = await vscode.workspace.openTextDocument({
          language: "plaintext",
          content: formatVersionMetadata(node.version)
        });
        await vscode.window.showTextDocument(doc, { preview: true });
      }
    )
  );
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Unknown error.";
}
