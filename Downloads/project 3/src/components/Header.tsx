import React from 'react';
import { Flag, Timer, Trophy, Settings, Database, Calendar, Award, Zap, BarChart3, Target } from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const Header: React.FC<HeaderProps> = ({ activeTab, onTabChange }) => {
  const tabs = [
    { id: 'live', label: 'Live Timing', icon: Timer },
    { id: 'telemetry', label: 'Telemetry', icon: Flag },
    { id: 'real-data', label: 'Real F1 Data', icon: Database },
    { id: 'schedule', label: 'Schedule', icon: Calendar },
    { id: 'results', label: 'Results', icon: Award },
    { id: 'fastest-lap', label: 'Fastest Lap', icon: Zap },
    { id: 'lap-comparison', label: 'Lap Compare', icon: BarChart3 },
    { id: 'driver-telemetry', label: 'Driver Analysis', icon: Target },
    { id: 'standings', label: 'Standings', icon: Trophy },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <header className="bg-gradient-to-r from-gray-900 via-red-900 to-gray-900 shadow-xl border-b border-red-600/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-3">
            <div className="bg-red-600 p-2 rounded-lg">
              <Flag className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">F1 Telemetry</h1>
              <p className="text-red-300 text-sm">Live Race Dashboard</p>
            </div>
          </div>
          
          <nav className="flex space-x-1 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => onTabChange(tab.id)}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg font-medium transition-all duration-200 whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-red-600 text-white shadow-lg'
                      : 'text-gray-300 hover:text-white hover:bg-gray-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:block text-xs">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
};

export default Header;