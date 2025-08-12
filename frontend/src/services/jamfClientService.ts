/**
 * Client-side Jamf Pro API Service
 * Handles direct communication with Jamf Pro servers
 */

export interface JamfServerTest {
  domain: string;
  port: string;
  baseUrl: string;
  connectionValid: boolean;
  classicApiAvailable: boolean;
  proApiAvailable: boolean;
  refDocAvailable: boolean;
  swaggerAvailable: boolean;
  swaggerSchema?: any;
}

export interface JamfConnectionStep {
  step: string;
  status: 'pending' | 'testing' | 'success' | 'error';
  message?: string;
  data?: any;
}

export class JamfClientService {
  private debugLog: (message: string) => void;

  constructor(debugLogger?: (message: string) => void) {
    this.debugLog = debugLogger || console.log;
  }

  /**
   * Test base server connection (client-side)
   */
  async testBaseConnection(domain: string, port: string): Promise<{ success: boolean; baseUrl: string; error?: string }> {
    const baseUrl = `https://${domain}:${port}`;
    this.debugLog(`Testing base connection to: ${baseUrl}`);

    try {
      // First try to access the API doc page to establish session
      const docResponse = await fetch(`${baseUrl}/api/doc/`, {
        method: 'GET',
        mode: 'cors',
        cache: 'no-cache',
        credentials: 'include',
        headers: {
          'Referer': `${baseUrl}/`,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
        }
      });

      this.debugLog(`Base connection response: ${docResponse.status} ${docResponse.statusText}`);
      
      if (docResponse.ok) {
        this.debugLog(`✓ Base connection successful to ${baseUrl}`);
        return { success: true, baseUrl };
      } else {
        const errorText = await docResponse.text();
        this.debugLog(`✗ Base connection failed: HTTP ${docResponse.status} - ${errorText.substring(0, 200)}`);
        return { success: false, baseUrl, error: `HTTP ${docResponse.status}: ${docResponse.statusText}` };
      }
    } catch (error) {
      this.debugLog(`✗ Base connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return { success: false, baseUrl, error: error instanceof Error ? error.message : 'Connection failed' };
    }
  }

  /**
   * Test API endpoint availability (client-side) with correct API paths
   */
  async testApiAvailability(baseUrl: string): Promise<{
    classicApi: boolean;
    proApi: boolean;
  }> {
    this.debugLog('Testing API endpoint availability...');

    const testEndpoint = async (endpoint: string, apiType: string): Promise<boolean> => {
      try {
        this.debugLog(`Testing ${apiType}: ${endpoint}`);
        const response = await fetch(endpoint, {
          method: 'GET',
          headers: {
            'Accept': 'application/json'
          }
        });
        // Check if endpoint exists (200 = OK, 401 = exists but needs auth)
        const available = response.status === 200 || response.status === 401;
        this.debugLog(`${apiType} endpoint test: ${response.status} - ${available ? 'Available' : 'Not available'}`);
        return available;
      } catch (error) {
        this.debugLog(`${apiType} endpoint test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        return false;
      }
    };

    // Test with known working endpoints
    const [classicApi, proApi] = await Promise.all([
      testEndpoint(`${baseUrl}/JSSResource`, 'Classic API'),
      testEndpoint(`${baseUrl}/api/schema`, 'Pro API') // Use /api/schema as it's proven to work
    ]);

    this.debugLog(`Classic API (/JSSResource) available: ${classicApi ? '✓' : '✗'}`);
    this.debugLog(`Pro API (/api/schema) available: ${proApi ? '✓' : '✗'}`);

    return { classicApi, proApi };
  }

