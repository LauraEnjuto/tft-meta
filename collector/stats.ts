/** Quick summary of what's in the database: npm run stats */
import { existsSync } from 'node:fs';
import { DB_PATH } from './config.ts';
import { openDb } from './db.ts';

if (!existsSync(DB_PATH)) {
  console.log('Aún no hay base de datos. Ejecuta primero: npm run collect');
  process.exit(0);
}
const db = openDb(DB_PATH);

const players = db.prepare(`SELECT ladder_queue, tier, COUNT(*) n FROM players GROUP BY 1, 2 ORDER BY 1, 2`).all();
console.log('\nJugadores rastreados:');
console.table(players);

const byPatch = db
  .prepare(
    `SELECT set_number AS "set", patch, mode, COUNT(*) AS partidas,
            datetime(MIN(game_datetime)/1000, 'unixepoch') AS desde,
            datetime(MAX(game_datetime)/1000, 'unixepoch') AS hasta
     FROM matches GROUP BY 1, 2, 3 ORDER BY 1 DESC, 2 DESC, 3`,
  )
  .all();
console.log('Partidas por set, parche y modo:');
console.table(byPatch);

const skipped = db.prepare(`SELECT reason, COUNT(*) n FROM skipped_matches GROUP BY 1 ORDER BY 2 DESC`).all();
if (skipped.length) {
  console.log('Partidas descartadas:');
  console.table(skipped);
}
db.close();
