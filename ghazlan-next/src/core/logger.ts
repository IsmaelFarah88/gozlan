type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  module?: string;
  userId?: number;
  action?: string;
  [key: string]: unknown;
}

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const MIN_LEVEL: LogLevel = (process.env.LOG_LEVEL as LogLevel) || 'info';

function formatLog(entry: LogEntry): string {
  const { timestamp, level, message, module: mod, userId, action, ...rest } = entry;
  const prefix = `[${timestamp}] [${level.toUpperCase()}]`;
  const modStr = mod ? ` [${mod}]` : '';
  const userStr = userId ? ` [user:${userId}]` : '';
  const actionStr = action ? ` [${action}]` : '';
  const data = Object.keys(rest).length > 0 ? ` ${JSON.stringify(rest)}` : '';
  return `${prefix}${modStr}${userStr}${actionStr} ${message}${data}`;
}

function log(level: LogLevel, message: string, meta: Record<string, unknown> = {}) {
  if (LOG_LEVELS[level] < LOG_LEVELS[MIN_LEVEL]) return;

  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...meta,
  };

  if (level === 'error') {
    console.error(formatLog(entry));
  } else if (level === 'warn') {
    console.warn(formatLog(entry));
  } else {
    console.log(formatLog(entry));
  }
}

export const logger = {
  debug: (message: string, meta?: Record<string, unknown>) => log('debug', message, meta),
  info: (message: string, meta?: Record<string, unknown>) => log('info', message, meta),
  warn: (message: string, meta?: Record<string, unknown>) => log('warn', message, meta),
  error: (message: string, meta?: Record<string, unknown>) => log('error', message, meta),
  audit: (userId: number, action: string, meta?: Record<string, unknown>) =>
    log('info', action, { userId, action, ...meta }),
};
