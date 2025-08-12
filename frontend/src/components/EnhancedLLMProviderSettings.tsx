import React from 'react';
import CollapsibleSection from './settings/CollapsibleSection';
import { FaRobot, FaBrain, FaServer, FaGoogle, FaStar, FaCode } from 'react-icons/fa';
import OllamaSettings from './OllamaSettings';
import OpenAISettings from './OpenAISettings';
import AzureOpenAISettings from './AzureOpenAISettings';
import GeminiSettings from './GeminiSettings';
import DeepSeekSettings from './DeepSeekSettings';
import QwenSettings from './QwenSettings';

/**
 * EnhancedLLMProviderSettings - Properly organized LLM provider settings
 * Each provider gets its own collapsible section
 */
const EnhancedLLMProviderSettings: React.FC = () => {
  const [expandedSections, setExpandedSections] = React.useState<string[]>(['openai']);

  const handleToggleSection = (sectionId: string) => {
    setExpandedSections(prev => 
      prev.includes(sectionId) 
        ? prev.filter(id => id !== sectionId)
        : [sectionId] // Only one section expanded at a time
    );
  };

  return (
    <div className="space-y-4">
      <CollapsibleSection
        id="openai"
        title="OpenAI"
        icon={FaBrain}
        isExpanded={expandedSections.includes('openai')}
        onToggle={handleToggleSection}
      >
        <div className="p-4">
          <OpenAISettings />
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        id="azure"
        title="Azure OpenAI"
        icon={FaRobot}
        isExpanded={expandedSections.includes('azure')}
        onToggle={handleToggleSection}
      >
        <div className="p-4">
          <AzureOpenAISettings />
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        id="ollama"
        title="Ollama"
        icon={FaServer}
        isExpanded={expandedSections.includes('ollama')}
        onToggle={handleToggleSection}
      >
        <div className="p-4">
          <OllamaSettings />
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        id="gemini"
        title="Google Gemini"
        icon={FaGoogle}
        isExpanded={expandedSections.includes('gemini')}
        onToggle={handleToggleSection}
      >
        <div className="p-4">
          <GeminiSettings />
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        id="deepseek"
        title="DeepSeek"
        icon={FaStar}
        isExpanded={expandedSections.includes('deepseek')}
        onToggle={handleToggleSection}
      >
        <div className="p-4">
          <DeepSeekSettings />
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        id="qwen"
        title="Qwen"
        icon={FaCode}
        isExpanded={expandedSections.includes('qwen')}
        onToggle={handleToggleSection}
      >
        <div className="p-4">
          <QwenSettings />
        </div>
      </CollapsibleSection>
    </div>
  );
};

export default EnhancedLLMProviderSettings;