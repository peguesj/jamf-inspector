/**
 * Frontend Logger Client
 * Mirrors backend logging structure for consistent debugging
 */

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  FATAL = 4
}

export enum LogScope {
  SYSTEM = 'SYSTEM',
  AUTH = 'AUTH',
  PROXY = 'PROXY',
  API = 'API',
  CONFIG = 'CONFIG',
  JAMF = 'JAMF',
  ORCHESTRATION = 'ORCHESTRATION',
  VALIDATION = 'VALIDATION',
  UI = 'UI',
  CONNECTION = 'CONNECTION'
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  scope: LogScope;
  message: string;
  data?: any;
  correlationId?: string;
  stack?: string;
}

class FrontendLogger {
  private logs: LogEntry[] = [];
  private maxLogs = 500;
  private correlationCounter = 0;
  private listeners: ((logs: LogEntry[]) => void)[] = [];

  private formatTimestamp(): string {
    return new Date().toISOString();
  }

  private generateCorrelationId(): string {
    return `frontend-${Date.now()}-${++this.correlationCounter}`;
  }

  private addLog(level: LogLevel, scope: LogScope, message: string, data?: any, error?: Error): LogEntry {
    const entry: LogEntry = {
      timestamp: this.formatTimestamp(),
      level,
      scope,
      message,
      data: data ? (typeof data === 'object' ? JSON.parse(JSON.stringify(data)) : data) : undefined,
      correlationId: this.generateCorrelationId(),
      stack: error?.stack
    };

    this.logs.unshift(entry);
    
    // Keep only last maxLogs entries
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(0, this.maxLogs);
    }

    // Console output for development
    const levelNames = ['DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL'];
    const levelColors = ['color: #36d7b7', 'color: #32d74b', 'color: #ff9f0a', 'color: #ff453a', 'color: #af52de'];
    
    console.log(
      `%c[${levelNames[level]}] [${scope}] ${entry.timestamp} - ${message}`,
      levelColors[level],
      data ? data : '',
      error ? error : ''
    );

    // Notify listeners
    this.notifyListeners();

    return entry;
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => listener([...this.logs]));
  }

  debug(scope: LogScope, message: string, data?: any): LogEntry {
    return this.addLog(LogLevel.DEBUG, scope, message, data);
  }

  info(scope: LogScope, message: string, data?: any): LogEntry {
    return this.addLog(LogLevel.INFO, scope, message, data);
  }

  warn(scope: LogScope, message: string, data?: any): LogEntry {
    return this.addLog(LogLevel.WARN, scope, message, data);
  }

  error(scope: LogScope, message: string, data?: any, error?: Error): LogEntry {
    return this.addLog(LogLevel.ERROR, scope, message, data, error);
  }

  fatal(scope: LogScope, message: string, data?: any, error?: Error): LogEntry {
    return this.addLog(LogLevel.FATAL, scope, message, data, error);
  }

  getLogs(filters?: {
    level?: LogLevel;
    scope?: LogScope;
    since?: Date;
    limit?: number;
  }): LogEntry[] {
    let filteredLogs = [...this.logs];

    if (filters) {
      if (filters.level !== undefined) {
        filteredLogs = filteredLogs.filter(log => log.level >= filters.level!);
      }

      if (filters.scope) {
        filteredLogs = filteredLogs.filter(log => log.scope === filters.scope);
      }

      if (filters.since) {
        filteredLogs = filteredLogs.filter(log => 
          new Date(log.timestamp) >= filters.since!
        );
      }

      if (filters.limit) {
        filteredLogs = filteredLogs.slice(0, filters.limit);
      }
    }

    return filteredLogs;
  }

  clearLogs(): void {
    this.logs = [];
    this.info(LogScope.SYSTEM, 'Frontend logs cleared');
  }

  getStats() {
    const levels = this.logs.reduce((acc, log) => {
      const levelName = LogLevel[log.level];
      acc[levelName] = (acc[levelName] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const scopes = this.logs.reduce((acc, log) => {
      acc[log.scope] = (acc[log.scope] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalLogs: this.logs.length,
      maxLogs: this.maxLogs,
      levels,
      scopes,
      oldestLog: this.logs[this.logs.length - 1]?.timestamp,
      newestLog: this.logs[0]?.timestamp
    };
  }

  // Subscribe to log updates
  subscribe(listener: (logs: LogEntry[]) => void): () => void {
    this.listeners.push(listener);
    
    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }
}

// Global frontend logger instance
export const frontendLogger = new FrontendLogger();
