/**
 * Windows scheduled task that runs `npm run update` every few hours.
 *
 *   npm run schedule                 -> shows whether the task exists
 *   npm run schedule -- --install    -> creates it (every 3 h; --hours 6 to change)
 *   npm run schedule -- --remove     -> deletes it
 *
 * The task runs update.cmd through update-hidden.vbs, so no console window pops up.
 * The output is appended to data/update.log.
 * It only runs while you are logged in, so no password is needed.
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { ROOT } from './config.ts';

export const TASK_NAME = 'TFT Meta local - actualizar';
const SCRIPT = path.join(ROOT, 'update-hidden.vbs');

/** Arguments for schtasks /Create: every `hours` hours, starting at the next full hour. */
export function createArgs(hours: number, now = new Date()): string[] {
  const start = new Date(now);
  start.setHours(now.getHours() + 1, 0, 0, 0);
  const time = `${String(start.getHours()).padStart(2, '0')}:00`;
  return ['/Create', '/F', '/TN', TASK_NAME, '/TR', `wscript.exe "${SCRIPT}"`, '/SC', 'HOURLY', '/MO', String(hours), '/ST', time];
}

function schtasks(args: string[]): string {
  return execFileSync('schtasks', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function main(): void {
  const { values } = parseArgs({
    options: {
      install: { type: 'boolean', default: false },
      remove: { type: 'boolean', default: false },
      hours: { type: 'string', default: '3' },
    },
  });
  if (process.platform !== 'win32') throw new Error('La tarea programada solo está preparada para Windows.');

  if (values.install) {
    const hours = Number(values.hours);
    if (!(hours >= 1 && hours <= 23)) throw new Error('--hours debe estar entre 1 y 23');
    schtasks(createArgs(hours));
    console.log(`Tarea "${TASK_NAME}" creada: npm run update cada ${hours} h. Registro en data/update.log.`);
    return;
  }
  if (values.remove) {
    schtasks(['/Delete', '/F', '/TN', TASK_NAME]);
    console.log(`Tarea "${TASK_NAME}" eliminada.`);
    return;
  }
  try {
    const info = schtasks(['/Query', '/TN', TASK_NAME, '/FO', 'LIST', '/V']);
    const pick = (label: RegExp) => info.split('\n').find((l) => label.test(l))?.trim();
    // Labels depend on the Windows language and may come with broken accents, so match loosely
    console.log([pick(/^(Next Run Time|Hora pr.xima ejecuci)/i), pick(/^(Last Run Time|Hora de la .ltima ejecuci|Hora .ltima ejecuci)/i), pick(/^(Last Result|.ltimo resultado)/i)]
      .filter(Boolean).join('\n') || info);
  } catch {
    console.log(`No existe la tarea "${TASK_NAME}". Créala con: npm run schedule -- --install`);
  }
}

if (import.meta.main) {
  try {
    main();
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  }
}
