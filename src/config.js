// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema` and normalized here so the rest of the code never has to deal
// with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  host: '',
  port: 17481, // Domintell LightProtocol default port
  username: '',
  password: '',
  outputs: '',
};

/**
 * Merge the user config with the defaults and force the types (a form can
 * deliver numbers as strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const port = Number(raw.port ?? DEFAULT_CONFIG.port);
  return {
    host: String(raw.host ?? DEFAULT_CONFIG.host).trim(),
    port: Number.isInteger(port) && port > 0 && port < 65536 ? port : DEFAULT_CONFIG.port,
    username: String(raw.username ?? DEFAULT_CONFIG.username).trim(),
    password: String(raw.password ?? DEFAULT_CONFIG.password),
    outputs: String(raw.outputs ?? DEFAULT_CONFIG.outputs),
  };
}
