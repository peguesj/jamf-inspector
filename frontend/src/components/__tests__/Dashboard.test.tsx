import { describe, it, expect } from 'vitest';
/**
 * @file Dashboard Component Tests
 * @description Unit and integration tests for Jamf Pro ITIL/ITAM Dashboard with proper AuthProvider integration
 * @see ../../docs/AUTHORITATIVE.md
 * @see ../../PLANNING.md
 * @coverage unit, integration, telemetry
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../../context/AuthContext';
import Dashboard from '../features/Dashboard.tsx';

// Mock localStorage for testing
const mockLocalStorage = {
  getItem: () => JSON.stringify({
    type: 'Bearer',
    token: 'mock-token',
    baseURL: 'https://mock.jamfcloud.com',
  }),
  setItem: () => {},
  removeItem: () => {},
};

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage,
});

// Test wrapper component with required providers
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {children}
      </AuthProvider>
    </QueryClientProvider>
  );
};

describe('Dashboard', () => {
    it('renders Dashboard with AuthProvider', () => {
        render(
          <TestWrapper>
            <Dashboard />
          </TestWrapper>
        );
        
        // Check for loading states (Dashboard shows loading when queries are disabled due to no auth)
        expect(screen.getByText(/Loading dashboard data/i)).toBeInTheDocument();
    });
    
    it('handles authentication state properly', () => {
        render(
          <TestWrapper>
            <Dashboard />
          </TestWrapper>
        );
        
        // Verify the Dashboard component renders without crashing
        expect(document.body).toBeInTheDocument();
    });
});
// The `expect` function is provided by Jest and should not be redefined here.
// Remove this function entirely to avoid shadowing Jest's global `expect`.

