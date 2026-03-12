import { SecretVersionItem } from "../types";

export function formatVersionMetadata(version: SecretVersionItem): string {
  const created = version.createdOn?.toISOString() ?? "n/a";
  const updated = version.updatedOn?.toISOString() ?? "n/a";
  const enabled = String(version.enabled ?? true);

  return [
    `Secret: ${version.name}`,
    `Version: ${version.version}`,
    `Vault URL: ${version.vaultUri}`,
    `Enabled: ${enabled}`,
    `Created: ${created}`,
    `Updated: ${updated}`
  ].join("\n");
}

export function normalizeVaultUri(uri: string): string {
  return uri.endsWith("/") ? uri.slice(0, -1) : uri;
}
