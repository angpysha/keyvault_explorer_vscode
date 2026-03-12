import * as vscode from "vscode";
import { AzureAccountAuth } from "../auth/azureAccountAuth";
import { KeyVaultService } from "../services/keyVaultService";
import {
  MessageTreeItem,
  SecretTreeItem,
  SecretVersionTreeItem,
  SubscriptionTreeItem,
  VaultTreeItem
} from "./keyVaultTreeItems";

type TreeNode =
  | SubscriptionTreeItem
  | VaultTreeItem
  | SecretTreeItem
  | SecretVersionTreeItem
  | MessageTreeItem;

export class KeyVaultTreeProvider implements vscode.TreeDataProvider<TreeNode> {
  private readonly onDidChangeTreeDataEmitter = new vscode.EventEmitter<TreeNode | undefined>();

  public readonly onDidChangeTreeData = this.onDidChangeTreeDataEmitter.event;

  public constructor(
    private readonly auth: AzureAccountAuth,
    private readonly keyVaultService: KeyVaultService
  ) {}

  public refresh(): void {
    this.onDidChangeTreeDataEmitter.fire(undefined);
  }

  public getTreeItem(element: TreeNode): vscode.TreeItem {
    return element;
  }

  public async getChildren(element?: TreeNode): Promise<TreeNode[]> {
    try {
      if (!element) {
        const subscriptions = await this.auth.getSubscriptions();
        if (subscriptions.length === 0) {
          return [
            new MessageTreeItem(
              "No subscriptions available. Run 'Key Vault: Select Tenant (Directory)' and refresh."
            )
          ];
        }

        return subscriptions.map((item) => new SubscriptionTreeItem(item));
      }

      if (element instanceof SubscriptionTreeItem) {
        const vaults = await this.keyVaultService.listVaults(
          element.subscription.id,
          element.subscription.tenantId
        );
        if (vaults.length === 0) {
          return [new MessageTreeItem("No Key Vaults found.")];
        }

        return vaults.map((item) => new VaultTreeItem(item));
      }

      if (element instanceof VaultTreeItem) {
        const secrets = await this.keyVaultService.listSecrets(
          element.vault.vaultUri,
          element.vault.tenantId
        );
        if (secrets.length === 0) {
          return [new MessageTreeItem("No secrets found.")];
        }

        return secrets.map((item) => new SecretTreeItem(item));
      }

      if (element instanceof SecretTreeItem) {
        const versions = await this.keyVaultService.listSecretVersions(
          element.secret.vaultUri,
          element.secret.name,
          element.secret.tenantId
        );
        if (versions.length === 0) {
          return [new MessageTreeItem("No versions found.")];
        }

        return versions.map((item) => new SecretVersionTreeItem(item));
      }

      return [];
    } catch (error) {
      return [new MessageTreeItem(this.toErrorMessage(error))];
    }
  }

  private toErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }

    return "Unknown error.";
  }
}
