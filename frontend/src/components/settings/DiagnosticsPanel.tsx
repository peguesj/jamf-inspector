import React, { useState, useRef, useEffect } from 'react';
import { Card } from '@heroui/react';
import { FaBug, FaDownload, FaTrash, FaExpand, FaCompress, FaChevronUp, FaChevronDown, FaFilter } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  component?: string;
  scope?: 'diagnostic' | 'settings' | 'general';
}

interface LogFilter {
  level: LogLevel;
  scope: 'all' | 'diagnostic' | 'settings' | 'general';
  component: 'all' | 'console' | 'network' | 'backend';
  excludePatterns: string[];
  includePatterns: string[];
  excludeUrls: string[];
  excludeMessages: string[];
}

interface DiagnosticsPanelProps {
  showDebugLog: boolean;
  onToggleDebugLog: (show: boolean) => void;
  fullWidth?: boolean;
  hideSettings?: boolean;
  logTheme?: 'light' | 'dark';
  onThemeChange?: (theme: 'light' | 'dark') => void;
}

const DiagnosticsPanel: React.FC<DiagnosticsPanelProps> = ({
  showDebugLog,
  onToggleDebugLog,
  fullWidth = false,
  hideSettings = false,
  logTheme: externalLogTheme,
  onThemeChange
}) => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [internalLogTheme, setInternalLogTheme] = useState<'light' | 'dark'>('light');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  
  // Default filter with common exclusions
  const [filter, setFilter] = useState<LogFilter>({
    level: 'info',
    scope: 'all',
    component: 'all',
    excludePatterns: [],
    includePatterns: [],
    excludeUrls: ['/api/logs'],
    excludeMessages: ['Failed to fetch backend logs']
  });
  
  // Use external theme if provided, otherwise use internal state
  const logTheme = externalLogTheme ?? internalLogTheme;
  const setLogTheme = onThemeChange ?? setInternalLogTheme;
  const [isExpanded, setIsExpanded] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [logHeight, setLogHeight] = useState(300);
  const [isDragging, setIsDragging] = useState(false);
  const logContainerRef = useRef<HTMLDivElement>(null);
  const resizeRef = useRef<HTMLDivElement>(null);

  // Capture real console logs, network requests, and backend logs
  useEffect(() => {
    const initialLogs: LogEntry[] = [];

    // Capture existing console methods
    const originalConsole = {
      log: console.log,
      info: console.info,
      warn: console.warn,
      error: console.error,
      debug: console.debug
    };

    // Override console methods to capture logs
    const createLogCapture = (level: LogLevel, originalMethod: any) => {
      return (...args: any[]) => {
        const message = args.map(arg => 
          typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
        ).join(' ');
        
        // Determine scope based on message content
        let scope: 'diagnostic' | 'settings' | 'general' = 'general';
        const lowerMessage = message.toLowerCase();
        if (lowerMessage.includes('diagnostic') || lowerMessage.includes('test') || lowerMessage.includes('api') || lowerMessage.includes('connection')) {
          scope = 'diagnostic';
        } else if (lowerMessage.includes('setting') || lowerMessage.includes('config') || lowerMessage.includes('jamf') || lowerMessage.includes('server')) {
          scope = 'settings';
        }
        
        const logEntry: LogEntry = {
          timestamp: new Date().toISOString(),
          level,
          message,
          component: 'Console',
          scope
        };
        
        setLogs(prev => [logEntry, ...prev].slice(0, 1000)); // Keep last 1000 logs
        originalMethod.apply(console, args);
      };
    };

    console.log = createLogCapture('info', originalConsole.log);
    console.info = createLogCapture('info', originalConsole.info);
    console.warn = createLogCapture('warn', originalConsole.warn);
    console.error = createLogCapture('error', originalConsole.error);
    console.debug = createLogCapture('debug', originalConsole.debug);

    // Capture network requests
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      const [url, options] = args;
      const startTime = Date.now();
      
      try {
        const response = await originalFetch(...args);
        const duration = Date.now() - startTime;
        
        // Determine scope based on URL
        let scope: 'diagnostic' | 'settings' | 'general' = 'general';
        const urlStr = String(url).toLowerCase();
        if (urlStr.includes('/api/jamf/test') || urlStr.includes('/api/health') || urlStr.includes('/api/endpoints') || urlStr.includes('diagnostic')) {
          scope = 'diagnostic';
        } else if (urlStr.includes('/api/config') || urlStr.includes('/api/server') || urlStr.includes('setting') || urlStr.includes('connection')) {
          scope = 'settings';
        }

        const logEntry: LogEntry = {
          timestamp: new Date().toISOString(),
          level: response.ok ? 'info' : 'error',
          message: `${options?.method || 'GET'} ${url} → ${response.status} (${duration}ms)`,
          component: 'Network',
          scope
        };
        
        setLogs(prev => [logEntry, ...prev].slice(0, 1000));
        return response;
      } catch (error) {
        const duration = Date.now() - startTime;
        const logEntry: LogEntry = {
          timestamp: new Date().toISOString(),
          level: 'error',
          message: `${options?.method || 'GET'} ${url} → Failed (${duration}ms): ${error}`,
          component: 'Network'
        };
        
        setLogs(prev => [logEntry, ...prev].slice(0, 1000));
        throw error;
      }
    };

    // Function to fetch backend logs
    const fetchBackendLogs = async () => {
      try {
        const response = await originalFetch('/api/logs?limit=100');
        if (response.ok) {
          const data = await response.json();
          
          // Convert backend log format to frontend format
          const backendLogs: LogEntry[] = data.logs.map((log: any) => {
            let scope: 'diagnostic' | 'settings' | 'general' = 'general';
            
            // Map backend scopes to frontend scopes
            if (log.scope === 'AUTH' || log.scope === 'API' || log.scope === 'PROXY' || log.scope === 'JAMF' || log.scope === 'ORCHESTRATION' || log.scope === 'VALIDATION') {
              scope = 'diagnostic';
            } else if (log.scope === 'CONFIG' || log.scope === 'SYSTEM') {
              scope = 'settings';
            }
            
            // Map backend log levels to frontend log levels
            const levelMap: Record<number, LogLevel> = {
              0: 'debug',
              1: 'info', 
              2: 'warn',
              3: 'error',
              4: 'error' // fatal -> error
            };
            
            return {
              timestamp: log.timestamp,
              level: levelMap[log.level] || 'info',
              message: `[${log.scope}] ${log.message}${log.data ? ` | ${JSON.stringify(log.data)}` : ''}${log.correlationId ? ` (${log.correlationId})` : ''}`,
              component: 'Backend',
              scope
            };
          });
          
          // Add backend logs to the beginning of the log list
          setLogs(prev => [...backendLogs, ...prev].slice(0, 1000));
        }
      } catch (error) {
        console.warn('Failed to fetch backend logs:', error);
      }
    };

    // Initial backend log fetch
    fetchBackendLogs();

    // Poll for new backend logs every 2 seconds when debug log is visible
    let interval: NodeJS.Timeout;
    if (showDebugLog) {
      interval = setInterval(fetchBackendLogs, 2000);
    }

    // Add initial startup logs
    initialLogs.push({
      timestamp: new Date().toISOString(),
      level: 'info',
      message: 'Debug logging started (frontend + backend)',
      component: 'DiagnosticsPanel'
    });

    setLogs(prev => [...initialLogs, ...prev]);

    // Cleanup on unmount
    return () => {
      console.log = originalConsole.log;
      console.info = originalConsole.info;
      console.warn = originalConsole.warn;
      console.error = originalConsole.error;
      console.debug = originalConsole.debug;
      window.fetch = originalFetch;
      if (interval) clearInterval(interval);
    };
  }, [showDebugLog]);

  // Advanced filtering logic
  const filteredLogs = logs.filter(log => {
    const levels = ['debug', 'info', 'warn', 'error'];
    const currentLevelIndex = levels.indexOf(filter.level);
    const logLevelIndex = levels.indexOf(log.level);
    
    // Filter by log level
    const passesLevelFilter = logLevelIndex >= currentLevelIndex;
    
    // Filter by scope
    const passesScopeFilter = filter.scope === 'all' || log.scope === filter.scope;
    
    // Filter by component
    const passesComponentFilter = filter.component === 'all' || 
      (filter.component === 'console' && log.component === 'Console') ||
      (filter.component === 'network' && log.component === 'Network') ||
      (filter.component === 'backend' && log.component === 'Backend');
    
    // URL exclusion filter (for network requests)
    const passesUrlFilter = !filter.excludeUrls.some(excludeUrl => 
      log.message.includes(excludeUrl)
    );
    
    // Message exclusion filter
    const passesMessageFilter = !filter.excludeMessages.some(excludeMsg => 
      log.message.toLowerCase().includes(excludeMsg.toLowerCase())
    );
    
    // Pattern exclusion filter
    const passesExcludePatternFilter = !filter.excludePatterns.some(pattern => {
      try {
        const regex = new RegExp(pattern, 'i');
        return regex.test(log.message);
      } catch {
        return log.message.toLowerCase().includes(pattern.toLowerCase());
      }
    });
    
    // Pattern inclusion filter (if any patterns are specified)
    const passesIncludePatternFilter = filter.includePatterns.length === 0 || 
      filter.includePatterns.some(pattern => {
        try {
          const regex = new RegExp(pattern, 'i');
          return regex.test(log.message);
        } catch {
          return log.message.toLowerCase().includes(pattern.toLowerCase());
        }
      });
    
    return passesLevelFilter && 
           passesScopeFilter && 
           passesComponentFilter && 
           passesUrlFilter && 
           passesMessageFilter && 
           passesExcludePatternFilter && 
           passesIncludePatternFilter;
  });

  const clearLogs = () => setLogs([]);

  const downloadLogs = () => {
    const logText = filteredLogs
      .map(log => `[${log.timestamp}] ${log.level.toUpperCase()}: ${log.message} ${log.component ? `(${log.component})` : ''}`)
      .join('\n');
    
    const blob = new Blob([logText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jamf-inspector-logs-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getLevelColor = (level: LogLevel) => {
    switch (level) {
      case 'debug': return 'text-muted-foreground';
      case 'info': return 'text-blue-600';
      case 'warn': return 'text-yellow-600';
      case 'error': return 'text-red-600';
      default: return 'text-foreground';
    }
  };

  // Handle resize
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        e.preventDefault();
        const rect = logContainerRef.current?.getBoundingClientRect();
        if (rect) {
          const newHeight = rect.bottom - e.clientY;
          if (newHeight >= 100 && newHeight <= window.innerHeight * 0.8) {
            setLogHeight(newHeight);
          }
        }
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };

    if (isDragging) {
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'row-resize';
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  return (
    <div className="space-y-4">
      {/* Diagnostics Settings - Only show when not full width and not hiding settings */}
      {!fullWidth && !hideSettings && (
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-4">
            <FaBug className="text-primary" />
            <h3 className="font-semibold">Diagnostic Settings</h3>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Debug Log</label>
              <button
                onClick={() => onToggleDebugLog(!showDebugLog)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  showDebugLog 
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90' 
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                {showDebugLog ? 'Hide Log' : 'Show Log'}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Log Level</label>
              <div className="flex items-center gap-2">
                <select
                  value={filter.level}
                  onChange={(e) => setFilter(prev => ({ ...prev, level: e.target.value as LogLevel }))}
                  className="px-3 py-1 border border-border rounded-md bg-background text-sm"
                >
                  <option value="debug">Debug</option>
                  <option value="info">Info</option>
                  <option value="warn">Warn</option>
                  <option value="error">Error</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Log Scope</label>
              <div className="flex items-center gap-2">
                <select
                  value={filter.scope}
                  onChange={(e) => setFilter(prev => ({ ...prev, scope: e.target.value as typeof filter.scope }))}
                  className="px-3 py-1 border border-border rounded-md bg-background text-sm"
                >
                  <option value="all">All Operations</option>
                  <option value="diagnostic">Diagnostics Only</option>
                  <option value="settings">Settings Only</option>
                  <option value="general">General Only</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Component</label>
              <div className="flex items-center gap-2">
                <select
                  value={filter.component}
                  onChange={(e) => setFilter(prev => ({ ...prev, component: e.target.value as typeof filter.component }))}
                  className="px-3 py-1 border border-border rounded-md bg-background text-sm"
                >
                  <option value="all">All Components</option>
                  <option value="console">Console Only</option>
                  <option value="network">Network Only</option>
                  <option value="backend">Backend Only</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Advanced Filters</label>
              <button
                onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  showAdvancedFilters 
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90' 
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                {showAdvancedFilters ? 'Hide' : 'Show'}
              </button>
            </div>

            {showAdvancedFilters && (
              <div className="space-y-3 pl-4 border-l-2 border-border">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Exclude URLs (comma-separated)</label>
                  <input
                    type="text"
                    value={filter.excludeUrls.join(', ')}
                    onChange={(e) => setFilter(prev => ({ 
                      ...prev, 
                      excludeUrls: e.target.value.split(',').map(s => s.trim()).filter(Boolean) 
                    }))}
                    placeholder="/api/logs, /health"
                    className="w-full px-2 py-1 border border-border rounded-md bg-background text-xs"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Exclude Messages (comma-separated)</label>
                  <input
                    type="text"
                    value={filter.excludeMessages.join(', ')}
                    onChange={(e) => setFilter(prev => ({ 
                      ...prev, 
                      excludeMessages: e.target.value.split(',').map(s => s.trim()).filter(Boolean) 
                    }))}
                    placeholder="Failed to fetch, polling"
                    className="w-full px-2 py-1 border border-border rounded-md bg-background text-xs"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Exclude Patterns (regex, comma-separated)</label>
                  <input
                    type="text"
                    value={filter.excludePatterns.join(', ')}
                    onChange={(e) => setFilter(prev => ({ 
                      ...prev, 
                      excludePatterns: e.target.value.split(',').map(s => s.trim()).filter(Boolean) 
                    }))}
                    placeholder="GET \/api\/logs, .*backend.*"
                    className="w-full px-2 py-1 border border-border rounded-md bg-background text-xs"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Include Only Patterns (regex, comma-separated)</label>
                  <input
                    type="text"
                    value={filter.includePatterns.join(', ')}
                    onChange={(e) => setFilter(prev => ({ 
                      ...prev, 
                      includePatterns: e.target.value.split(',').map(s => s.trim()).filter(Boolean) 
                    }))}
                    placeholder=".*test.*, .*error.*"
                    className="w-full px-2 py-1 border border-border rounded-md bg-background text-xs"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setFilter({
                      level: 'info',
                      scope: 'all',
                      component: 'all',
                      excludePatterns: [],
                      includePatterns: [],
                      excludeUrls: ['/api/logs'],
                      excludeMessages: ['Failed to fetch backend logs']
                    })}
                    className="px-2 py-1 text-xs bg-muted text-muted-foreground hover:bg-muted/80 rounded"
                  >
                    Reset Filters
                  </button>
                  <button
                    onClick={() => setFilter(prev => ({
                      ...prev,
                      excludeUrls: ['/api/logs', '/api/health'],
                      excludeMessages: ['Failed to fetch backend logs', 'polling']
                    }))}
                    className="px-2 py-1 text-xs bg-muted text-muted-foreground hover:bg-muted/80 rounded"
                  >
                    Hide Noise
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Theme</label>
              <select
                value={logTheme}
                onChange={(e) => setLogTheme(e.target.value as 'light' | 'dark')}
                className="px-3 py-1 border border-border rounded-md bg-background text-sm"
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>
          </div>
        </Card>
      )}

      {/* Debug Log Display Only */}
      <AnimatePresence>
        {showDebugLog && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="w-full"
          >
            <Card className={`p-0 overflow-hidden ${logTheme === 'dark' ? 'bg-gray-900 text-gray-100' : 'bg-white'}`}>
              {/* Log Header */}
              <div className={`flex items-center justify-between p-3 border-b ${logTheme === 'dark' ? 'border-gray-700 bg-gray-800' : 'border-border bg-muted/30'}`}>
                <div className="flex items-center gap-3">
                  <FaBug className="text-primary" />
                  <h4 className="font-medium text-sm">Debug Log</h4>
                  <span className={`text-xs px-2 py-1 rounded-full ${logTheme === 'dark' ? 'bg-gray-700 text-gray-300' : 'bg-muted text-muted-foreground'}`}>
                    {filteredLogs.length} entries
                  </span>
                </div>
                
                <div className="flex items-center gap-1">
                   {/* Filter Controls */}
                   <div className="flex items-center gap-1 mr-2">
                     <FaFilter className={`text-xs ${logTheme === 'dark' ? 'text-gray-400' : 'text-muted-foreground'}`} />
                     <select
                       value={filter.level}
                       onChange={(e) => setFilter(prev => ({ ...prev, level: e.target.value as LogLevel }))}
                       className={`px-2 py-1 border rounded text-xs min-w-0 ${
                         logTheme === 'dark' 
                           ? 'bg-gray-700 border-gray-600 text-gray-100' 
                           : 'bg-background border-border'
                       }`}
                     >
                       <option value="debug">Debug+</option>
                       <option value="info">Info+</option>
                       <option value="warn">Warn+</option>
                       <option value="error">Error</option>
                     </select>
                     <select
                       value={filter.scope}
                       onChange={(e) => setFilter(prev => ({ ...prev, scope: e.target.value as typeof filter.scope }))}
                       className={`px-2 py-1 border rounded text-xs min-w-0 ${
                         logTheme === 'dark' 
                           ? 'bg-gray-700 border-gray-600 text-gray-100' 
                           : 'bg-background border-border'
                       }`}
                     >
                       <option value="all">All</option>
                       <option value="diagnostic">Diagnostic</option>
                       <option value="settings">Settings</option>
                       <option value="general">General</option>
                     </select>
                     <select
                       value={filter.component}
                       onChange={(e) => setFilter(prev => ({ ...prev, component: e.target.value as typeof filter.component }))}
                       className={`px-2 py-1 border rounded text-xs min-w-0 ${
                         logTheme === 'dark' 
                           ? 'bg-gray-700 border-gray-600 text-gray-100' 
                           : 'bg-background border-border'
                       }`}
                     >
                       <option value="all">All</option>
                       <option value="console">Console</option>
                       <option value="network">Network</option>
                       <option value="backend">Backend</option>
                     </select>
                   </div>
                  
                  {/* Action Buttons */}
                  <button
                    onClick={() => setIsCollapsed(!isCollapsed)}
                    className={`p-1.5 rounded transition-colors ${logTheme === 'dark' ? 'hover:bg-gray-700 text-gray-300' : 'hover:bg-muted text-muted-foreground'}`}
                    title={isCollapsed ? "Expand" : "Collapse"}
                  >
                    {isCollapsed ? <FaChevronUp className="text-xs" /> : <FaChevronDown className="text-xs" />}
                  </button>
                  <button
                    onClick={() => setIsExpanded(!isExpanded)}
                    className={`p-1.5 rounded transition-colors ${logTheme === 'dark' ? 'hover:bg-gray-700 text-gray-300' : 'hover:bg-muted text-muted-foreground'}`}
                    title={isExpanded ? "Normal size" : "Maximize"}
                  >
                    {isExpanded ? <FaCompress className="text-xs" /> : <FaExpand className="text-xs" />}
                  </button>
                  <button
                    onClick={downloadLogs}
                    className={`p-1.5 rounded transition-colors ${logTheme === 'dark' ? 'hover:bg-gray-700 text-gray-300' : 'hover:bg-muted text-muted-foreground'}`}
                    title="Download logs"
                  >
                    <FaDownload className="text-xs" />
                  </button>
                  <button
                    onClick={clearLogs}
                    className={`p-1.5 rounded transition-colors ${logTheme === 'dark' ? 'hover:bg-gray-700 text-red-400 hover:text-red-300' : 'hover:bg-muted text-red-600 hover:text-red-700'}`}
                    title="Clear logs"
                  >
                    <FaTrash className="text-xs" />
                  </button>
                </div>
              </div>

              {/* Resize Handle */}
              {!isCollapsed && (
                <div
                  ref={resizeRef}
                  onMouseDown={handleMouseDown}
                  className={`h-2 cursor-row-resize transition-all duration-200 group relative ${
                    isDragging 
                      ? 'bg-primary/70' 
                      : logTheme === 'dark' 
                        ? 'bg-gray-700 hover:bg-primary/50' 
                        : 'bg-border hover:bg-primary/50'
                  }`}
                  title="Drag to resize log panel"
                >
                  <div className={`absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity ${
                    logTheme === 'dark' ? 'text-gray-400' : 'text-muted-foreground'
                  }`}>
                    <div className="flex gap-0.5">
                      <div className="w-0.5 h-0.5 bg-current rounded-full"></div>
                      <div className="w-0.5 h-0.5 bg-current rounded-full"></div>
                      <div className="w-0.5 h-0.5 bg-current rounded-full"></div>
                    </div>
                  </div>
                </div>
              )}

              {/* Log Content */}
              {!isCollapsed && (
                <div
                  ref={logContainerRef}
                  className={`overflow-auto font-mono text-xs transition-all duration-200 ${
                    logTheme === 'dark' ? 'bg-gray-900' : 'bg-background'
                  }`}
                  style={{ 
                    height: isExpanded ? '60vh' : fullWidth ? '300px' : `${logHeight}px`,
                    maxHeight: fullWidth ? '400px' : '80vh'
                  }}
                >
                {filteredLogs.length > 0 ? (
                  <div className="p-3 space-y-1">
                    {filteredLogs.map((log, index) => (
                      <div 
                        key={index} 
                        className={`flex gap-2 px-2 py-1 rounded transition-colors ${
                          logTheme === 'dark' 
                            ? 'hover:bg-gray-800' 
                            : 'hover:bg-muted/50'
                        }`}
                      >
                        <span className={`shrink-0 ${
                          logTheme === 'dark' ? 'text-gray-400' : 'text-muted-foreground'
                        }`}>
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                        <span className={`uppercase font-bold shrink-0 w-12 ${getLevelColor(log.level)}`}>
                          {log.level}
                        </span>
                        <span className={`flex-1 ${
                          logTheme === 'dark' ? 'text-gray-100' : 'text-foreground'
                        }`}>
                          {log.message}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {log.component && (
                            <span className={`text-xs ${
                              logTheme === 'dark' ? 'text-gray-400' : 'text-muted-foreground'
                            }`}>
                              [{log.component}]
                            </span>
                          )}
                          {log.scope && (
                            <span className={`text-xs px-1 rounded ${
                              log.scope === 'diagnostic' 
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                                : log.scope === 'settings' 
                                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                            }`}>
                              {log.scope}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={`p-8 text-center ${
                    logTheme === 'dark' ? 'text-gray-400' : 'text-muted-foreground'
                  }`}>
                    No log entries match the current filter level
                  </div>
                )}
                </div>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DiagnosticsPanel;