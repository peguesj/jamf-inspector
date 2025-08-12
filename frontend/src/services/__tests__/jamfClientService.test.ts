/**
 * @file JamfClientService Tests
 * @description Comprehensive tests for the Jamf client service
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { JamfClientService } from '../jamfClientService';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('JamfClientService', () => {
  let service: JamfClientService;
  let debugMessages: string[] = [];

  const mockDebugLogger = (message: string) => {
    debugMessages.push(message);
  };

  beforeEach(() => {
    debugMessages = [];
    service = new JamfClientService(mockDebugLogger);
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('testBaseConnection', () => {
    it('returns success when server responds with 200', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        statusText: 'OK'
      });

      const result = await service.testBaseConnection('mdm.test.com', '8443');

      expect(result).toEqual({
        success: true,
        baseUrl: 'https://mdm.test.com:8443'
      });

      expect(mockFetch).toHaveBeenCalledWith(
        'https://mdm.test.com:8443/api/doc/',
        expect.objectContaining({
          method: 'GET',
          mode: 'cors',
          credentials: 'include',
          headers: expect.objectContaining({
            'Referer': 'https://mdm.test.com:8443/',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
          })
        })
      );
    });

    it('returns failure when server responds with 404', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        text: vi.fn().mockResolvedValue('Page not found')
      });

      const result = await service.testBaseConnection('mdm.test.com', '8443');

      expect(result).toEqual({
        success: false,
        baseUrl: 'https://mdm.test.com:8443',
        error: 'HTTP 404: Not Found'
      });
    });

    it('returns failure when network error occurs', async () => {
      const networkError = new Error('Network connection failed');
      mockFetch.mockRejectedValue(networkError);

      const result = await service.testBaseConnection('mdm.test.com', '8443');

      expect(result).toEqual({
        success: false,
        baseUrl: 'https://mdm.test.com:8443',
        error: 'Network connection failed'
      });
    });

    it('logs debug messages correctly', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        statusText: 'OK'
      });

      await service.testBaseConnection('mdm.test.com', '8443');

      expect(debugMessages).toContain('Testing base connection to: https://mdm.test.com:8443');
      expect(debugMessages).toContain('Base connection response: 200 OK');
      expect(debugMessages).toContain('✓ Base connection successful to https://mdm.test.com:8443');
    });
  });

  describe('testApiAvailability', () => {
    it('tests both classic and pro API endpoints', async () => {
      mockFetch
        .mockResolvedValueOnce({ ok: true }) // Classic API
        .mockResolvedValueOnce({ ok: true }); // Pro API

      const result = await service.testApiAvailability('https://mdm.test.com:8443');

      expect(result).toEqual({
        classicApi: true,
        proApi: true
      });

      expect(mockFetch).toHaveBeenCalledWith(
        'https://mdm.test.com:8443/classicapi/JSSResource/accounts',
        expect.objectContaining({
          method: 'GET',
          mode: 'cors',
          credentials: 'include'
        })
      );

      expect(mockFetch).toHaveBeenCalledWith(
        'https://mdm.test.com:8443/api/v1/auth/token',
        expect.objectContaining({
          method: 'GET',
          mode: 'cors',
          credentials: 'include'
        })
      );
    });

    it('handles mixed API availability', async () => {
      mockFetch
        .mockResolvedValueOnce({ ok: true }) // Classic API success
        .mockRejectedValueOnce(new Error('Pro API failed')); // Pro API failure

      const result = await service.testApiAvailability('https://mdm.test.com:8443');

      expect(result).toEqual({
        classicApi: true,
        proApi: false
      });
    });

    it('includes correct headers for API tests', async () => {
      mockFetch
        .mockResolvedValueOnce({ ok: true })
        .mockResolvedValueOnce({ ok: true });

      await service.testApiAvailability('https://mdm.test.com:8443');

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Referer': 'https://mdm.test.com:8443/api/doc/',
            'Accept': 'application/json,*/*'
          })
        })
      );
    });
  });

  describe('testDocumentationAvailability', () => {
    it('tests both reference docs and swagger schema', async () => {
      const mockSchema = { paths: { '/test': {} } };
      
      mockFetch
        .mockResolvedValueOnce({ ok: true }) // Ref doc
        .mockResolvedValueOnce({ // Swagger
          ok: true,
          json: vi.fn().mockResolvedValue(mockSchema)
        });

      const result = await service.testDocumentationAvailability('https://mdm.test.com:8443');

      expect(result).toEqual({
        refDoc: true,
        swagger: true,
        swaggerSchema: mockSchema
      });

      expect(mockFetch).toHaveBeenCalledWith('https://mdm.test.com:8443/api/doc', expect.any(Object));
      expect(mockFetch).toHaveBeenCalledWith('https://mdm.test.com:8443/api/schema', expect.any(Object));
    });

    it('handles swagger parse failure gracefully', async () => {
      mockFetch
        .mockResolvedValueOnce({ ok: true }) // Ref doc
        .mockResolvedValueOnce({ // Swagger
          ok: true,
          json: vi.fn().mockRejectedValue(new Error('JSON parse error'))
        });

      const result = await service.testDocumentationAvailability('https://mdm.test.com:8443');

      expect(result).toEqual({
        refDoc: true,
        swagger: true
      });
    });
  });

  describe('testAuthentication', () => {
    it('returns success with token when authentication succeeds', async () => {
      const mockToken = 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...';
      mockFetch.mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue({ token: mockToken })
      });

      const result = await service.testAuthentication(
        'https://mdm.test.com:8443',
        'testuser',
        'testpass'
      );

      expect(result).toEqual({
        success: true,
        token: mockToken
      });

      const expectedCredentials = btoa('testuser:testpass');
      expect(mockFetch).toHaveBeenCalledWith(
        'https://mdm.test.com:8443/api/v1/auth/token',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Authorization': `Basic ${expectedCredentials}`,
            'Content-Type': 'application/json',
            'Referer': 'https://mdm.test.com:8443/api/doc/'
          }),
          mode: 'cors',
          credentials: 'include'
        })
      );
    });

    it('returns failure when authentication fails', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 401,
        text: vi.fn().mockResolvedValue('Unauthorized')
      });

      const result = await service.testAuthentication(
        'https://mdm.test.com:8443',
        'baduser',
        'badpass'
      );

      expect(result).toEqual({
        success: false,
        error: 'HTTP 401: Unauthorized'
      });
    });

    it('handles network errors during authentication', async () => {
      const networkError = new Error('Connection timeout');
      mockFetch.mockRejectedValue(networkError);

      const result = await service.testAuthentication(
        'https://mdm.test.com:8443',
        'testuser',
        'testpass'
      );

      expect(result).toEqual({
        success: false,
        error: 'Connection timeout'
      });
    });
  });

  describe('testFullConnection', () => {
    const mockStepUpdate = vi.fn();

    beforeEach(() => {
      mockStepUpdate.mockClear();
    });

    it('executes all connection steps in sequence', async () => {
      const mockSchema = { paths: { '/test': {} } };
      
      // Mock all fetch calls for successful connection
      mockFetch
        .mockResolvedValueOnce({ ok: true, status: 200, statusText: 'OK' }) // Base connection
        .mockResolvedValueOnce({ ok: true }) // Classic API
        .mockResolvedValueOnce({ ok: true }) // Pro API
        .mockResolvedValueOnce({ ok: true }) // Ref doc
        .mockResolvedValueOnce({ ok: true, json: vi.fn().mockResolvedValue(mockSchema) }); // Swagger

      const result = await service.testFullConnection(
        'mdm.test.com',
        '8443',
        undefined,
        undefined,
        mockStepUpdate
      );

      expect(result).toEqual({
        domain: 'mdm.test.com',
        port: '8443',
        baseUrl: 'https://mdm.test.com:8443',
        connectionValid: true,
        classicApiAvailable: true,
        proApiAvailable: true,
        refDocAvailable: true,
        swaggerAvailable: true,
        swaggerSchema: mockSchema
      });

      // Verify step updates were called
      expect(mockStepUpdate).toHaveBeenCalledWith({
        step: 'base',
        status: 'testing',
        message: 'Testing base connection...'
      });
    });

    it('stops execution early if base connection fails', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        text: vi.fn().mockResolvedValue('Not found')
      });

      const result = await service.testFullConnection(
        'invalid.domain.com',
        '8443',
        undefined,
        undefined,
        mockStepUpdate
      );

      expect(result.connectionValid).toBe(false);
      expect(result.classicApiAvailable).toBe(false);
      expect(result.proApiAvailable).toBe(false);

      // Should only call base connection step
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('includes authentication step when credentials provided', async () => {
      const mockToken = 'test-token-123';
      
      // Mock successful connection and auth
      mockFetch
        .mockResolvedValueOnce({ ok: true, status: 200, statusText: 'OK' })
        .mockResolvedValueOnce({ ok: true })
        .mockResolvedValueOnce({ ok: true })
        .mockResolvedValueOnce({ ok: true })
        .mockResolvedValueOnce({ ok: true, json: vi.fn().mockResolvedValue({}) })
        .mockResolvedValueOnce({ ok: true, json: vi.fn().mockResolvedValue({ token: mockToken }) });

      await service.testFullConnection(
        'mdm.test.com',
        '8443',
        'testuser',
        'testpass',
        mockStepUpdate
      );

      expect(mockStepUpdate).toHaveBeenCalledWith({
        step: 'auth',
        status: 'testing',
        message: 'Testing authentication...'
      });

      expect(mockStepUpdate).toHaveBeenCalledWith({
        step: 'auth',
        status: 'success',
        message: 'Authentication successful',
        data: { token: mockToken }
      });
    });

    it('reports authentication failure correctly', async () => {
      // Mock successful connection but failed auth
      mockFetch
        .mockResolvedValueOnce({ ok: true, status: 200, statusText: 'OK' })
        .mockResolvedValueOnce({ ok: true })
        .mockResolvedValueOnce({ ok: true })
        .mockResolvedValueOnce({ ok: true })
        .mockResolvedValueOnce({ ok: true, json: vi.fn().mockResolvedValue({}) })
        .mockResolvedValueOnce({ 
          ok: false, 
          status: 401,
          text: vi.fn().mockResolvedValue('Invalid credentials')
        });

      await service.testFullConnection(
        'mdm.test.com',
        '8443',
        'baduser',
        'badpass',
        mockStepUpdate
      );

      expect(mockStepUpdate).toHaveBeenCalledWith({
        step: 'auth',
        status: 'error',
        message: 'HTTP 401: Invalid credentials'
      });
    });
  });

  describe('constructor and debug logging', () => {
    it('uses default console.log when no debug logger provided', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      const serviceWithoutLogger = new JamfClientService();
      
      // Trigger a method that logs
      serviceWithoutLogger['debugLog']('test message');
      
      expect(consoleSpy).toHaveBeenCalledWith('test message');
      consoleSpy.mockRestore();
    });

    it('uses provided debug logger', () => {
      const customLogger = vi.fn();
      const serviceWithLogger = new JamfClientService(customLogger);
      
      serviceWithLogger['debugLog']('custom test message');
      
      expect(customLogger).toHaveBeenCalledWith('custom test message');
    });
  });
});