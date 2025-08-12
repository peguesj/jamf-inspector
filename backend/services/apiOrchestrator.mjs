/**
 * API Orchestrator Service
 * Manages API configurations and endpoints
 */

class ApiOrchestrator {
  constructor() {
    this.configurations = new Map();
  }
  
  getAllConfigurations() {
    return this.configurations;
  }
  
  addConfiguration(baseUrl, config) {
    this.configurations.set(baseUrl, {
      endpoints: config.endpoints || [],
      discoveredAt: new Date().toISOString(),
      schemas: config.schemas || null,
      tokenInfo: config.tokenInfo || null
    });
  }
  
  getConfiguration(baseUrl) {
    return this.configurations.get(baseUrl);
  }
  
  clearConfigurations() {
    this.configurations.clear();
  }
}

export const apiOrchestrator = new ApiOrchestrator();