import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Target, Clock, Users, AlertCircle, CheckCircle, Gauge, Zap, Activity } from 'lucide-react';

interface DriverTelemetryData {
  year: number;
  event_name: string;
  session_type: string;
  driver: {
    code: string;
    name: string;
    team: string;
    team_color: string;
    lap_number: number;
    lap_time: number;
    sector_1: number;
    sector_2: number;
    sector_3: number;
    compound: string;
    tyre_life: number;
  };
  telemetry: Array<{
    time: number;
    distance: number;
    speed: number;
    throttle: number;
    brake: number;
    gear: number;
    rpm: number;
    drs: number;
  }>;
  data_points: number;
}

const DriverTelemetry: React.FC = () => {
  const [seasons, setSeasons] = useState<number[]>([]);
  const [selectedSeason, setSelectedSeason] = useState<number>(2024);
  const [events, setEvents] = useState<any[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<string>('');
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedSession, setSelectedSession] = useState<string>('');
  const [drivers, setDrivers] = useState<any[]>([]);
  const [selectedDriver, setSelectedDriver] = useState<string>('');
  const [telemetryData, setTelemetryData] = useState<DriverTelemetryData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [apiStatus, setApiStatus] = useState<'checking' | 'available' | 'unavailable'>('checking');
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>(['speed', 'throttle', 'brake']);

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
      setTelemetryData(null);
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
      setTelemetryData(null);
    } catch (error) {
      setError('Failed to load sessions');
    }
  };

  const loadDrivers = async (year: number, eventName: string, sessionType: string) => {
    try {
      const response = await fetch(`${API_BASE}/session/${year}/${encodeURIComponent(eventName)}/${sessionType}/drivers`);
      const data = await response.json();
      setDrivers(data.drivers);
      setSelectedDriver('');
      setTelemetryData(null);
    } catch (error) {
      setError('Failed to load drivers');
    }
  };

  const loadTelemetry = async (year: number, eventName: string, sessionType: string, driver: string) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/driver-fastest-lap/${year}/${encodeURIComponent(eventName)}/${sessionType}/${driver}`);
      const data = await response.json();
      setTelemetryData(data);
    } catch (error) {
      setError('Failed to load driver telemetry');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (ms: number): string => {
    const minutes = Math.floor(ms / 60000);
    const seconds = ((ms % 60000) / 1000).toFixed(3);
    return `${minutes}:${seconds.padStart(6, '0')}`;
  };

  const formatTelemetryForChart = (telemetry: any[]) => {
    return telemetry.map((point, index) => ({
      distance: Math.round(point.distance),
      speed: Math.round(point.speed),
      throttle: Math.round(point.throttle),
      brake: Math.round(point.brake),
      gear: point.gear,
      rpm: Math.round(point.rpm),
      drs: point.drs,
    }));
  };

  const metricOptions = [
    { id: 'speed', label: 'Speed (km/h)', color: '#3B82F6', icon: Activity },
    { id: 'throttle', label: 'Throttle (%)', color: '#10B981', icon: Zap },
    { id: 'brake', label: 'Brake (%)', color: '#EF4444', icon: Target },
    { id: 'rpm', label: 'RPM', color: '#F59E0B', icon: Gauge },
  ];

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
              The FastF1 backend API is not running. Please start the backend to analyze driver telemetry.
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
          <span className="text-green-200">FastF1 API Connected - Real F1 Driver Telemetry</span>
        </div>
      </div>

      {/* Selection Controls */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center space-x-2">
          <Target className="w-6 h-6 text-green-400" />
          <span>Driver Telemetry Analysis</span>
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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

          {/* Driver Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Driver</label>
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

        {/* Metric Selection */}
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-300 mb-2">Telemetry Metrics</label>
          <div className="flex flex-wrap gap-2">
            {metricOptions.map((metric) => {
              const Icon = metric.icon;
              return (
                <button
                  key={metric.id}
                  onClick={() => {
                    setSelectedMetrics(prev =>
                      prev.includes(metric.id)
                        ? prev.filter(m => m !== metric.id)
                        : [...prev, metric.id]
                    );
                  }}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    selectedMetrics.includes(metric.id)
                      ? 'bg-red-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{metric.label.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>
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
            <p className="text-gray-300">Loading driver telemetry...</p>
          </div>
        </div>
      )}

      {/* Telemetry Data */}
      {telemetryData && !loading && (
        <div className="space-y-6">
          {/* Driver Info */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div 
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: telemetryData.driver.team_color }}
                />
                <div>
                  <h3 className="text-2xl font-bold text-white">{telemetryData.driver.name}</h3>
                  <div className="text-gray-400">{telemetryData.driver.team}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-mono text-white font-bold">
                  {formatTime(telemetryData.driver.lap_time)}
                </div>
                <div className="text-gray-400">Fastest Lap</div>
              </div>
            </div>
          </div>

          {/* Lap Details */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
              <div className="text-sm text-gray-400">Lap Number</div>
              <div className="text-xl font-bold text-white">{telemetryData.driver.lap_number}</div>
            </div>
            <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
              <div className="text-sm text-gray-400">Tire Compound</div>
              <div className="text-xl font-bold text-white">{telemetryData.driver.compound || 'Unknown'}</div>
            </div>
            <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
              <div className="text-sm text-gray-400">Tire Age</div>
              <div className="text-xl font-bold text-white">
                {telemetryData.driver.tyre_life ? `${telemetryData.driver.tyre_life} laps` : 'Unknown'}
              </div>
            </div>
            <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
              <div className="text-sm text-gray-400">Data Points</div>
              <div className="text-xl font-bold text-white">{telemetryData.data_points}</div>
            </div>
          </div>

          {/* Sector Times */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
              <div className="flex items-center space-x-2 mb-2">
                <Clock className="w-4 h-4 text-purple-400" />
                <div className="text-sm text-gray-400">Sector 1</div>
              </div>
              <div className="text-lg font-bold text-white">
                {telemetryData.driver.sector_1 ? formatTime(telemetryData.driver.sector_1) : 'N/A'}
              </div>
            </div>
            <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
              <div className="flex items-center space-x-2 mb-2">
                <Clock className="w-4 h-4 text-yellow-400" />
                <div className="text-sm text-gray-400">Sector 2</div>
              </div>
              <div className="text-lg font-bold text-white">
                {telemetryData.driver.sector_2 ? formatTime(telemetryData.driver.sector_2) : 'N/A'}
              </div>
            </div>
            <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
              <div className="flex items-center space-x-2 mb-2">
                <Clock className="w-4 h-4 text-green-400" />
                <div className="text-sm text-gray-400">Sector 3</div>
              </div>
              <div className="text-lg font-bold text-white">
                {telemetryData.driver.sector_3 ? formatTime(telemetryData.driver.sector_3) : 'N/A'}
              </div>
            </div>
          </div>

          {/* Telemetry Chart */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-lg font-bold text-white mb-4">Telemetry Data</h3>
            <div className="h-96">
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
                  {selectedMetrics.map((metric) => {
                    const config = metricOptions.find(m => m.id === metric);
                    return (
                      <Line
                        key={metric}
                        type="monotone"
                        dataKey={metric}
                        stroke={config?.color}
                        strokeWidth={2}
                        dot={false}
                        name={config?.label}
                      />
                    );
                  })}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Speed vs Throttle/Brake */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-lg font-bold text-white mb-4">Speed vs Driver Inputs</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={formatTelemetryForChart(telemetryData.telemetry)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151"  />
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
                  <Line type="monotone" dataKey="throttle" stroke="#10B981" strokeWidth={2} dot={false} name="Throttle %" />
                  <Line type="monotone" dataKey="brake" stroke="#EF4444" strokeWidth={2} dot={false} name="Brake %" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Gear and RPM */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-lg font-bold text-white mb-4">Gear Changes & Engine RPM</h3>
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

      {/* Empty State */}
      {!loading && !telemetryData && selectedDriver && (
        <div className="text-center py-12">
          <Target className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-400 mb-2">No Telemetry Data</h3>
          <p className="text-gray-500">No telemetry data found for the selected driver and session.</p>
        </div>
      )}
    </div>
  );
};

export default DriverTelemetry;