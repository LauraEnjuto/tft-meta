import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DB_PATH = path.join(ROOT, 'data', 'tft.db');

const envFile = path.join(ROOT, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

/** TFT queues we care about (Riot API queue_id). */
export const QUEUES = {
  RANKED: 1100, // Ranked Solo Q
  DOUBLE_UP: 1160, // Ranked Double Up
} as const;
/** Share of the key's rate limits the collector uses: the rest is kept for the web's player search. */
export const COLLECTOR_RATE_SHARE = 0.8;
export const WANTED_QUEUES = new Set<number>([QUEUES.RANKED, QUEUES.DOUBLE_UP]);

/** Platform -> routing region for match-v1. */
const PLATFORM_TO_REGION: Record<string, string> = {
  euw1: 'europe', eun1: 'europe', tr1: 'europe', ru: 'europe', me1: 'europe',
  na1: 'americas', br1: 'americas', la1: 'americas', la2: 'americas',
  kr: 'asia', jp1: 'asia',
  oc1: 'sea', sg2: 'sea', tw2: 'sea', vn2: 'sea', ph2: 'sea', th2: 'sea',
};

/** Apex leagues, plus Diamond I and II (fetched by division while the apex ladder is small). */
export type Tier = 'challenger' | 'grandmaster' | 'master' | 'diamond1' | 'diamond2';
export const TIERS: Tier[] = ['challenger', 'grandmaster', 'master', 'diamond1', 'diamond2'];

export interface Config {
  apiKey: string;
  platform: string;
  region: string;
  tiers: Tier[];
  rateLimits: { limit: number; windowMs: number }[];
}

export function parseRateLimits(spec: string): { limit: number; windowMs: number }[] {
  return spec
    .split(',')
    .map((p) => p.trim().split(':').map(Number))
    .filter(([l, s]) => l > 0 && s > 0)
    .map(([limit, seconds]) => ({ limit, windowMs: seconds * 1000 }));
}

export function loadConfig(): Config {
  const apiKey = process.env.RIOT_API_KEY?.trim() ?? '';
  if (!apiKey || apiKey.includes('xxxx')) {
    throw new Error(
      'Falta RIOT_API_KEY. Copia .env.example a .env y pon tu clave de https://developer.riotgames.com',
    );
  }
  const platform = (process.env.RIOT_PLATFORM ?? 'euw1').toLowerCase();
  const region = PLATFORM_TO_REGION[platform];
  if (!region) throw new Error(`RIOT_PLATFORM desconocido: ${platform}`);

  const tiers = (process.env.RIOT_TIERS ?? TIERS.join(','))
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter((t): t is Tier => (TIERS as string[]).includes(t));

  return {
    apiKey,
    platform,
    region,
    tiers,
    rateLimits: parseRateLimits(process.env.RIOT_RATE_LIMITS ?? '20:1,100:120'),
  };
}
