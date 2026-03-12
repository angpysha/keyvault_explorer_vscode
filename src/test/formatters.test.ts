import { strict as assert } from "node:assert";
import { describe, it } from "mocha";
import { formatVersionMetadata, normalizeVaultUri } from "../utils/formatters";

describe("formatters", () => {
  it("normalizeVaultUri removes trailing slash", () => {
    assert.equal(normalizeVaultUri("https://demo.vault.azure.net/"), "https://demo.vault.azure.net");
  });

  it("normalizeVaultUri keeps uri without slash", () => {
    assert.equal(normalizeVaultUri("https://demo.vault.azure.net"), "https://demo.vault.azure.net");
  });

  it("formatVersionMetadata renders all expected fields", () => {
    const text = formatVersionMetadata({
      name: "apiKey",
      version: "1234",
      vaultUri: "https://demo.vault.azure.net",
      enabled: true,
      createdOn: new Date("2025-01-01T00:00:00.000Z"),
      updatedOn: new Date("2025-01-02T00:00:00.000Z")
    });

    assert.match(text, /Secret: apiKey/);
    assert.match(text, /Version: 1234/);
    assert.match(text, /Enabled: true/);
    assert.match(text, /Created: 2025-01-01T00:00:00.000Z/);
  });
});
