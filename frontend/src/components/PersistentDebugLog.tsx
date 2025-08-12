import React from 'react';
import { useGlobalStatus } from '../context/GlobalStatusContext';
import DiagnosticsPanel from './settings/DiagnosticsPanel';

const PersistentDebugLog: React.FC = () => {
  const { showDebugLog, setShowDebugLog, debugLogTheme, setDebugLogTheme } = useGlobalStatus();

  if (!showDebugLog) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card shadow-lg">
      <DiagnosticsPanel
        showDebugLog={showDebugLog}
        onToggleDebugLog={setShowDebugLog}
        fullWidth={true}
        hideSettings={true}
        logTheme={debugLogTheme}
        onThemeChange={setDebugLogTheme}
      />
    </div>
  );
};

export default PersistentDebugLog;