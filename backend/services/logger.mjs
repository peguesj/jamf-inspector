/**
 * Logger Service
 */

export const LogScope = {
  SYSTEM: 'SYSTEM',
  JAMF: 'JAMF',
  AUTH: 'AUTH',
  API: 'API',
  ERROR: 'ERROR'
};

class Logger {
  debug(scope, message, data = {}) {
    console.log(`[${scope}] DEBUG: ${message}`, data);
  }
  
  info(scope, message, data = {}) {
    console.log(`[${scope}] INFO: ${message}`, data);
  }
  
  warn(scope, message, data = {}) {
    console.warn(`[${scope}] WARN: ${message}`, data);
  }
  
  error(scope, message, data = {}) {
    console.error(`[${scope}] ERROR: ${message}`, data);
  }
}

export const logger = new Logger();