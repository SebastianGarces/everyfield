import { randomBytes } from "node:crypto";
import { assertLocalSettings } from "../../../../tests/support/test-settings.mts";

export function identityDefaults(present) {
  const key = () => randomBytes(32).toString("hex");
  const unreachable = "postgres://preview-unconfigured@127.0.0.1:1/unconfigured";
  const defaults = {
    IDENTITY_DATABASE_URL: unreachable,
    IDENTITY_AUTH_DATABASE_URL: unreachable,
    IDENTITY_SECRET: key(),
    IDENTITY_MAIL_KEY: key(),
    IDENTITY_ADDRESS_KEY: key(),
    IDENTITY_MAIL_FROM: "preview@example.test",
  };
  return Object.fromEntries(Object.entries(defaults).filter(([name]) => !present[name]));
}

export function composePreviewEnv(env, fixed, configEnv = {}) {
  for (const source of [env, fixed, configEnv]) assertLocalSettings(source);
  return { ...identityDefaults(env), ...env, IDENTITY_ORIGIN: "${PREVIEW_URL}", ...fixed, ...configEnv };
}