  /**
   * Test documentation availability
   */
  async testDocumentationAvailability(baseUrl: string): Promise<{
    refDoc: boolean;
    swagger: boolean;
    swaggerSchema?: any;
  }> {
    this.debugLog('Testing documentation availability...');

    const testRef = async (): Promise<boolean> => {
      try {
        this.debugLog(`Testing reference documentation: ${baseUrl}/api/doc`);
        const response = await fetch(`${baseUrl}/api/doc`, {
          method: 'GET',
          mode: 'cors',
          cache: 'no-cache',
          credentials: 'include',
          headers: {
            'Referer': `${baseUrl}/`,
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
          }
        });
        this.debugLog('Reference documentation test completed');
        return response.ok;
      } catch (error) {
        this.debugLog(`Reference documentation test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        return false;
      }
    };

    const testSwagger = async (): Promise<{ available: boolean; schema?: any }> => {
      try {
        this.debugLog(`Testing swagger schema: ${baseUrl}/api/schema`);
        const response = await fetch(`${baseUrl}/api/schema`, {
          method: 'GET',
          headers: {
            'Accept': 'application/json'
          }
        });
        // Schema endpoint might require auth, so check if it exists
        if (response.status === 200) {
          try {
            const responseText = await response.text();
            // Try to parse as JSON, fallback to text if it fails
            let schema;
            try {
              schema = JSON.parse(responseText);
              this.debugLog(`Swagger schema loaded as JSON with ${Object.keys(schema.paths || {}).length} endpoints`);
            } catch {
              schema = responseText;
              this.debugLog('Swagger schema loaded as text (not JSON)');
            }
            return { available: true, schema };
          } catch (parseError) {
            this.debugLog('Swagger schema available but could not read content');
            return { available: true };
          }
        } else if (response.status === 401) {
          this.debugLog('Swagger schema exists but requires authentication');
          return { available: true };
        } else {
          this.debugLog(`Swagger schema not available: ${response.status}`);
          return { available: false };
        }
      } catch (error) {
        this.debugLog(`Swagger schema test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        return { available: false };
      }
    };

    const [refDoc, swaggerResult] = await Promise.all([
      testRef(),
      testSwagger()
    ]);

    this.debugLog(`Reference documentation (/api/doc) available: ${refDoc ? '✓' : '✗'}`);
    this.debugLog(`Swagger schema (/api/schema) available: ${swaggerResult.available ? '✓' : '✗'}`);

    if (swaggerResult.schema) {
      this.debugLog(`Swagger schema loaded with ${Object.keys(swaggerResult.schema.paths || {}).length} endpoints`);
    }

    return { 
      refDoc, 
      swagger: swaggerResult.available, 
      swaggerSchema: swaggerResult.schema 
    };
  }

  /**
   * Test user authentication using Basic auth (like working Postman example)
   */
  async testAuthentication(baseUrl: string, username: string, password: string): Promise<{
    success: boolean;
    token?: string;
    error?: string;
  }> {
    this.debugLog(`Testing authentication for user: ${username}`);

    try {
      const credentials = btoa(`${username}:${password}`);
      const basicAuthHeader = `Basic ${credentials}`;
      
      // First test with /api/schema endpoint (as shown in working Postman example)
      this.debugLog(`Testing basic auth with /api/schema endpoint`);
      const schemaResponse = await fetch(`${baseUrl}/api/schema`, {
        method: 'GET',
        headers: {
          'Authorization': basicAuthHeader,
          'Accept': 'application/json'
        }
      });

      if (schemaResponse.ok) {
        this.debugLog(`✓ Basic authentication successful with /api/schema`);
        
        // Now try to get a bearer token for future requests
        const authUrl = `${baseUrl}/api/v1/auth/token`;
        this.debugLog(`Attempting to get bearer token from: ${authUrl}`);
        
        try {
          const tokenResponse = await fetch(authUrl, {
            method: 'POST',
            headers: {
              'Authorization': basicAuthHeader,
              'Content-Type': 'application/json',
              'Accept': 'application/json'
            }
          });
          
          if (tokenResponse.ok) {
            const tokenData = await tokenResponse.json();
            this.debugLog(`✓ Bearer token obtained successfully`);
            return { success: true, token: tokenData.token };
          } else {
            this.debugLog(`Bearer token failed, but basic auth works`);
            return { success: true }; // Basic auth works, no bearer token needed
          }
        } catch (tokenError) {
          this.debugLog(`Bearer token request failed, but basic auth works`);
          return { success: true }; // Basic auth works, no bearer token needed
        }
      } else {
        const errorText = await schemaResponse.text();
        this.debugLog(`✗ Authentication failed: HTTP ${schemaResponse.status} - ${errorText}`);
        return { success: false, error: `HTTP ${schemaResponse.status}: ${errorText}` };
      }
    } catch (error) {
      this.debugLog(`✗ Authentication error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return { success: false, error: error instanceof Error ? error.message : 'Authentication failed' };
    }
  }

  /**
   * Complete server test workflow
   */
  async testFullConnection(
    domain: string, 
    port: string, 
    username?: string, 
    password?: string,
    onStepUpdate?: (step: JamfConnectionStep) => void
  ): Promise<JamfServerTest> {
    const result: JamfServerTest = {
      domain,
      port,
      baseUrl: `https://${domain}:${port}`,
      connectionValid: false,
      classicApiAvailable: false,
      proApiAvailable: false,
      refDocAvailable: false,
      swaggerAvailable: false
    };

    // Step 1: Test base connection
    onStepUpdate?.({ step: 'base', status: 'testing', message: 'Testing base connection...' });
    const baseTest = await this.testBaseConnection(domain, port);
    result.connectionValid = baseTest.success;
    result.baseUrl = baseTest.baseUrl;

    if (!baseTest.success) {
      onStepUpdate?.({ step: 'base', status: 'error', message: baseTest.error });
      return result;
    }
    onStepUpdate?.({ step: 'base', status: 'success', message: 'Base connection successful' });

    // Step 2: Test API availability
    onStepUpdate?.({ step: 'apis', status: 'testing', message: 'Testing API availability...' });
    const apiTest = await this.testApiAvailability(result.baseUrl);
    result.classicApiAvailable = apiTest.classicApi;
    result.proApiAvailable = apiTest.proApi;
    onStepUpdate?.({ step: 'apis', status: 'success', message: `APIs available: Classic=${apiTest.classicApi}, Pro=${apiTest.proApi}` });

    // Step 3: Test documentation
    onStepUpdate?.({ step: 'docs', status: 'testing', message: 'Testing documentation availability...' });
    const docTest = await this.testDocumentationAvailability(result.baseUrl);
    result.refDocAvailable = docTest.refDoc;
    result.swaggerAvailable = docTest.swagger;
    result.swaggerSchema = docTest.swaggerSchema;
    onStepUpdate?.({ step: 'docs', status: 'success', message: `Documentation: Ref=${docTest.refDoc}, Swagger=${docTest.swagger}` });

    // Step 4: Test authentication (if credentials provided)
    if (username && password) {
      onStepUpdate?.({ step: 'auth', status: 'testing', message: 'Testing authentication...' });
      const authTest = await this.testAuthentication(result.baseUrl, username, password);
      if (authTest.success) {
        onStepUpdate?.({ step: 'auth', status: 'success', message: 'Authentication successful', data: { token: authTest.token } });
      } else {
        onStepUpdate?.({ step: 'auth', status: 'error', message: authTest.error });
      }
    }

    return result;
  }
}