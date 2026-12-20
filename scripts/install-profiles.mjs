import {
  copyFileSync,
  existsSync,
  lstatSync,
  readFileSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..');
const DSH_HOME = process.env.DSH_HOME ?? join(homedir(), '.dsh');
const PNPM_CJS = join(
  DSH_HOME,
  'dsh-runtimes',
  'dsh-primary-runtime',
  'dependencies',
  'pnpm',
  'bin',
  'pnpm.cjs',
);

const PLUGIN_ID = 'wisher';
const PLUGIN_NAME = 'dsh-wisher';
const BEGIN_MARKER = '# --- BEGIN WISHER PLUGIN ---';
const END_MARKER = '# --- END WISHER PLUGIN ---';

const dryRun = process.argv.includes('--dry-run');

function toPosix(p) {
  return p.replace(/\\/g, '/');
}

function backupFile(filePath, stamp) {
  if (!existsSync(filePath)) return null;
  const bakPath = `${filePath}.bak-wisher-${stamp}`;
  if (!dryRun) {
    copyFileSync(filePath, bakPath);
  }
  return bakPath;
}

function buildPatchBlock() {
  return [
    BEGIN_MARKER,
    `- id: ${PLUGIN_ID}`,
    `  name: ${PLUGIN_NAME}`,
    '  config:',
    '    enabled: true',
    '    defaultMode: chat',
    '    defaultPermissionMode: read-only',
    '    defaultPromptStyle: default',
    '    autoProvisionSessions: false',
    '    restrictMdToWorkspace: true',
    '    apiPrefix: /api/wisher',
    END_MARKER,
  ].join('\n');
}

function updateCordisPatch(patchPath) {
  const existing = existsSync(patchPath) ? readFileSync(patchPath, 'utf8') : '';
  const block = buildPatchBlock();
  const startIdx = existing.indexOf(BEGIN_MARKER);
  const endIdx = existing.indexOf(END_MARKER);

  let next;
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    const before = existing.slice(0, startIdx).replace(/\s+$/, '');
    const after = existing.slice(endIdx + END_MARKER.length).replace(/^\s+/, '');
    next = [before, block, after].filter(Boolean).join('\n\n') + '\n';
  } else {
    const trimmed = existing.replace(/\s+$/, '');
    next = trimmed ? `${trimmed}\n\n${block}\n` : `${block}\n`;
  }

  if (!dryRun) {
    writeFileSync(patchPath, next, 'utf8');
  }
}

function updateProfilePackageJson(pkgPath) {
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  pkg.dependencies = pkg.dependencies && typeof pkg.dependencies === 'object' ? { ...pkg.dependencies } : {};
  pkg.dependencies[PLUGIN_NAME] = `link:${toPosix(REPO_ROOT)}`;

  pkg.dsh = pkg.dsh && typeof pkg.dsh === 'object' ? { ...pkg.dsh } : {};
  pkg.dsh.profile = pkg.dsh.profile && typeof pkg.dsh.profile === 'object' ? { ...pkg.dsh.profile } : {};
  const currentBundles = Array.isArray(pkg.dsh.profile.bundles) ? [...pkg.dsh.profile.bundles] : [];
  if (!currentBundles.includes(PLUGIN_NAME)) {
    currentBundles.push(PLUGIN_NAME);
  }
  pkg.dsh.profile.bundles = currentBundles;

  if (!dryRun) {
    writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
  }
}

function linkNodeModulesDirect(profileDir) {
  if (dryRun) return;
  const targetLink = join(profileDir, 'node_modules', PLUGIN_NAME);
  try {
    const st = lstatSync(targetLink);
    if (st.isSymbolicLink()) unlinkSync(targetLink);
  } catch {
    // not present
  }
  if (!existsSync(targetLink)) {
    symlinkSync(REPO_ROOT, targetLink, 'junction');
  }
}

function installProfile(profileName, stamp) {
  const profileDir = join(DSH_HOME, 'profiles', profileName);
  if (!existsSync(profileDir)) {
    console.log(`[skip] profile "${profileName}" not found at ${profileDir}`);
    return false;
  }

  const pkgPath = join(profileDir, 'package.json');
  const patchPath = join(profileDir, 'cordis.patch.yml');

  const pkgBak = backupFile(pkgPath, stamp);
  const patchBak = backupFile(patchPath, stamp);
  console.log(`[${dryRun ? 'dry-run' : 'backup'}] ${profileName}: ${pkgBak}, ${patchBak}`);

  updateProfilePackageJson(pkgPath);
  updateCordisPatch(patchPath);

  if (dryRun) {
    console.log(`[dry-run] would link ${PLUGIN_NAME} -> ${REPO_ROOT} in ${profileDir}`);
    return true;
  }

  let pnpmOk = false;
  if (existsSync(PNPM_CJS)) {
    try {
      console.log(`[pnpm] installing ${profileName} via ${PNPM_CJS}...`);
      execFileSync(process.execPath, [PNPM_CJS, 'install', '--prefer-offline', '--force'], {
        cwd: profileDir,
        stdio: 'inherit',
      });
      pnpmOk = true;
    } catch (err) {
      console.warn(`[pnpm] install failed in ${profileName}: ${err.message}`);
    }
  }

  if (!pnpmOk) {
    console.log(`[link] creating direct junction link in ${profileName}/node_modules...`);
    linkNodeModulesDirect(profileDir);
  }

  return true;
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
for (const profileName of ['desktop', 'web']) {
  installProfile(profileName, stamp);
}
console.log(dryRun ? '[dry-run] complete.' : '[done] DSH profiles updated with dsh-wisher.');
