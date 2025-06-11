import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { BarChart3, Clock, Users, AlertCircle, CheckCircle, Timer, TrendingUp } from 'lucide-react';

interface LapComparisonData {
  year: number;
  event_name: string;
  session_type: string;
  comparison: {
    driver1: {
      code: string;
      name: string;
      team: string;
      team_color: string;
      lap_time: number;
      lap_number: number;
      telemetry: Array<{
        distance: number;
        speed: number;
        time: number;
      }>;
    };
    driver2: {
      code: string;
      name: string;
      team: string;
      team_color: string;
      lap_time: number;
      lap_number: number;
      telemetry: Array<{
        distance: number;
        speed: number;
        time: number;
      }>;
    };
    time_difference: number;
  };
}

const LapComparison: React.FC = () => {
  const [seasons, setSeasons] = useState<number[]>([]);
  const [selectedSeason, setSelectedSeason] = useState<number>(2024);
  const [events, setEvents] = useState<any[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<string>('');
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedSession, setSelectedSession] = useState<string>('');
  const [drivers, setDrivers] = useState<any[]>([]);
  const [driver1, setDriver1] = useState<string>('');
  const [driver2, setDriver2] = useState<string>('');
  const [comparisonData, setComparisonData] = useState<LapComparisonData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [apiStatus, setApiStatus] = useState<'checking' | 'available' | 'unavailable'>('checking');

  const API_BASE = 'http://localhost:8000/api';

  useEffect(() => {
    checkApiStatus();
  }, []);

  const checkApiStatus = async () => {
    try {
      const response = await fetch('http://localhost:8000/');
      const data = await response.json();
      setApiStatus(data.fastf1_available ? 'available' : 'unavailable');
      if (data.fastf1_available) {
        loadSeasons();
      }
    } catch (error) {
      setApiStatus('unavailable');
      setError('Backend API not available. Make sure the Python backend is running.');
    }
  };

  const loadSeasons = async () => {
    try {
      const response = await fetch(`${API_BASE}/seasons`);
      const data = await response.json();
      setSeasons(data.seasons);
      setSelectedSeason(data.current_season);
      loadEvents(data.current_season);
    } catch (error) {
      setError('Failed to load seasons');
    }
  };

  const loadEvents = async (year: number) => {
    try {
      const response = await fetch(`${API_BASE}/seasons/${year}/events`);
      const data = await response.json();
      setEvents(data.events);
      setSelectedEvent('');
      setSessions([]);
      setDrivers([]);
      setComparisonData(null);
    } catch (error) {
      setError('Failed to load events');
    }
  };

  const loadSessions = async (year: number, eventName: string) => {
    try {
      const response = await fetch(`${API_BASE}/sessions/${year}/${encodeURIComponent(eventName)}`);
      const data = await response.json();
      setSessions(data.sessions);
      setSelectedSession('');
      setDrivers([]);
      setComparisonData(null);
    } catch (error) {
      setError('Failed to load sessions');
    }
  };

  const loadDrivers = async (year: number, eventName: string, sessionType: string) => {
    try {
      const response = await fetch(`${API_BASE}/session/${year}/${encodeURIComponent(eventName)}/${sessionType}/drivers`);
      const data = await response.json();
      setDrivers(data.drivers);
      setDriver1('');
      setDriver2('');
      setComparisonData(null);
    } catch (error) {
      setError('Failed to load drivers');
    }
  };

  const loadComparison = async () => {
    if (!driver1 || !driver2 || !selectedEvent || !selectedSession) return;
    
    setLoading(true);
    try {
      const response = await fetch(
        `${API_BASE}/lap-comparison/${selectedSeason}/${encodeURIComponent(selectedEvent)}/${selectedSession}?driver1=${driver1}&driver2=${driver2}`
      );
      const data = await response.json();
      setComparisonData(data);
    } catch (error) {
      setError('Failed to load lap comparison data');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (ms: number): string => {
    const minutes = Math.floor(ms / 60000);
    const seconds = ((ms % 60000) / 1000).toFixed(3);
    return `${minutes}:${seconds.padStart(6, '0')}`;
  };

  const formatTimeDifference = (ms: number): string => {
    const sign = ms >= 0 ? '+' : '-';
    const absMs = Math.abs(ms);
    return `${sign}${(absMs / 1000).toFixed(3)}s`;
  };

  const mergeSpeedTraces = () => {
    if (!comparisonData) return [];
    
    const { driver1: d1, driver2: d2 } = comparisonData.comparison;
    const maxDistance = Math.max(
      Math.max(...d1.telemetry.map(t => t.distance)),
      Math.max(...d2.telemetry.map(t => t.distance))
    );
    
    const merged = [];
    const step = maxDistance / 200; // 200 data points
    
    for (let distance = 0; distance <= maxDistance; distance += step) {
      // Find closest telemetry points for each driver
      const d1Point = d1.telemetry.reduce((prev, curr) => 
        Math.abs(curr.distance - distance) < Math.abs(prev.distance - distance) ? curr : prev
      );
      const d2Point = d2.telemetry.reduce((prev, curr) => 
        Math.abs(curr.distance - distance) < Math.abs(prev.distance - distance) ? curr : prev
      );
      
      merged.push({
        distance: Math.round(distance),
        [`${d1.code}_speed`]: Math.round(d1Point.speed),
        [`${d2.code}_speed`]: Math.round(d2Point.speed),
      });
    }
    
    return merged;
  };

  if (apiStatus === 'checking') {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p className="text-gray-300">Checking API status...</p>
        </div>
      </div>
    );
  }

  if (apiStatus === 'unavailable') {
    return (
      <div className="bg-red-900/20 border border-red-600/30 rounded-xl p-6">
        <div className="flex items-start space-x-4">
          <AlertCircle className="w-6 h-6 text-red-400 mt-1" />
          <div>
            <h3 className="text-lg font-bold text-white mb-2">Backend API Not Available</h3>
            <p className="text-red-200 mb-4">
              The FastF1 backend API is not running. Please start the backend to compare lap times.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* API Status */}
      <div className="bg-green-900/20 border border-green-600/30 rounded-xl p-4">
        <div className="flex items-center space-x-3">
          <CheckCircle className="w-5 h-5 text-green-400" />
          <span className="text-green-200">FastF1 API Connected - Real F1 Lap Comparison</span>
        </div>
      </div>

      {/* Selection Controls */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center space-x-2">
          <BarChart3 className="w-6 h-6 text-blue-400" />
          <span>Lap Time Comparison</span>
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          {/* Season Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Season</label>
            <select
              value={selectedSeason}
              onChange={(e) => {
                const year = Number(e.target.value);
                setSelectedSeason(year);
                loadEvents(year);
              }}
              className="w-full bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-500"
            >
              {seasons.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>

          {/* Event Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Grand Prix</label>
            <select
              value={selectedEvent}
              onChange={(e) => {
                setSelectedEvent(e.target.value);
                if (e.target.value) {
                  loadSessions(selectedSeason, e.target.value);
                }
              }}
              className="w-full bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-500"
              disabled={events.length === 0}
            >
              <option value="">Select Event</option>
              {events.map(event => (
                <option key={event.event_name} value={event.event_name}>
                  {event.event_name}
                </option>
              ))}
            </select>
          </div>

          {/* Session Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Session</label>
            <select
              value={selectedSession}
              onChange={(e) => {
                setSelectedSession(e.target.value);
                if (e.target.value && selectedEvent) {
                  loadDrivers(selectedSeason, selectedEvent, e.target.value);
                }
              }}
              className="w-full bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-500"
              disabled={sessions.length === 0}
            >
              <option value="">Select Session</option>
              {sessions.map(session => (
                <option key={session.session_type} value={session.session_type}>
                  {session.session_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Driver Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Driver 1</label>
            <select
              value={driver1}
              onChange={(e) => setDriver1(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-500"
              disabled={drivers.length === 0}
            >
              <option value="">Select Driver 1</option>
              {drivers.map(driver => (
                <option key={driver.driver_code} value={driver.driver_code}>
                  {driver.full_name} ({driver.driver_code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Driver 2</label>
            <select
              value={driver2}
              onChange={(e) => setDriver2(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-500"
              disabled={drivers.length === 0}
            >
              <option value="">Select Driver 2</option>
              {drivers.filter(d => d.driver_code !== driver1).map(driver => (
                <option key={driver.driver_code} value={driver.driver_code}>
                  {driver.full_name} ({driver.driver_code})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4">
          <button
            onClick={loadComparison}
            disabled={!driver1 || !driver2 || loading}
            className="bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white px-6 py-2 rounded-lg font-medium transition-colors"
          >
            {loading ? 'Loading...' : 'Compare Laps'}
          </button>
        </div>

        {error && (
          <div className="mt-4 bg-red-900/20 border border-red-600/30 rounded-lg p-3">
            <p className="text-red-200">{error}</p>
          </div>
        )}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center h-32">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mx-auto mb-2"></div>
            <p className="text-gray-300">Loading lap comparison...</p>
          </div>
        </div>
      )}

      {/* Comparison Results */}
      {comparisonData && !loading && (
        <div className="space-y-6">
          {/* Comparison Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Driver 1 */}
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center space-x-3 mb-4">
                <div 
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: comparisonData.comparison.driver1.team_color }}
                />
                <h3 className="text-lg font-bold text-white">{comparisonData.comparison.driver1.name}</h3>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-400">Team:</span>
                  <span className="text-white">{comparisonData.comparison.driver1.team}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Lap Time:</span>
                  <span className="text-white font-mono">{formatTime(comparisonData.comparison.driver1.lap_time)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Lap Number:</span>
                  <span className="text-white">{comparisonData.comparison.driver1.lap_number}</span>
                </div>
              </div>
            </div>

            {/* Driver 2 */}
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center space-x-3 mb-4">
                <div 
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: comparisonData.comparison.driver2.team_color }}
                />
                <h3 className="text-lg font-bold text-white">{comparisonData.comparison.driver2.name}</h3>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-400">Team:</span>
                  <span className="text-white">{comparisonData.comparison.driver2.team}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Lap Time:</span>
                  <span className="text-white font-mono">{formatTime(comparisonData.comparison.driver2.lap_time)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Lap Number:</span>
                  <span className="text-white">{comparisonData.comparison.driver2.lap_number}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Time Difference */}
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl p-6 border border-blue-500/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="bg-blue-500 p-3 rounded-full">
                  <TrendingUp className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-white">Time Difference</h3>
                  <div className="text-blue-200">
                    {comparisonData.comparison.driver2.name} vs {comparisonData.comparison.driver1.name}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className={`text-3xl font-mono font-bold ${
                  comparisonData.comparison.time_difference >= 0 ? 'text-red-300' : 'text-green-300'
                }`}>
                  {formatTimeDifference(comparisonData.comparison.time_difference)}
                </div>
                <div className="text-blue-200">
                  {comparisonData.comparison.time_difference >= 0 ? 'Slower' : 'Faster'}
                </div>
              </div>
            </div>
          </div>

          {/* Speed Comparison Chart */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-lg font-bold text-white mb-4">Speed Comparison</h3>
            <div className="h-96">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={mergeSpeedTraces()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="distance" stroke="#9CA3AF" />
                  <YAxis stroke="#9CA3AF" />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: '#1F2937',
                      border: '1px solid #374151',
                      borderRadius: '8px',
                      color: '#FFFFFF'
                    }}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey={`${comparisonData.comparison.driver1.code}_speed`}
                    stroke={comparisonData.comparison.driver1.team_color}
                    strokeWidth={2} 
                    dot={false} 
                    name={`${comparisonData.comparison.driver1.code} Speed (km/h)`}
                  />
                  <Line 
                    type="monotone" 
                    dataKey={`${comparisonData.comparison.driver2.code}_speed`}
                    stroke={comparisonData.comparison.driver2.team_color}
                    strokeWidth={2} 
                    dot={false} 
                    name={`${comparisonData.comparison.driver2.code} Speed (km/h)`}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !comparisonData && driver1 && driver2 && (
        <div className="text-center py-12">
          <BarChart3 className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-400 mb-2">Ready to Compare</h3>
          <p className="text-gray-500">Click "Compare Laps" to analyze the selected drivers.</p>
        </div>
      )}
    </div>
  );
};

export default LapComparison;