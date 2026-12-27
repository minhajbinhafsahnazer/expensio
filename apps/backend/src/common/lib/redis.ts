import net from 'node:net';
import tls from 'node:tls';
import { env } from '../../config/environment.js';
import { logger } from './logger.js';

export interface RedisClient {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds: number): Promise<void>;
  incr(key: string): Promise<number>;
}

interface ParsedRedisUrl {
  host: string;
  port: number;
  tls: boolean;
  password?: string;
  username?: string;
  db?: number;
}

function parseRedisUrl(rawUrl: string): ParsedRedisUrl | null {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'redis:' && u.protocol !== 'rediss:') return null;
    const dbNum = u.pathname && u.pathname.length > 1 ? Number(u.pathname.slice(1)) : 0;
    return {
      host: u.hostname || 'localhost',
      port: u.port ? Number(u.port) : 6379,
      tls: u.protocol === 'rediss:',
      username: u.username ? decodeURIComponent(u.username) : undefined,
      password: u.password ? decodeURIComponent(u.password) : undefined,
      db: Number.isFinite(dbNum) && dbNum > 0 ? dbNum : 0,
    };
  } catch {
    return null;
  }
}

function encodeCommand(args: string[]): Buffer {
  const chunks: Buffer[] = [Buffer.from(`*${args.length}\r\n`, 'utf8')];
  for (const arg of args) {
    const buf = Buffer.from(arg, 'utf8');
    chunks.push(Buffer.from(`$${buf.length}\r\n`, 'utf8'), buf, Buffer.from('\r\n', 'utf8'));
  }
  return Buffer.concat(chunks);
}

type RespValue = string | number | null;

function tryParseResp(buffer: Buffer): { value: RespValue; bytesConsumed: number } | null {
  const crlfIdx = buffer.indexOf('\r\n');
  if (crlfIdx === -1) return null;

  const prefix = String.fromCharCode(buffer[0]);
  const line = buffer.subarray(1, crlfIdx).toString('utf8');

  if (prefix === '+') {
    return { value: line, bytesConsumed: crlfIdx + 2 };
  }
  if (prefix === '-') {
    throw new Error(line);
  }
  if (prefix === ':') {
    return { value: Number(line), bytesConsumed: crlfIdx + 2 };
  }
  if (prefix === '$') {
    const len = Number(line);
    if (len === -1) {
      return { value: null, bytesConsumed: crlfIdx + 2 };
    }
    const endIdx = crlfIdx + 2 + len;
    if (buffer.length < endIdx + 2) return null;
    return {
      value: buffer.subarray(crlfIdx + 2, endIdx).toString('utf8'),
      bytesConsumed: endIdx + 2,
    };
  }
  throw new Error(`Unsupported RESP prefix: ${prefix}`);
}

const COMMAND_TIMEOUT_MS = 1_500;

async function sendRedisCommand(config: ParsedRedisUrl, args: string[]): Promise<RespValue> {
  return new Promise((resolve, reject) => {
    const socket = config.tls
      ? tls.connect({ host: config.host, port: config.port, servername: config.host })
      : net.createConnection({ host: config.host, port: config.port });
    let recvBuffer = Buffer.alloc(0);
    let settled = false;

    const cleanup = () => {
      socket.removeAllListeners();
      socket.destroy();
    };

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    const succeed = (val: RespValue) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(val);
    };

    socket.setTimeout(COMMAND_TIMEOUT_MS);
    socket.on('timeout', () => fail(new Error('Redis command timed out')));
    socket.on('error', (err) => fail(err));

    const commands: string[][] = [];
    if (config.password) {
      commands.push(config.username ? ['AUTH', config.username, config.password] : ['AUTH', config.password]);
    }
    if (config.db && config.db > 0) {
      commands.push(['SELECT', String(config.db)]);
    }
    commands.push(args);

    let expectedReplies = commands.length;

    const connectEvent = config.tls ? 'secureConnect' : 'connect';
    socket.on(connectEvent, () => {
      const payload = Buffer.concat(commands.map(encodeCommand));
      socket.write(payload);
    });

    socket.on('data', (chunk: Buffer) => {
      recvBuffer = Buffer.concat([recvBuffer, chunk]);
      try {
        while (expectedReplies > 0) {
          const parsed = tryParseResp(recvBuffer);
          if (!parsed) break;
          recvBuffer = recvBuffer.subarray(parsed.bytesConsumed);
          expectedReplies -= 1;
          if (expectedReplies === 0) {
            succeed(parsed.value);
            return;
          }
        }
      } catch (err) {
        fail(err instanceof Error ? err : new Error(String(err)));
      }
    });
  });
}

function createRedisClient(): RedisClient | null {
  if (!env.REDIS_URL) {
    logger.debug('[redis] REDIS_URL not set — AI tool caching disabled');
    return null;
  }

  const parsed = parseRedisUrl(env.REDIS_URL);
  if (!parsed) {
    logger.warning('[redis] Invalid REDIS_URL — AI tool caching disabled');
    return null;
  }

  return {
    async get(key: string): Promise<string | null> {
      const val = await sendRedisCommand(parsed, ['GET', key]);
      return val === null ? null : String(val);
    },
    async set(key: string, value: string, ttlSeconds: number): Promise<void> {
      await sendRedisCommand(parsed, ['SET', key, value, 'EX', String(Math.max(1, Math.floor(ttlSeconds)))]);
    },
    async incr(key: string): Promise<number> {
      const val = await sendRedisCommand(parsed, ['INCR', key]);
      return Number(val ?? 1);
    },
  };
}

export const redisClient: RedisClient | null = createRedisClient();
