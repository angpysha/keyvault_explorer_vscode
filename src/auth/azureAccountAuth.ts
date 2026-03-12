import * as vscode from "vscode";
import { AccessToken, GetTokenOptions, TokenCredential } from "@azure/core-auth";
import { SubscriptionItem, TenantItem } from "../types";

interface ArmSubscriptionResponse {
  value: Array<{
    subscriptionId: string;
    displayName: string;
    tenantId?: string;
  }>;
}

interface ArmTenantResponse {
  value: Array<{
    tenantId: string;
    displayName?: string;
    defaultDomain?: string;
  }>;
}

const MICROSOFT_AUTH_PROVIDER = "microsoft";
const ARM_SCOPE = "https://management.azure.com/.default";
const TENANT_SCOPE_PREFIX = "VSCODE_TENANT:";
const SELECTED_TENANT_KEY = "keyVaultSecretsViewer.selectedTenantId";

class VSCodeSessionCredential implements TokenCredential {
  public constructor(
    private readonly scope: string,
    private readonly getAccessToken: (scope: string) => Promise<string>
  ) {}

  public async getToken(
    _scopes: string | string[],
    _options?: GetTokenOptions
  ): Promise<AccessToken | null> {
    const token = await this.getAccessToken(this.scope);
    return {
      token,
      expiresOnTimestamp: Date.now() + 1000 * 60 * 45
    };
  }
}

export class AzureAccountAuth {
  public constructor(private readonly storage: vscode.Memento) {}

  public async ensureLoggedIn(): Promise<void> {
    await this.getAccessToken(ARM_SCOPE, this.getSelectedTenantId());
  }

  public async getSubscriptions(): Promise<SubscriptionItem[]> {
    await this.ensureLoggedIn();
    const selectedTenantId = this.getSelectedTenantId();
    if (selectedTenantId) {
      return this.fetchSubscriptionsByTenant(selectedTenantId);
    }

    const defaultTenantSubscriptions = await this.fetchSubscriptionsByTenant(undefined);
    if (defaultTenantSubscriptions.length > 0) {
      return defaultTenantSubscriptions;
    }

    const tenants = await this.getTenants();
    const allSubscriptions: SubscriptionItem[] = [];
    for (const tenant of tenants) {
      const tenantSubscriptions = await this.fetchSubscriptionsByTenant(tenant.id);
      allSubscriptions.push(...tenantSubscriptions);
    }

    return this.dedupeSubscriptions(allSubscriptions);
  }

  public async getTenants(): Promise<TenantItem[]> {
    const token = await this.getAccessToken(ARM_SCOPE, undefined);
    const response = await fetch("https://management.azure.com/tenants?api-version=2020-01-01", {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to list tenants. HTTP ${response.status}.`);
    }

    const data = (await response.json()) as ArmTenantResponse;
    return data.value.map((item) => ({
      id: item.tenantId,
      name: item.displayName ?? item.defaultDomain ?? item.tenantId,
      defaultDomain: item.defaultDomain
    }));
  }

  public getSelectedTenantId(): string | undefined {
    return this.storage.get<string>(SELECTED_TENANT_KEY);
  }

  public async setSelectedTenantId(tenantId: string | undefined): Promise<void> {
    await this.storage.update(SELECTED_TENANT_KEY, tenantId);
  }

  public createKeyVaultCredential(tenantId?: string): TokenCredential {
    return new VSCodeSessionCredential(
      "https://vault.azure.net/.default",
      async (scope) => this.getAccessToken(scope, tenantId ?? this.getSelectedTenantId())
    );
  }

  public async getAccessToken(scope: string, tenantId?: string): Promise<string> {
    let session: vscode.AuthenticationSession | undefined;
    const scopes = [scope];
    if (tenantId) {
      scopes.push(`${TENANT_SCOPE_PREFIX}${tenantId}`);
    }

    try {
      session = await vscode.authentication.getSession(
        MICROSOFT_AUTH_PROVIDER,
        scopes,
        { createIfNone: true }
      );
    } catch {
      throw new Error(
        "Microsoft auth provider is unavailable. Install/sign in with Azure Resources extension, then retry."
      );
    }

    if (!session?.accessToken) {
      throw new Error("Failed to acquire Microsoft authentication token.");
    }

    return session.accessToken;
  }

  private async fetchSubscriptionsByTenant(tenantId: string | undefined): Promise<SubscriptionItem[]> {
    const token = await this.getAccessToken(ARM_SCOPE, tenantId);
    const response = await fetch("https://management.azure.com/subscriptions?api-version=2020-01-01", {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to list subscriptions. HTTP ${response.status}.`);
    }

    const data = (await response.json()) as ArmSubscriptionResponse;
    return data.value.map((item) => ({
      id: item.subscriptionId,
      name: item.displayName,
      tenantId: item.tenantId ?? tenantId
    }));
  }

  private dedupeSubscriptions(items: SubscriptionItem[]): SubscriptionItem[] {
    const map = new Map<string, SubscriptionItem>();
    for (const item of items) {
      if (!map.has(item.id)) {
        map.set(item.id, item);
      }
    }

    return Array.from(map.values());
  }
}
