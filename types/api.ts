/**
 * Jamf Pro API endpoints (10.44.1)
 * @see https://learn.jamf.com/en-US/bundle/jamf-pro-documentation-10.44.0/page/Jamf_Pro_Documentation.html
 */

export interface JamfProxyRequest {
  baseURL: string;
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  username?: string;
  password?: string;
  headers?: Record<string, string>;
  data?: any;
  body?: any; // For backward compatibility
}

export interface JamfProxyResponse {
  data: any;
  status: number;
  headers: Record<string, string>;
}

export interface TokenInfo {
  username: string;
  expiresEpoch: number;
}

export interface EndpointDescriptor {
  path: string;
  method: string;
  summary?: string;
  tags?: string[];
}

/**
 * Strongly typed Jamf credentials shape used across backend services.
 * Central definition avoids ad-hoc inline types and enforces consistency.
 */
export interface JamfCredentials {
  serverUrl: string;
  username: string;
  password: string;
}

/**
 * Build a quick lookup map for endpoints (METHOD path) -> descriptor
 */
export function buildEndpointMap(endpoints: EndpointDescriptor[]): Record<string, EndpointDescriptor> {
  return endpoints.reduce<Record<string, EndpointDescriptor>>((acc, e) => {
    const key = `${e.method.toUpperCase()} ${e.path}`;
    acc[key] = e;
    return acc;
  }, {});
}

/**
 * Jamf Pro Classic API Endpoints (v10.35+)
 */
export const API_ENDPOINTS = {
  authentication: '/api/auth/tokens',
  refreshToken: '/api/auth/refresh',
  invalidateToken: '/api/auth/invalidate',
  tokenDetails: '/api/auth/current',
  accounts: '/api/JSSResource/accounts',
  groups: '/api/JSSResource/groups',
  users: '/JSSResource/users',
  computers: '/JSSResource/computers',
  policies: '/JSSResource/policies',
  profiles: '/JSSResource/profiles',
  patches: '/JSSResource/patches',
  categories: '/JSSResource/categories',
  departments: '/JSSResource/departments',
  buildings: '/JSSResource/buildings',
  feedback: '/JSSResource/feedback',
  approvalWorkflow: '/JSSResource/approvalWorkflow',
  directoryBindings: '/JSSResource/directoryBindings',
  diskEncryptionConfigurations: '/JSSResource/diskEncryptionConfigurations',
  distributionPoints: '/JSSResource/distributionPoints',
  dockItems: '/JSSResource/dockItems',
  ebooks: '/JSSResource/ebooks',
  fileUploads: '/JSSResource/fileUploads',
  gsxConnections: '/JSSResource/gsxConnections',
  healthcareListeners: '/JSSResource/healthcareListeners',
  healthcareListenerRules: '/JSSResource/healthcareListenerRules',
  ldapServers: '/JSSResource/ldapServers',
  licensedSoftware: '/JSSResource/licensedSoftware',
  logFlush: '/JSSResource/logFlush',
  macApplications: '/JSSResource/macApplications',
  managedPreferenceProfiles: '/JSSResource/managedPreferenceProfiles',
  mobileDeviceApplications: '/JSSResource/mobileDeviceApplications',
  mobileDeviceCommands: '/JSSResource/mobileDeviceCommands',
  mobileDeviceConfigurationProfiles: '/JSSResource/mobileDeviceConfigurationProfiles',
  mobileDeviceEnrollmentProfiles: '/JSSResource/mobileDeviceEnrollmentProfiles',
  mobileDeviceExtensionAttributes: '/JSSResource/mobileDeviceExtensionAttributes',
  mobileDeviceGroups: '/JSSResource/mobileDeviceGroups',
  mobileDeviceHistory: '/JSSResource/mobileDeviceHistory',
  mobileDeviceInvitations: '/JSSResource/mobileDeviceInvitations',
  mobileDevices: '/JSSResource/mobileDevices',
  netbootServers: '/JSSResource/netbootServers',
  networkSegments: '/JSSResource/networkSegments',
  packages: '/JSSResource/packages',
  patchAvailableTitles: '/JSSResource/patchAvailableTitles',
  patchExternalSources: '/JSSResource/patchExternalSources',
  patchInternalSources: '/JSSResource/patchInternalSources',
  patchPolicies: '/JSSResource/patchPolicies',
  patchReports: '/JSSResource/patchReports',
  patchSoftwareTitles: '/JSSResource/patchSoftwareTitles',
  peripherals: '/JSSResource/peripherals',
  peripheralTypes: '/JSSResource/peripheralTypes',
  printers: '/JSSResource/printers',
  removableMacAddresses: '/JSSResource/removableMacAddresses',
  restrictedSoftware: '/JSSResource/restrictedSoftware',
  scripts: '/JSSResource/scripts',
  sites: '/JSSResource/sites',
  smtpServers: '/JSSResource/smtpServers',
  softwareUpdateServers: '/JSSResource/softwareUpdateServers',
  userExtensionAttributes: '/JSSResource/userExtensionAttributes',
  userGroups: '/JSSResource/userGroups',
  vppAccounts: '/JSSResource/vppAccounts',
  vppAssignments: '/JSSResource/vppAssignments',
  vppInvitations: '/JSSResource/vppInvitations',
  webhooks: '/JSSResource/webhooks',
};

export default API_ENDPOINTS;