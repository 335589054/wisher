import { homedir } from 'node:os';
import { join } from 'node:path';
import {
  VALID_WISHER_MODES,
  VALID_WISHER_PERMISSIONS,
  VALID_WISHER_PROMPT_STYLES,
  type WisherConfig,
  type WisherMode,
  type WisherPermissionMode,
  type WisherPromptStyle,
} from '../shared/types.js';

export const DEFAULT_API_PREFIX = '/api/wisher';
export const DEFAULT_MODE: WisherMode = 'chat';
export const DEFAULT_PERMISSION_MODE: WisherPermissionMode = 'read-only';
export const DEFAULT_PROMPT_STYLE: WisherPromptStyle = 'default';

export function resolveConfig(rawConfig: Record<string, unknown> = {}): WisherConfig {
  const enabled = typeof rawConfig.enabled === 'boolean' ? rawConfig.enabled : true;

  const rawMode = rawConfig.defaultMode;
  const defaultMode: WisherMode =
    typeof rawMode === 'string' && VALID_WISHER_MODES.has(rawMode as WisherMode)
      ? (rawMode as WisherMode)
      : DEFAULT_MODE;

  const rawPermission = rawConfig.defaultPermissionMode;
  const defaultPermissionMode: WisherPermissionMode =
    typeof rawPermission === 'string' &&
    VALID_WISHER_PERMISSIONS.has(rawPermission as WisherPermissionMode)
      ? (rawPermission as WisherPermissionMode)
      : DEFAULT_PERMISSION_MODE;

  const rawPromptStyle = rawConfig.defaultPromptStyle;
  const defaultPromptStyle: WisherPromptStyle =
    typeof rawPromptStyle === 'string' &&
    VALID_WISHER_PROMPT_STYLES.has(rawPromptStyle as WisherPromptStyle)
      ? (rawPromptStyle as WisherPromptStyle)
      : DEFAULT_PROMPT_STYLE;

  const autoProvisionSessions =
    typeof rawConfig.autoProvisionSessions === 'boolean' ? rawConfig.autoProvisionSessions : false;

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
    defaultPermissionMode,
    defaultPromptStyle,
    autoProvisionSessions,
    restrictMdToWorkspace,
    apiPrefix,
    stateFilePath,
  };
}
