import { homedir } from 'node:os';
import { join } from 'node:path';
import { VALID_WISHER_MODES, type WisherConfig, type WisherMode } from '../shared/types.js';

export const DEFAULT_API_PREFIX = '/api/wisher';
export const DEFAULT_MODE: WisherMode = 'chat';

export function resolveConfig(rawConfig: Record<string, unknown> = {}): WisherConfig {
  const enabled = typeof rawConfig.enabled === 'boolean' ? rawConfig.enabled : true;

  const rawMode = rawConfig.defaultMode;
  const defaultMode: WisherMode =
    typeof rawMode === 'string' && VALID_WISHER_MODES.has(rawMode as WisherMode)
      ? (rawMode as WisherMode)
      : DEFAULT_MODE;

  const autoProvisionSessions =
    typeof rawConfig.autoProvisionSessions === 'boolean' ? rawConfig.autoProvisionSessions : true;

  const restrictMdToWorkspace =
    typeof rawConfig.restrictMdToWorkspace === 'boolean' ? rawConfig.restrictMdToWorkspace : true;

  let apiPrefix = typeof rawConfig.apiPrefix === 'string' ? rawConfig.apiPrefix.trim() : DEFAULT_API_PREFIX;
  if (!apiPrefix.startsWith('/')) apiPrefix = `/${apiPrefix}`;
  apiPrefix = apiPrefix.replace(/\/+$/, '') || DEFAULT_API_PREFIX;

  const dshHome = process.env.DSH_HOME ?? join(homedir(), '.dsh');
  const defaultStatePath = join(dshHome, 'wisher-state.json');
  const stateFilePath =
    typeof rawConfig.stateFilePath === 'string' && rawConfig.stateFilePath.trim().length > 0
      ? rawConfig.stateFilePath.trim()
      : defaultStatePath;

  return {
    enabled,
    defaultMode,
    autoProvisionSessions,
    restrictMdToWorkspace,
    apiPrefix,
    stateFilePath,
  };
}
