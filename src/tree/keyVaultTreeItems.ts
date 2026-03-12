import * as vscode from "vscode";
import { SecretItem, SecretVersionItem, SubscriptionItem, VaultItem } from "../types";

export class SubscriptionTreeItem extends vscode.TreeItem {
  public constructor(public readonly subscription: SubscriptionItem) {
    super(subscription.name, vscode.TreeItemCollapsibleState.Collapsed);
    this.contextValue = "subscription";
    this.description = subscription.id;
    this.iconPath = new vscode.ThemeIcon("azure");
  }
}

export class VaultTreeItem extends vscode.TreeItem {
  public constructor(public readonly vault: VaultItem) {
    super(vault.name, vscode.TreeItemCollapsibleState.Collapsed);
    this.contextValue = "vault";
    this.description = vault.location;
    this.tooltip = vault.vaultUri;
    this.iconPath = new vscode.ThemeIcon("key");
  }
}

export class SecretTreeItem extends vscode.TreeItem {
  public constructor(public readonly secret: SecretItem) {
    super(secret.name, vscode.TreeItemCollapsibleState.Collapsed);
    this.contextValue = "secret";
    this.description = secret.enabled === false ? "disabled" : undefined;
    this.iconPath = new vscode.ThemeIcon("symbol-key");
  }
}

export class SecretVersionTreeItem extends vscode.TreeItem {
  public constructor(public readonly version: SecretVersionItem) {
    super(version.version, vscode.TreeItemCollapsibleState.None);
    this.contextValue = "secretVersion";
    this.description = version.enabled === false ? "disabled" : undefined;
    this.tooltip = `${version.name} (${version.version})`;
    this.iconPath = new vscode.ThemeIcon("versions");
    this.command = {
      command: "keyVaultSecretsViewer.openSecretValue",
      title: "Open Secret Value",
      arguments: [this]
    };
  }
}

export class MessageTreeItem extends vscode.TreeItem {
  public constructor(message: string) {
    super(message, vscode.TreeItemCollapsibleState.None);
    this.contextValue = "message";
    this.iconPath = new vscode.ThemeIcon("info");
  }
}
