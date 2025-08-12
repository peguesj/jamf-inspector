import type { JamfServerInfo } from '../../../types/models';

/**
 * Fetch Jamf Pro server info from saved config
 * @returns {Promise<JamfServerInfo>}
 * @see /docs/AUTHORITATIVE.md
 */
export async function fetchServerInfo(): Promise<JamfServerInfo> {
  const res = await fetch('/api/config');
  if (!res.ok) throw new Error('Failed to fetch server info');
  const data = await res.json();
  
  // Extract server info from config
  if (data.config?.jamf) {
    return {
      server: data.config.jamf.serverName || 'Unknown',
      version: data.config.jamf.version || 'Unknown',
      lastUpdated: data.config.jamf.lastUpdated || new Date().toISOString()
    };
  }
  
  // Return defaults if no config
  return {
    server: 'Not Connected',
    version: 'N/A',
    lastUpdated: new Date().toISOString()
  };
}
