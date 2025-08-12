/**
 * Helper to get the saved Jamf connection configuration
 * This retrieves the saved connection details from the backend
 */
export async function getSavedJamfConfig() {
  const res = await fetch('/api/config');
  if (!res.ok) {
    throw new Error('No Jamf connection configured. Please configure in Settings.');
  }
  
  const data = await res.json();
  
  if (!data.config?.jamf?.apiUrl) {
    throw new Error('No Jamf connection configured. Please configure in Settings.');
  }
  
  return {
    baseURL: data.config.jamf.apiUrl,
    username: data.config.jamf.username,
    password: data.config.jamf.password
  };
}