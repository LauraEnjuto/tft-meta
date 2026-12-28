/**
 * Hand-made positions for the comp boards, saved in data/board-positions.json.
 *
 *   GET /api/boards  -> { canEdit, boards }   (everyone)
 *   PUT /api/boards  -> saves or resets one stage of one comp (only from this computer)
 *
 * Only the person sitting at this computer can edit: requests from the network are refused
 * on the server, so hiding the button is not what protects it.
 */
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { ROOT } from './config.ts';

const BOARDS_FILE = path.join(ROOT, 'data', 'board-positions.json');
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);
const PROXY_HEADERS = ['x-forwarded-for', 'x-forwarded-host', 'x-real-ip', 'forwarded', 'cf-connecting-ip'];
const MAX_BODY = 10_000;
const ROWS = 4;
const COLUMNS = 7;

export const STAGES = ['early', 'mid', 'final'] as const;
export type Stage = (typeof STAGES)[number];
/** Champion id -> [row, column]; row 0 is the front. */
export type Positions = Record<string, [number, number]>;

export interface SavedBoard {
  /** Final units when it was saved: finds the comp again if its id changes. */
  units: string[];
  stages: Partial<Record<Stage, Positions>>;
}
export type SavedBoards = Record<string, SavedBoard>;

export interface BoardEdit {
  key: string;
  units: string[];
  stage: Stage;
  /** null goes back to the suggested positions. */
  positions: Positions | null;
}

type Request = Pick<IncomingMessage, 'headers'> & { socket: { remoteAddress?: string } };

function hostName(host: string | undefined): string {
  return (host ?? '').replace(/:\d+$/, '').toLowerCase();
}

/** True only for a page opened on this computer: not from the network, a tunnel or another site. */
export function isLocalRequest(req: Request): boolean {
  if (!LOOPBACK.has(req.socket.remoteAddress ?? '')) return false;
  if (!LOCAL_HOSTS.has(hostName(req.headers.host))) return false;
  if (PROXY_HEADERS.some((h) => req.headers[h] !== undefined)) return false;
  const origin = req.headers.origin;
  return origin === undefined || origin === `http://${req.headers.host}`;
}

const isId = (x: unknown): x is string => typeof x === 'string' && /^[A-Z]\w{1,60}$/.test(x);

/** The edit when it is well formed, else null. */
export function parseEdit(body: unknown): BoardEdit | null {
  const { key, units, stage, positions } = (body ?? {}) as Record<string, unknown>;
  if (typeof key !== 'string' || !/^(solo|double_up)\/[\w+#.-]{1,150}$/.test(key)) return null;
  if (!Array.isArray(units) || units.length > 12 || !units.every(isId)) return null;
  if (!STAGES.includes(stage as Stage)) return null;
  if (positions === null) return { key, units, stage: stage as Stage, positions };
  if (typeof positions !== 'object') return null;

  const entries = Object.entries(positions as object);
  const inRange = (n: unknown, max: number) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < max;
  const valid = entries.every(([id, p]) => isId(id) && Array.isArray(p) && p.length === 2 && inRange(p[0], ROWS) && inRange(p[1], COLUMNS));
  const hexes = new Set(entries.map(([, p]) => String(p)));
  if (!entries.length || entries.length > 12 || !valid || hexes.size !== entries.length) return null;
  return { key, units, stage: stage as Stage, positions: positions as Positions };
}

/** Saved boards with one edit applied. */
export function applyEdit(boards: SavedBoards, edit: BoardEdit): SavedBoards {
  const stages = { ...boards[edit.key]?.stages };
  if (edit.positions) stages[edit.stage] = edit.positions;
  else delete stages[edit.stage];
  const next = { ...boards, [edit.key]: { units: edit.units, stages } };
  if (!Object.keys(stages).length) delete next[edit.key];
  return next;
}

function readBoards(): SavedBoards {
  return existsSync(BOARDS_FILE) ? JSON.parse(readFileSync(BOARDS_FILE, 'utf8')) : {};
}

function writeBoards(boards: SavedBoards): void {
  // Through a temporary file: a crash halfway never loses the saved boards
  writeFileSync(`${BOARDS_FILE}.tmp`, `${JSON.stringify(boards, null, 1)}\n`);
  renameSync(`${BOARDS_FILE}.tmp`, BOARDS_FILE);
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > MAX_BODY) return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Connect-style middleware for Vite's dev and preview servers. */
export async function boardsMiddleware(req: IncomingMessage, res: ServerResponse, next: () => void): Promise<void> {
  if (new URL(req.url ?? '', 'http://localhost').pathname !== '/api/boards') return next();
  const send = (status: number, body: unknown) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(body));
  };
  try {
    const canEdit = isLocalRequest(req);
    if (req.method === 'GET') return send(200, { canEdit, boards: readBoards() });
    if (req.method !== 'PUT') return send(405, { error: 'method' });
    if (!canEdit) return send(403, { error: 'forbidden' });
    const edit = parseEdit(await readJson(req));
    if (!edit) return send(400, { error: 'bad_board' });
    const boards = applyEdit(readBoards(), edit);
    writeBoards(boards);
    send(200, { canEdit, boards });
  } catch (e) {
    console.error('Posiciones de los tableros:', e);
    send(500, { error: 'other' });
  }
}
