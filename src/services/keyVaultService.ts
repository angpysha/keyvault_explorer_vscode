import { SecretClient } from "@azure/keyvault-secrets";
import { AzureAccountAuth } from "../auth/azureAccountAuth";
import { SecretItem, SecretVersionItem, VaultItem } from "../types";
import { normalizeVaultUri } from "../utils/formatters";

interface ArmVaultListResponse {
  value: Array<{
    id: string;
    name: string;
    location?: string;
    properties?: {
      vaultUri?: string;
    };
  }>;
}

export class KeyVaultService {
  public constructor(private readonly auth: AzureAccountAuth) {}

  public async listVaults(subscriptionId: string, tenantId?: string): Promise<VaultItem[]> {
    const token = await this.auth.getAccessToken("https://management.azure.com/.default", tenantId);
    const url = `https://management.azure.com/subscriptions/${subscriptionId}/providers/Microsoft.KeyVault/vaults?api-version=2023-07-01`;
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to list Key Vaults. HTTP ${response.status}.`);
    }

    const data = (await response.json()) as ArmVaultListResponse;
    return data.value
      .map((item) => ({
        id: item.id,
        name: item.name,
        location: item.location,
        subscriptionId,
        vaultUri: item.properties?.vaultUri ?? "",
        tenantId
      }))
      .filter((item) => item.vaultUri.length > 0);
  }

  public async listSecrets(vaultUri: string, tenantId?: string): Promise<SecretItem[]> {
    const client = this.createSecretClient(vaultUri, tenantId);
    const results: SecretItem[] = [];
    for await (const secret of client.listPropertiesOfSecrets()) {
      results.push({
        name: secret.name,
        vaultUri,
        tenantId,
        enabled: secret.enabled,
        updatedOn: secret.updatedOn
      });
    }

    return results.sort((a, b) => a.name.localeCompare(b.name));
  }

  public async listSecretVersions(
    vaultUri: string,
    secretName: string,
    tenantId?: string
  ): Promise<SecretVersionItem[]> {
    const client = this.createSecretClient(vaultUri, tenantId);
    const versions: SecretVersionItem[] = [];
    for await (const version of client.listPropertiesOfSecretVersions(secretName)) {
      if (!version.version) {
        continue;
      }

      versions.push({
        name: secretName,
        version: version.version,
        vaultUri,
        tenantId,
        enabled: version.enabled,
        createdOn: version.createdOn,
        updatedOn: version.updatedOn
      });
    }

    return versions.sort((a, b) => {
      const aTime = a.updatedOn?.getTime() ?? 0;
      const bTime = b.updatedOn?.getTime() ?? 0;
      return bTime - aTime;
    });
  }

  public async getSecretVersionValue(
    vaultUri: string,
    secretName: string,
    version: string,
    tenantId?: string
  ): Promise<string> {
    const client = this.createSecretClient(vaultUri, tenantId);
    const response = await client.getSecret(secretName, { version });
    if (!response.value) {
      throw new Error("Secret version has empty value.");
    }

    return response.value;
  }

  private createSecretClient(vaultUri: string, tenantId?: string): SecretClient {
    return new SecretClient(normalizeVaultUri(vaultUri), this.auth.createKeyVaultCredential(tenantId));
  }
}
