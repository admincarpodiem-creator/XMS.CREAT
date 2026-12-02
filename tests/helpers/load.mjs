import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = fileURLToPath(new URL('../../', import.meta.url));

/** Charge des scripts navigateur classiques dans un contexte isolé et renvoie son `window`. */
export function loadScripts(files, extraGlobals = {}) {
  const ctx = vm.createContext({ console, Intl, Date, ...extraGlobals });
  ctx.window = ctx;
  for (const f of files) vm.runInContext(readFileSync(root + f, 'utf8'), ctx, { filename: f });
  return ctx;
}
