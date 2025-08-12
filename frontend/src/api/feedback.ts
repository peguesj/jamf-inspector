import type { JamfFeedback } from '../../../types/models';
import { JamfProxyRequest, JamfProxyResponse } from '../../../types/api';
import { getSavedJamfConfig } from './jamfConfig';
/**
 * Fetch all Jamf Pro feedback via backend proxy
 * @returns {Promise<JamfFeedback[]>}
 * @see /docs/AUTHORITATIVE.md
 */
export async function fetchFeedback(): Promise<JamfFeedback[]> {
  const config = await getSavedJamfConfig();
  const payload: JamfProxyRequest = {
    baseURL: config.baseURL,
    path: '/api/v1/feedback',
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
  if (!res.ok) throw new Error('Failed to fetch feedback');
  const data: JamfProxyResponse = await res.json();
  return data.data?.feedback || [];
}
