/**
 * Proxy request payload for Jamf API
 */
export interface JamfProxyRequest {
    baseURL: string;
    path: string;
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    headers?: Record<string, string>;
    body?: any;
    username: string;
    password: string;
}
/**
 * Proxy response from Jamf API
 */
export interface JamfProxyResponse {
    status: number;
    data: any;
    headers: Record<string, string>;
}
/**
 * JSDoc for /api/proxy endpoint
 * @route POST /api/proxy
 * @param {JamfProxyRequest} req.body
 * @returns {JamfProxyResponse}
 */
/**
 * Jamf Pro API endpoints (10.44.1)
 * @see https://learn.jamf.com/en-US/bundle/jamf-pro-documentation-10.44.0/page/Jamf_Pro_Documentation.html
 */
/**
 * Jamf Pro Classic API Endpoints (v10.35+)
 * @see jamf-pro-api-collection.json
 */
export declare const API_ENDPOINTS: {
    authentication: string;
    refreshToken: string;
    invalidateToken: string;
    tokenDetails: string;
    accounts: string;
    groups: string;
    users: string;
    computers: string;
    policies: string;
    profiles: string;
    patches: string;
    categories: string;
    departments: string;
    buildings: string;
    feedback: string;
    approvalWorkflow: string;
    directoryBindings: string;
    diskEncryptionConfigurations: string;
    distributionPoints: string;
    dockItems: string;
    ebooks: string;
    fileUploads: string;
    gsxConnections: string;
    healthcareListeners: string;
    healthcareListenerRules: string;
    ldapServers: string;
    licensedSoftware: string;
    logFlush: string;
    macApplications: string;
    managedPreferenceProfiles: string;
    mobileDeviceApplications: string;
    mobileDeviceCommands: string;
    mobileDeviceConfigurationProfiles: string;
    mobileDeviceEnrollmentProfiles: string;
    mobileDeviceExtensionAttributes: string;
    mobileDeviceGroups: string;
    mobileDeviceHistory: string;
    mobileDeviceInvitations: string;
    mobileDevices: string;
    netbootServers: string;
    networkSegments: string;
    packages: string;
    patchAvailableTitles: string;
    patchExternalSources: string;
    patchInternalSources: string;
    patchPolicies: string;
    patchReports: string;
    patchSoftwareTitles: string;
    peripherals: string;
    peripheralTypes: string;
    printers: string;
    removableMacAddresses: string;
    restrictedSoftware: string;
    scripts: string;
    sites: string;
    smtpServers: string;
    softwareUpdateServers: string;
    userExtensionAttributes: string;
    userGroups: string;
    vppAccounts: string;
    vppAssignments: string;
    vppInvitations: string;
    webhooks: string;
};
export default API_ENDPOINTS;
