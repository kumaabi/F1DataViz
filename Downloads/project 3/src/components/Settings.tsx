import React, { useState } from 'react';
import { Save, Download, Settings2, Database, Wifi, Bell, BookOpen, Play } from 'lucide-react';

const Settings: React.FC = () => {
  const [apiUrl, setApiUrl] = useState('http://localhost:8000');
  const [refreshRate, setRefreshRate] = useState(1000);
  const [notifications, setNotifications] = useState(true);
  const [darkMode, setDarkMode] = useState(true);

  const handleSaveSettings = () => {
    localStorage.setItem('f1-settings', JSON.stringify({
      apiUrl,
      refreshRate,
      notifications,
      darkMode
    }));
    alert('Settings saved successfully!');
  };

  const handleExportData = () => {
    const data = {
      timestamp: new Date().toISOString(),
      settings: { apiUrl, refreshRate, notifications, darkMode },
      exportedBy: 'F1 Telemetry Dashboard'
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `f1-dashboard-settings-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Welcome Message for Beginners */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl p-6 border border-blue-500/30">
        <div className="flex items-start space-x-4">
          <div className="bg-blue-500 p-3 rounded-full">
            <BookOpen className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white mb-2">Welcome to F1 Telemetry Dashboard!</h2>
            <p className="text-blue-100 mb-4">
              You're currently viewing a fully functional F1 dashboard with realistic mock data. 
              This shows you exactly what the app will look like with real Formula 1 telemetry!
            </p>
            <div className="bg-blue-500/20 rounded-lg p-4">
              <h3 className="text-white font-semibold mb-2">What you can do right now:</h3>
              <ul className="text-blue-100 text-sm space-y-1">
                <li>• View live timing data that updates automatically</li>
                <li>• Explore interactive telemetry charts with speed, throttle, and brake data</li>
                <li>• Check driver standings and championship points</li>
                <li>• Click on different drivers to see their individual data</li>
                <li>• Everything is responsive - try it on your phone!</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <div className="flex items-center space-x-3 mb-6">
          <Settings2 className="w-6 h-6 text-red-400" />
          <h2 className="text-2xl font-bold text-white">Dashboard Settings</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* API Configuration */}
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
                <Database className="w-5 h-5 text-blue-400" />
                <span>API Configuration</span>
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Backend API URL
                  </label>
                  <input
                    type="url"
                    value={apiUrl}
                    onChange={(e) => setApiUrl(e.target.value)}
                    className="w-full bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    placeholder="http://localhost:8000"
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    URL of your FastF1 Python backend API
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Data Refresh Rate (ms)
                  </label>
                  <select
                    value={refreshRate}
                    onChange={(e) => setRefreshRate(Number(e.target.value))}
                    className="w-full bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  >
                    <option value={500}>500ms (Very Fast)</option>
                    <option value={1000}>1000ms (Fast)</option>
                    <option value={2000}>2000ms (Normal)</option>
                    <option value={5000}>5000ms (Slow)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Display Settings */}
            <div>
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
                <Settings2 className="w-5 h-5 text-green-400" />
                <span>Display Settings</span>
              </h3>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium text-gray-300">
                      Dark Mode
                    </label>
                    <p className="text-xs text-gray-400">
                      Toggle dark/light theme
                    </p>
                  </div>
                  <button
                    onClick={() => setDarkMode(!darkMode)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      darkMode ? 'bg-red-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        darkMode ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium text-gray-300">
                      Push Notifications
                    </label>
                    <p className="text-xs text-gray-400">
                      Receive race alerts and updates
                    </p>
                  </div>
                  <button
                    onClick={() => setNotifications(!notifications)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      notifications ? 'bg-red-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        notifications ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Connection Status & Actions */}
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
                <Wifi className="w-5 h-5 text-purple-400" />
                <span>Connection Status</span>
              </h3>
              
              <div className="bg-gray-700 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-gray-300">Frontend Dashboard</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="text-green-400 text-sm">Running</span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between mb-3">
                  <span className="text-gray-300">Mock Data</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="text-green-400 text-sm">Active</span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between mb-3">
                  <span className="text-gray-300">Real F1 API</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                    <span className="text-yellow-400 text-sm">Not Connected</span>
                  </div>
                </div>
                
                <div className="mt-4 p-3 bg-green-600/20 border border-green-600/30 rounded-lg">
                  <div className="flex items-start space-x-2">
                    <Play className="w-4 h-4 text-green-400 mt-0.5" />
                    <div className="text-sm text-green-300">
                      <strong>Perfect!</strong> Your dashboard is running with realistic F1 data. 
                      Everything you see works exactly like it would with real telemetry.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Start Guide */}
            <div>
              <h3 className="text-lg font-semibold text-white mb-4">Quick Start Guide</h3>
              <div className="bg-gray-700 rounded-lg p-4">
                <div className="text-sm text-gray-300 space-y-3">
                  <div className="flex items-start space-x-3">
                    <div className="bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">1</div>
                    <div>
                      <strong className="text-white">Explore the Dashboard</strong>
                      <p className="text-xs text-gray-400">Click through the tabs above to see live timing, telemetry charts, and standings</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <div className="bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">2</div>
                    <div>
                      <strong className="text-white">Try Interactive Features</strong>
                      <p className="text-xs text-gray-400">Click on different drivers, toggle chart metrics, and watch the live updates</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <div className="bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">3</div>
                    <div>
                      <strong className="text-white">Test Responsiveness</strong>
                      <p className="text-xs text-gray-400">Resize your browser or try it on mobile - everything adapts perfectly</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4 mt-8 pt-6 border-t border-gray-700">
          <button
            onClick={handleSaveSettings}
            className="flex items-center justify-center space-x-2 bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg font-medium transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>Save Settings</span>
          </button>
          
          <button
            onClick={handleExportData}
            className="flex items-center justify-center space-x-2 bg-gray-600 hover:bg-gray-700 text-white px-6 py-2 rounded-lg font-medium transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export Settings</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;