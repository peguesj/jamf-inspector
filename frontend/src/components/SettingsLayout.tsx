import React, { useState } from 'react';
import { Card, Divider } from '@heroui/react';
import { Server, Bot, Bell, User, Palette, Lock } from 'lucide-react';
import SettingsNavigation from './settings/SettingsNavigation';
import JamfServerSettings from './JamfServerSettings';
import EnhancedLLMProviderSettings from './EnhancedLLMProviderSettings';
import NotificationSettings from './NotificationSettings';
import CollapsibleSection from './settings/CollapsibleSection';
import JamfInspectorDiagnostic from './JamfInspectorDiagnostic';
import SwaggerAPIExplorer from './SwaggerAPIExplorer';
import { useGlobalStatus } from '../context/GlobalStatusContext';

/**
 * SettingsLayout - Comprehensive settings panel with navigation and collapsible sections
 * Features:
 * - Sticky expandable navigation sidebar
 * - Collapsible content sections with accordion behavior
 * - Diagnostic tools with debug log
 * - Responsive design with accessibility support
 */
const SettingsLayout: React.FC = () => {
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [activeSection, setActiveSection] = useState('jamf');
  const [activeSubsection, setActiveSubsection] = useState<string>();
  const [expandedNavSections, setExpandedNavSections] = useState<string[]>(['jamf']);
  const [expandedContentSections, setExpandedContentSections] = useState<string[]>(['connection']);
  
  // Use global debug log state
  const { showDebugLog, setShowDebugLog, debugLogTheme, setDebugLogTheme } = useGlobalStatus();

  const handleSectionSelect = (sectionId: string) => {
    setActiveSection(sectionId);
    // Auto-expand first subsection
    const sections = {
      jamf: 'connection',
      llm: 'openai',
      notifications: 'email',
      user: 'profile',
      appearance: 'theme',
      security: 'api-keys',
      diagnostics: 'debug-log'
    };
    setActiveSubsection(sections[sectionId as keyof typeof sections]);
    
    // Expand corresponding content section
    setExpandedContentSections([sections[sectionId as keyof typeof sections]]);
  };

  const handleSubsectionSelect = (sectionId: string, subsectionId: string) => {
    setActiveSection(sectionId);
    setActiveSubsection(subsectionId);
    setExpandedContentSections([subsectionId]);
  };

  const handleToggleNavSection = (sectionId: string) => {
    setExpandedNavSections(prev => 
      prev.includes(sectionId) 
        ? prev.filter(id => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  const handleToggleContentSection = (sectionId: string) => {
    setExpandedContentSections(prev => 
      prev.includes(sectionId) 
        ? prev.filter(id => id !== sectionId)
        : [sectionId] // Only one section expanded at a time
    );
  };

  const renderContent = () => {
    switch (activeSection) {
      case 'jamf':
        return (
          <div className="space-y-6">
            <CollapsibleSection
              id="connection"
              title="Connection Settings"
              icon={Server}
              isExpanded={expandedContentSections.includes('connection')}
              onToggle={handleToggleContentSection}
            >
              <Card className="p-6">
                <JamfServerSettings />
              </Card>
            </CollapsibleSection>
            
            <CollapsibleSection
              id="authentication"
              title="Authentication"
              isExpanded={expandedContentSections.includes('authentication')}
              onToggle={handleToggleContentSection}
            >
              <Card className="p-6">
                <div className="text-sm text-default-500">
                  Authentication settings will be displayed here.
                </div>
              </Card>
            </CollapsibleSection>
            
            <CollapsibleSection
              id="api-discovery"
              title="API Discovery"
              isExpanded={expandedContentSections.includes('api-discovery')}
              onToggle={handleToggleContentSection}
            >
              <Card className="p-6">
                <div className="text-sm text-default-500">
                  API discovery and endpoint testing will be displayed here.
                </div>
              </Card>
            </CollapsibleSection>
            
            <CollapsibleSection
              id="api-explorer"
              title="API Explorer"
              isExpanded={expandedContentSections.includes('api-explorer')}
              onToggle={handleToggleContentSection}
            >
              <Card className="p-6">
                <SwaggerAPIExplorer />
              </Card>
            </CollapsibleSection>
            
            <CollapsibleSection
              id="api-reference"
              title="API Reference"
              isExpanded={expandedContentSections.includes('api-reference')}
              onToggle={handleToggleContentSection}
            >
              <Card className="p-6">
                <div className="text-sm text-default-500">
                  API Reference will be displayed here.
                </div>
              </Card>
            </CollapsibleSection>
          </div>
        );

      case 'llm':
        return (
          <Card className="p-6">
            <EnhancedLLMProviderSettings />
          </Card>
        );

      case 'notifications':
        return (
          <CollapsibleSection
            id="notifications-main"
            title="Notification Settings"
            icon={Bell}
            isExpanded={expandedContentSections.includes('email')}
            onToggle={() => handleToggleContentSection('email')}
          >
            <Card className="p-6">
              <NotificationSettings />
            </Card>
          </CollapsibleSection>
        );

      case 'diagnostics':
        return (
          <div className="space-y-6">
            <CollapsibleSection
              id="jamf-inspector"
              title="Jamf Inspector Diagnostic"
              isExpanded={expandedContentSections.includes('jamf-inspector')}
              onToggle={handleToggleContentSection}
            >
              <Card className="p-6">
                <JamfInspectorDiagnostic />
              </Card>
            </CollapsibleSection>
            
            <CollapsibleSection
              id="api-explorer"
              title="API Explorer"
              isExpanded={expandedContentSections.includes('api-explorer')}
              onToggle={handleToggleContentSection}
            >
              <Card className="p-6">
                <SwaggerAPIExplorer />
              </Card>
            </CollapsibleSection>
            
            <CollapsibleSection
              id="api-reference"
              title="API Reference"
              isExpanded={expandedContentSections.includes('api-reference')}
              onToggle={handleToggleContentSection}
            >
              <Card className="p-6">
                <div className="text-sm text-default-500">
                  API Reference will be displayed here.
                </div>
              </Card>
            </CollapsibleSection>
          </div>
        );

      default:
        return (
          <Card className="p-8 text-center">
            <div className="text-lg mb-2 text-default-600">Coming Soon</div>
            <div className="text-sm text-default-500">
              {activeSection.charAt(0).toUpperCase() + activeSection.slice(1)} settings will be available here.
            </div>
          </Card>
        );
    }
  };

  return (
    <div className="flex flex-col h-screen bg-background">
      <div className="flex flex-1 min-h-0">
        {/* Navigation Sidebar */}
        <SettingsNavigation
          collapsed={navCollapsed}
          activeSection={activeSection}
          activeSubsection={activeSubsection}
          expandedSections={expandedNavSections}
          onSectionSelect={handleSectionSelect}
          onSubsectionSelect={handleSubsectionSelect}
          onToggleSection={handleToggleNavSection}
          onToggleCollapse={() => setNavCollapsed(!navCollapsed)}
        />

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Content Area */}
          <main className="flex-1 overflow-auto">
            <div className="max-w-4xl mx-auto p-6">
              {renderContent()}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default SettingsLayout;
