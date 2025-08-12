import React from 'react';
import APIExplorer from '../components/APIExplorer';
import DiagnosticsLayout from './DiagnosticsLayout';

/**
 * DiagnosticsPage - Renders the API Explorer and other diagnostic tools
 * @see ../components/APIExplorer.tsx
 */
const DiagnosticsPage: React.FC = () => (
  <DiagnosticsLayout>
    <div className="max-w-3xl mx-auto py-8">
      <APIExplorer />
      {/* Future diagnostic tools can be added here */}
    </div>
  </DiagnosticsLayout>
);

export default DiagnosticsPage;
