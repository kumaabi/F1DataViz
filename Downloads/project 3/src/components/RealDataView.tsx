import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Calendar, MapPin, Users, Download, Play, AlertCircle, CheckCircle } from 'lucide-react';

interface Season {
  year: number;
}

interface Event {
  round_number: number;
  event_name: string;
  location: string;
  country: string;
  event_date: string;
}

interface Session {
  session_type: string;
  session_name: string;
  date: string;
  session_status: string;
}

interface Driver {
  driver_code: string;
  full_name: string;
  team: string;
  team_color: string;
  driver_number: string;
  abbreviation: string;
}

interface TelemetryPoint {
  time: number;
  distance: number;
  speed: number;
  throttle: number;
  brake: number;
  gear: number;
  rpm: number;
  drs: number;
}

interface TelemetryData {
  driver: string;
  lap_number: number;
  lap_time: number;
  telemetry: TelemetryPoint[];
}

const RealDataView: React.FC = () => {
  const [seasons, setSeasons] = useState<number[]>([]);
  const [selectedSeason, setSelectedSeason] = useState<number>(2024);
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<string>('');
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedSession, setSelectedSession] = useState<string>('');
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [selectedDriver, setSelectedDriver] = useState<string>('');
  const [telemetryData, setTelemetryData] = useState<TelemetryData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [apiStatus, setApiStatus] = useState<'checking' | 'available' | 'unavailable'>('checking');

  const API_BASE = 'http://localhost:8000/api';

  // Check API status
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
    } catch (error) {
      setError('Failed to load seasons');
    }
  };

  const loadEvents = async (year: number) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/seasons/${year}/events`);
      const data = await response.json();
      setEvents(data.events);
      setSelectedEvent('');
      setSessions([]);
      setDrivers([]);
      setTelemetryData(null);
    } catch (error) {
      setError('Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  const loadSessions = async (year: number, eventName: string) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/sessions/${year}/${encodeURIComponent(eventName)}`);
      const data = await response.json();
      setSessions(data.sessions);
      setSelectedSession('');
      setDrivers([]);
      setTelemetryData(null);
    } catch (error) {
      setError('Failed to load sessions');
    } finally {
      setLoading(false);
    }
  };

  const loadDrivers = async (year: number, eventName: string, sessionType: string) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/session/${year}/${encodeURIComponent(eventName)}/${sessionType}/drivers`);
      const data = await response.json();
      setDrivers(data.drivers);
      setSelectedDriver('');
      setTelemetryData(null);
    } catch (error) {
      setError('Failed to load drivers');
    } finally {
      setLoading(false);
    }
  };

  const loadTelemetry = async (year: number, eventName: string, sessionType: string, driver: string) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/session/${year}/${encodeURIComponent(eventName)}/${sessionType}/telemetry?driver=${driver}`);
      const data = await response.json();
      setTelemetryData(data);
    } catch (error) {
      setError('Failed to load telemetry data');
    } finally {
      setLoading(false);
    }
  };

  const formatTelemetryForChart = (telemetry: TelemetryPoint[]) => {
    return telemetry.map((point, index) => ({
      time: (point.time / 1000).toFixed(1),
      distance: Math.round(point.distance),
      speed: Math.round(point.speed),
      throttle: Math.round(point.throttle),
      brake: Math.round(point.brake),
      gear: point.gear,
      rpm: Math.round(point.rpm),
    }));
  };

  const formatTime = (ms: number): string => {
    const minutes = Math.floor(ms / 60000);
    const seconds = ((ms % 60000) / 1000).toFixed(3);
    return `${minutes}:${seconds.padStart(6, '0')}`;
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
              The FastF1 backend API is not running or FastF1 library is not installed.
            </p>
            <div className="bg-red-800/30 rounded-lg p-4">
              <h4 className="text-white font-semibold mb-2">To enable real F1 data:</h4>
              <ol className="text-red-100 text-sm space-y-1 list-decimal list-inside">
                <li>Install FastF1: <code className="bg-red-700/50 px-2 py-1 rounded">pip install fastf1</code></li>
                <li>Start the backend: <code className="bg-red-700/50 px-2 py-1 rounded">cd backend && python main.py</code></li>
                <li>Refresh this page</li>
              </ol>
            </div>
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
          <span className="text-green-200">FastF1 API Connected - Real F1 Data Available</span>
        </div>
      </div>

      {/* Selection Controls */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-xl font-bold text-white mb-4">Real F1 Data Analysis</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Season Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              <Calendar className="w-4 h-4 inline mr-1" />
              Season
            </label>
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
            <label className="block text-sm font-medium text-gray-300 mb-2">
              <MapPin className="w-4 h-4 inline mr-1" />
              Grand Prix
            </label>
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
            <label className="block text-sm font-medium text-gray-300 mb-2">
              <Play className="w-4 h-4 inline mr-1" />
              Session
            </label>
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

          {/* Driver Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              <Users className="w-4 h-4 inline mr-1" />
              Driver
            </label>
            <select
              value={selectedDriver}
              onChange={(e) => {
                setSelectedDriver(e.target.value);
                if (e.target.value && selectedEvent && selectedSession) {
                  loadTelemetry(selectedSeason, selectedEvent, selectedSession, e.target.value);
                }
              }}
              className="w-full bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-500"
              disabled={drivers.length === 0}
            >
              <option value="">Select Driver</option>
              {drivers.map(driver => (
                <option key={driver.driver_code} value={driver.driver_code}>
                  {driver.full_name} ({driver.driver_code})
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="mt-4 bg-red-900/20 border border-red-600/30 rounded-lg p-3">
            <p className="text-red-200">{error}</p>
          </div>
        )}
      </div>

      {/* Loading Indicator */}
      {loading && (
        <div className="flex items-center justify-center h-32">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mx-auto mb-2"></div>
            <p className="text-gray-300">Loading F1 data...</p>
          </div>
        </div>
      )}

      {/* Telemetry Data Display */}
      {telemetryData && (
        <div className="space-y-6">
          {/* Lap Information */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-lg font-bold text-white mb-4">Lap Information</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <div className="text-2xl font-bold text-white">{telemetryData.driver}</div>
                <div className="text-gray-400">Driver</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-white">Lap {telemetryData.lap_number}</div>
                <div className="text-gray-400">Lap Number</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-white">{formatTime(telemetryData.lap_time)}</div>
                <div className="text-gray-400">Lap Time</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-white">{telemetryData.telemetry.length}</div>
                <div className="text-gray-400">Data Points</div>
              </div>
            </div>
          </div>

          {/* Speed Chart */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-lg font-bold text-white mb-4">Speed Trace</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={formatTelemetryForChart(telemetryData.telemetry)}>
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
                  <Line type="monotone" dataKey="speed" stroke="#3B82F6" strokeWidth={2} dot={false} name="Speed (km/h)" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Throttle and Brake Chart */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-lg font-bold text-white mb-4">Throttle & Brake Application</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={formatTelemetryForChart(telemetryData.telemetry)}>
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
                  <Line type="monotone" dataKey="throttle" stroke="#10B981" strokeWidth={2} dot={false} name="Throttle %" />
                  <Line type="monotone" dataKey="brake" stroke="#EF4444" strokeWidth={2} dot={false} name="Brake %" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Gear and RPM Chart */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-lg font-bold text-white mb-4">Gear & RPM</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={formatTelemetryForChart(telemetryData.telemetry)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="distance" stroke="#9CA3AF" />
                  <YAxis yAxisId="left" stroke="#9CA3AF" />
                  <YAxis yAxisId="right" orientation="right" stroke="#9CA3AF" />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: '#1F2937',
                      border: '1px solid #374151',
                      borderRadius: '8px',
                      color: '#FFFFFF'
                    }}
                  />
                  <Legend />
                  <Line yAxisId="left" type="monotone" dataKey="gear" stroke="#F59E0B" strokeWidth={2} dot={false} name="Gear" />
                  <Line yAxisId="right" type="monotone" dataKey="rpm" stroke="#8B5CF6" strokeWidth={2} dot={false} name="RPM" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RealDataView;