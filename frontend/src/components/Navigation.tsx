import React from 'react';
import { 
  HomeIcon, 
  ComputerDesktopIcon, 
  WrenchScrewdriverIcon, 
  DocumentTextIcon, 
  UsersIcon, 
  UserGroupIcon, 
  CheckCircleIcon, 
  ChatBubbleLeftRightIcon, 
  Cog6ToothIcon 
} from '@heroicons/react/24/outline';
import { Link, useLocation } from 'react-router-dom';
import { useJamf } from '../context/JamfContext';
import { DynamicNavigation } from './DynamicNavigation';

/**
 * Navigation - Main sidebar navigation for Jamf Inspector dashboard
 * @see https://www.heroui.com/docs/components/navigation
 */
export interface NavigationItem {
  label: string;
  icon: React.ReactNode;
  to: string;
}

const dashboardItems: NavigationItem[] = [
  { label: 'Dashboard', icon: <HomeIcon className="w-5 h-5" />, to: '/' },
];

const managementItems: NavigationItem[] = [
  { label: 'Devices', icon: <ComputerDesktopIcon className="w-5 h-5" />, to: '/devices' },
  { label: 'Policies', icon: <WrenchScrewdriverIcon className="w-5 h-5" />, to: '/policies' },
  { label: 'Profiles', icon: <DocumentTextIcon className="w-5 h-5" />, to: '/profiles' },
  { label: 'Users', icon: <UsersIcon className="w-5 h-5" />, to: '/users' },
  { label: 'Groups', icon: <UserGroupIcon className="w-5 h-5" />, to: '/groups' },
];

const systemItems: NavigationItem[] = [
  { label: 'Approvals', icon: <CheckCircleIcon className="w-5 h-5" />, to: '/approvals' },
  { label: 'Feedback', icon: <ChatBubbleLeftRightIcon className="w-5 h-5" />, to: '/feedback' },
  { label: 'Settings', icon: <Cog6ToothIcon className="w-5 h-5" />, to: '/settings' },
];

interface NavigationProps {
  isCollapsed?: boolean;
  server?: string;
  version?: string;
  lastUpdated?: string;
}

const Navigation: React.FC<NavigationProps> = ({ isCollapsed = false }) => {
  const location = useLocation();
  const { connection } = useJamf();
  
  // Use Jamf connection info if available, otherwise use defaults
  const server = connection.isConnected && connection.host ? connection.host : 'No Server Connected';
  const version = connection.isConnected && connection.version ? connection.version : 'N/A';
  const lastUpdated = connection.isConnected && connection.lastUpdated 
    ? new Date(connection.lastUpdated).toLocaleDateString() 
    : 'N/A';
  
  return (
    <nav className={`bg-blue-950 text-white min-h-screen flex flex-col py-6 px-2 shadow-lg transition-all duration-300 ${
      isCollapsed ? 'w-16' : 'w-56'
    }`}>
      {/* Server Info */}
      {!isCollapsed && (
        <div className="mb-4 p-3 bg-blue-900 rounded-lg text-sm">
          <div className="font-semibold text-blue-200">{server}</div>
          <div className="text-xs text-blue-300 mt-1">
            <div>Version: {version}</div>
            <div>Updated: {lastUpdated}</div>
          {connection.isConnected ? (
            <>
              <div className="mt-2 pt-2 border-t border-blue-800">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                  <span>Connected</span>
                </div>
                <div className="text-xs opacity-75 mt-1">{connection.username || 'API User'}</div>
              </div>
            </>
          ) : (
            <>
              <div className="mt-2 pt-2 border-t border-blue-800">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                  <span>Not Connected</span>
                </div>
                <div className="text-xs opacity-75 mt-1">Configure in Settings</div>
              </div>
            </>
          )}
          </div>
        </div>
      )}

      {/* Dashboard Section */}
      <div className="mb-6">
        <ul className="space-y-1">
          {dashboardItems.map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'} px-4 py-2 rounded hover:bg-blue-800 transition-colors ${location.pathname === item.to ? 'bg-blue-800 font-semibold' : ''}`}
                aria-current={location.pathname === item.to ? 'page' : undefined}
                title={isCollapsed ? item.label : undefined}
              >
                {item.icon}
                {!isCollapsed && <span>{item.label}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Management Section */}
      <div className="mb-6">
        {!isCollapsed && <h3 className="text-xs font-semibold text-blue-300 uppercase tracking-wider px-4 mb-2">Management</h3>}
        <ul className="space-y-1">
          {managementItems.map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'} px-4 py-2 rounded hover:bg-blue-800 transition-colors ${location.pathname === item.to ? 'bg-blue-800 font-semibold' : ''}`}
                aria-current={location.pathname === item.to ? 'page' : undefined}
                title={isCollapsed ? item.label : undefined}
              >
                {item.icon}
                {!isCollapsed && <span>{item.label}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* System Section */}
      <div className="mb-6">
        {!isCollapsed && <h3 className="text-xs font-semibold text-blue-300 uppercase tracking-wider px-4 mb-2">System</h3>}
        <ul className="space-y-1">
          {systemItems.map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'} px-4 py-2 rounded hover:bg-blue-800 transition-colors ${location.pathname === item.to ? 'bg-blue-800 font-semibold' : ''}`}
                aria-current={location.pathname === item.to ? 'page' : undefined}
                title={isCollapsed ? item.label : undefined}
              >
                {item.icon}
                {!isCollapsed && <span>{item.label}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Dynamic Resources Section */}
      {!isCollapsed && connection.isConnected && (
        <div className="mt-auto border-t border-blue-800 pt-4">
          <h3 className="text-xs font-semibold text-blue-300 uppercase tracking-wider px-4 mb-2">Dynamic Resources</h3>
          <DynamicNavigation />
        </div>
      )}
    </nav>
  );
};

export default Navigation;
