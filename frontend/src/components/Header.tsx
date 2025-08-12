import React from 'react';
import { FiTerminal } from 'react-icons/fi';
import { SparklesIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { PanelLeftOpen, PanelLeftClose } from 'lucide-react';
import { useGlobalStatus } from '../context/GlobalStatusContext';

/**
 * Header - Dashboard header with user info, LLM status, reload, and AI assistant trigger
 * @see https://www.heroui.com/docs/components/navigation
 */

import { BoltIcon } from '@heroicons/react/24/solid';
import { motion } from 'framer-motion';

export type LLMProvider = 'Gemini' | 'Ollama' | 'OpenAI' | 'AzureOpenAI' | 'DeepSeek' | 'Qwen' | 'None';
export type LLMStatus = 'online' | 'offline' | 'warning' | 'loading';

export interface HeaderProps {
  user?: { name: string; email: string };
  loading?: boolean;
  llmProvider?: LLMProvider;
  llmStatus?: LLMStatus;
  llmState?: string;
  isNavigationCollapsed?: boolean;
  onToggleNavigation?: () => void;
  onReload: () => void;
  onOpenAssistant: () => void;
}



const getStatusColor = (status: LLMStatus) => {
  switch (status) {
    case 'online': return 'bg-green-500';
    case 'offline': return 'bg-red-500';
    case 'warning': return 'bg-yellow-400';
    case 'loading': return 'bg-blue-400 animate-pulse';
    default: return 'bg-gray-400';
  }
};

const Header: React.FC<HeaderProps> = ({
  user = { name: 'Unknown', email: '' },
  loading = false,
  llmProvider = 'None',
  llmStatus = 'offline',
  llmState = '',
  isNavigationCollapsed = false,
  onToggleNavigation,
  onReload,
  onOpenAssistant,
}) => {
  const { setShowDebugLog, showDebugLog } = useGlobalStatus();
  return (
    <header
      className="bg-blue-900 text-white px-6 py-4 flex items-center justify-between shadow"
      role="banner"
      aria-label="Dashboard Header"
    >
      <div className="flex items-center gap-4">
        <h1 className="text-2xl font-bold tracking-tight" aria-label="Jamf Inspector Dashboard Title">Jamf Inspector</h1>
        <button
          aria-label={loading ? 'Reloading data' : 'Reload data'}
          className="ml-2 p-1 rounded hover:bg-blue-800 focus:outline-none focus:ring"
          onClick={onReload}
          type="button"
          disabled={loading}
        >
          <ArrowPathIcon className={`w-5 h-5${loading ? ' animate-spin' : ''}`} />
        </button>
        {/* Show Logs button */}
        <button 
          type="button" 
          className={`flex items-center gap-2 px-2 py-1 rounded text-xs transition-colors ${
            showDebugLog ? 'bg-blue-700 text-white' : 'bg-blue-800 hover:bg-blue-700 text-white opacity-90'
          }`} 
          onClick={() => setShowDebugLog(!showDebugLog)} 
          aria-label={showDebugLog ? "Hide Logs" : "Show Logs"}
        >
          <FiTerminal className="text-base" /> {showDebugLog ? 'Hide' : 'Show'} Logs
        </button>
        {/* LLM Provider Status */}
      <div className="flex items-center gap-2 ml-6">
        <motion.div
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 300 }}
          className={`w-4 h-4 rounded-full border-2 border-white ${getStatusColor(llmStatus)}`}
          aria-label={`LLM Status: ${llmStatus}`}
        />
        <BoltIcon className="w-5 h-5 text-white" />
        <span className="text-xs font-semibold opacity-70" aria-label="LLM Provider">{llmProvider}</span>
        {llmState && <span className="text-xs opacity-60 ml-1">{llmState}</span>}
      </div>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-sm font-medium" aria-label="User Name">{user.name}</span>
        {onToggleNavigation && (
          <button
            aria-label={isNavigationCollapsed ? "Expand navigation" : "Collapse navigation"}
            className="p-1 rounded hover:bg-blue-800 focus:outline-none focus:ring"
            onClick={onToggleNavigation}
            type="button"
          >
            {isNavigationCollapsed ? (
              <PanelLeftOpen className="w-5 h-5" />
            ) : (
              <PanelLeftClose className="w-5 h-5" />
            )}
          </button>
        )}
        <button
          aria-label="Open AI Assistant"
          className="ml-2 p-1 rounded hover:bg-blue-800 focus:outline-none focus:ring"
          onClick={onOpenAssistant}
          type="button"
        >
          <SparklesIcon className="w-6 h-6 text-yellow-300" />
        </button>
      </div>
    </header>
  );
};

export default Header;
