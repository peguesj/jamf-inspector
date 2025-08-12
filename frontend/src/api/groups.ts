import type { JamfGroup } from '../../../types/models';
import { JamfProxyRequest, JamfProxyResponse } from '../../../types/api';
import { getSavedJamfConfig } from './jamfConfig';
/**
 * Fetch all Jamf Pro groups via backend proxy
 * @returns {Promise<JamfGroup[]>}
 * @see /docs/AUTHORITATIVE.md
 */
export async function fetchGroups(): Promise<JamfGroup[]> {
  const config = await getSavedJamfConfig();
  const payload: JamfProxyRequest = {
    baseURL: config.baseURL,
    path: '/JSSResource/computergroups',
    method: 'GET',
    headers: {},
    username: config.username,
    password: config.password,
  };
  const res = await fetch('/api/proxy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to fetch groups');
  const data: JamfProxyResponse = await res.json();
  return data.data?.computergroups || [];
}
