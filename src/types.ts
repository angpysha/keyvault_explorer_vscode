export interface SubscriptionItem {
  id: string;
  name: string;
  tenantId?: string;
}

export interface TenantItem {
  id: string;
  name: string;
  defaultDomain?: string;
}

export interface VaultItem {
  id: string;
  name: string;
  location?: string;
  subscriptionId: string;
  vaultUri: string;
  tenantId?: string;
}

export interface SecretItem {
  name: string;
  vaultUri: string;
  tenantId?: string;
  enabled?: boolean;
  updatedOn?: Date;
}

export interface SecretVersionItem {
  name: string;
  version: string;
  vaultUri: string;
  tenantId?: string;
  enabled?: boolean;
  createdOn?: Date;
  updatedOn?: Date;
}
