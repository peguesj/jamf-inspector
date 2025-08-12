import React from 'react';
import { Button } from '@heroui/react';
import { 
  Server, 
  Bot, 
  Bell, 
  User,
  Palette,
  Lock,
  Settings,
  Bug,
  Menu,
  X,
  Search,
  FileText
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useGlobalStatus } from '../../context/GlobalStatusContext';

export interface SettingsSection {
  id: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  subsections?: {
    id: string;
    title: string;
  }[];
}

export const SETTINGS_SECTIONS: SettingsSection[] = [
  {
    id: 'jamf',
    title: 'Jamf Pro Server',
    icon: Server,
    subsections: [
      { id: 'connection', title: 'Connection' },
      { id: 'authentication', title: 'Authentication' },
      { id: 'api-discovery', title: 'API Discovery' },
      { id: 'api-explorer', title: 'API Explorer' },
      { id: 'api-reference', title: 'API Reference' }
    ]
  },
  {
    id: 'llm',
    title: 'LLM Providers',
    icon: Bot,
    subsections: [
      { id: 'openai', title: 'OpenAI' },
      { id: 'azure', title: 'Azure OpenAI' },
      { id: 'ollama', title: 'Ollama' },
      { id: 'gemini', title: 'Google Gemini' },
      { id: 'deepseek', title: 'DeepSeek' },
      { id: 'qwen', title: 'Qwen' }
    ]
  },
  {
    id: 'notifications',
    title: 'Notifications',
    icon: Bell,
    subsections: [
      { id: 'email', title: 'Email' },
      { id: 'webhooks', title: 'Webhooks' },
      { id: 'preferences', title: 'Preferences' }
    ]
  },
  {
    id: 'user',
    title: 'User Preferences',
    icon: User,
    subsections: [
      { id: 'profile', title: 'Profile' },
      { id: 'accessibility', title: 'Accessibility' }
    ]
  },
  {
    id: 'appearance',
    title: 'Appearance',
    icon: Palette,
    subsections: [
      { id: 'theme', title: 'Theme' },
      { id: 'layout', title: 'Layout' }
    ]
  },
  {
    id: 'security',
    title: 'Security',
    icon: Lock,
    subsections: [
      { id: 'api-keys', title: 'API Keys' },
      { id: 'permissions', title: 'Permissions' }
    ]
  },
  {
    id: 'diagnostics',
    title: 'Diagnostics',
    icon: Bug,
    subsections: [
      { id: 'debug-log', title: 'Debug Log' },
      { id: 'jamf-inspector', title: 'Jamf Inspector' },
      { id: 'api-explorer', title: 'API Explorer' },
      { id: 'api-reference', title: 'API Reference' }
    ]
  }
];

interface SettingsNavigationProps {
  collapsed: boolean;
  activeSection: string;
  activeSubsection?: string;
  expandedSections: string[];
  onSectionSelect: (sectionId: string) => void;
  onSubsectionSelect: (sectionId: string, subsectionId: string) => void;
  onToggleSection: (sectionId: string) => void;
  onToggleCollapse?: () => void;
}

const SettingsNavigation: React.FC<SettingsNavigationProps> = ({
  collapsed,
  activeSection,
  activeSubsection,
  expandedSections,
  onSectionSelect,
  onSubsectionSelect,
  onToggleSection,
  onToggleCollapse
}) => {
  const { showDebugLog, setShowDebugLog } = useGlobalStatus();
  
  return (
    <div className={`
      sticky top-0 h-screen bg-content1 border-r border-divider 
      transition-all duration-300 ease-in-out z-10
      ${collapsed ? 'w-16' : 'w-64'}
    `}>
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="p-4 border-b border-divider">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Settings className="text-primary" />
              {!collapsed && (
                <h2 className="font-semibold text-foreground">Settings</h2>
              )}
            </div>
            {onToggleCollapse && (
              <Button
                isIconOnly
                variant="light"
                size="sm"
                onClick={onToggleCollapse}
                title={collapsed ? "Expand navigation" : "Collapse navigation"}
              >
                {collapsed ? <Menu className="text-xs" /> : <X className="text-xs" />}
              </Button>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-2">
          {SETTINGS_SECTIONS.map((section) => {
            const isActive = activeSection === section.id;
            const isExpanded = expandedSections.includes(section.id);
            const Icon = section.icon;

            return (
              <div key={section.id} className="mb-1">
                <Button
                  variant={isActive ? "solid" : "light"}
                  color={isActive ? "primary" : "default"}
                  className={`
                    w-full justify-start
                    ${collapsed ? 'px-2' : 'px-3'}
                  `}
                  startContent={<Icon className="text-base shrink-0" />}
                  endContent={!collapsed && section.subsections ? (
                    <motion.div
                      animate={{ rotate: isExpanded ? 90 : 0 }}
                      transition={{ duration: 0.2 }}
                      className="text-xs ml-auto"
                    >
                      ▶
                    </motion.div>
                  ) : undefined}
                  onClick={() => {
                    onSectionSelect(section.id);
                    if (section.subsections) {
                      onToggleSection(section.id);
                    }
                  }}
                  title={collapsed ? section.title : undefined}
                >
                  {!collapsed && (
                    <span className="font-medium text-sm truncate flex-1 text-left">
                      {section.title}
                    </span>
                  )}
                </Button>

                {/* Subsections */}
                {!collapsed && section.subsections && (
                  <motion.div
                    initial={false}
                    animate={{ 
                      height: isExpanded ? 'auto' : 0,
                      opacity: isExpanded ? 1 : 0
                    }}
                    transition={{ duration: 0.3, ease: 'easeInOut' }}
                    className="overflow-hidden"
                  >
                    <div className="ml-6 mt-1 space-y-1">
                      {section.subsections.map((subsection) => {
                         const isSubActive = activeSection === section.id && 
                                          activeSubsection === subsection.id;
                         
                          // Special handling for Debug Log subsection
                          if (subsection.id === 'debug-log') {
                            return (
                              <div key={subsection.id} className="flex items-center justify-between w-full gap-2">
                                <Button
                                  variant="light"
                                  size="sm"
                                  className={`
                                    flex-1 justify-start text-xs
                                    ${isSubActive
                                      ? 'bg-primary/10 text-primary border-l-2 border-primary'
                                      : 'text-default-500'
                                    }
                                  `}
                                  onClick={() => onSubsectionSelect(section.id, subsection.id)}
                                >
                                  {subsection.title}
                                </Button>
                                <Button
                                  size="sm"
                                  variant={showDebugLog ? "solid" : "bordered"}
                                  color={showDebugLog ? "primary" : "default"}
                                  className="text-xs px-2 min-w-12"
                                  onClick={(e: React.MouseEvent) => {
                                    e.stopPropagation();
                                    setShowDebugLog(!showDebugLog);
                                  }}
                                >
                                  {showDebugLog ? 'Hide' : 'Show'}
                                </Button>
                              </div>
                            );
                          }
                          
                          return (
                            <Button
                              key={subsection.id}
                              variant="light"
                              size="sm"
                              className={`
                                w-full justify-start text-xs
                                ${isSubActive
                                  ? 'bg-primary/10 text-primary border-l-2 border-primary'
                                  : 'text-default-500'
                                }
                              `}
                              onClick={() => onSubsectionSelect(section.id, subsection.id)}
                            >
                              {subsection.title}
                            </Button>
                          );
                      })}
                    </div>
                  </motion.div>
                )}
              </div>
            );
          })}
        </nav>
      </div>
    </div>
  );
};

export default SettingsNavigation;