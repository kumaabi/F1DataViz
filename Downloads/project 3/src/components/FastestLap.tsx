import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Zap, Clock, Trophy, AlertCircle, CheckCircle, Timer, Target } from 'lucide-react';

interface FastestLapData {
  year: number;
  event_name: string;
  session_type: string;
  fastest_lap: {
    driver: string;
    driver_name: string;
    team: string;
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
  }>;
}

const FastestLap: React.FC = () => {
  const [seasons, setSeasons] = useState<number[]>([]);
  const [selectedSeason, setSelectedSeason] = useState<number>(2024);
  const [events, setEvents] = useState<any[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<string>('');
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedSession, setSelectedSession] = useState<string>('');
  const [fastestLapData, setFastestLapData] = useState<FastestLapData | null>(null);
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
      setFastestLapData(null);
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
      setFastestLapData(null);
    } catch (error) {
      setError('Failed to load sessions');
    }
  };

  const loadFastestLap = async (year: number, eventName: string, sessionType: string) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/fastest-lap/${year}/${encodeURIComponent(eventName)}/${sessionType}`);
      const data = await response.json();
      setFastestLapData(data);
    } catch (error) {
      setError('Failed to load fastest lap data');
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
    }));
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
              The FastF1 backend API is not running. Please start the backend to view fastest lap data.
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
          <span className="text-green-200">FastF1 API Connected - Real F1 Fastest Lap Data</span>
        </div>
      </div>

      {/* Selection Controls */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center space-x-2">
          <Zap className="w-6 h-6 text-yellow-400" />
          <span>Fastest Lap Analysis</span>
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                  loadFastestLap(selectedSeason, selectedEvent, e.target.value);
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
            <p className="text-gray-300">Loading fastest lap data...</p>
          </div>
        </div>
      )}

      {/* Fastest Lap Data */}
      {fastestLapData && !loading && (
        <div className="space-y-6">
          {/* Fastest Lap Info */}
          <div className="bg-gradient-to-r from-yellow-600 to-yellow-700 rounded-xl p-6 border border-yellow-500/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="bg-yellow-500 p-3 rounded-full">
                  <Trophy className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-white">Fastest Lap</h3>
                  <div className="text-yellow-200">
                    {fastestLapData.event_name} {fastestLapData.year} - {sessions.find(s => s.session_type === fastestLapData.session_type)?.session_name}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-3xl font-mono text-white font-bold">
                  {formatTime(fastestLapData.fastest_lap.lap_time)}
                </div>
                <div className="text-yellow-200">Lap {fastestLapData.fastest_lap.lap_number}</div>
              </div>
            </div>
          </div>

          {/* Driver Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center space-x-3 mb-4">
                <Target className="w-6 h-6 text-blue-400" />
                <h4 className="text-lg font-bold text-white">Driver</h4>
              </div>
              <div className="text-xl font-bold text-white">{fastestLapData.fastest_lap.driver_name}</div>
              <div className="text-gray-400">{fastestLapData.fastest_lap.team}</div>
              <div className="text-sm text-gray-500 mt-2">#{fastestLapData.fastest_lap.driver}</div>
            </div>

            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center space-x-3 mb-4">
                <Timer className="w-6 h-6 text-purple-400" />
                <h4 className="text-lg font-bold text-white">Sector 1</h4>
              </div>
              <div className="text-xl font-bold text-white">
                {fastestLapData.fastest_lap.sector_1 ? formatTime(fastestLapData.fastest_lap.sector_1) : 'N/A'}
              </div>
              <div className="text-gray-400">First sector</div>
            </div>

            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center space-x-3 mb-4">
                <Timer className="w-6 h-6 text-yellow-400" />
                <h4 className="text-lg font-bold text-white">Sector 2</h4>
              </div>
              <div className="text-xl font-bold text-white">
                {fastestLapData.fastest_lap.sector_2 ? formatTime(fastestLapData.fastest_lap.sector_2) : 'N/A'}
              </div>
              <div className="text-gray-400">Second sector</div>
            </div>

            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center space-x-3 mb-4">
                <Timer className="w-6 h-6 text-green-400" />
                <h4 className="text-lg font-bold text-white">Sector 3</h4>
              </div>
              <div className="text-xl font-bold text-white">
                {fastestLapData.fastest_lap.sector_3 ? formatTime(fastestLapData.fastest_lap.sector_3) : 'N/A'}
              </div>
              <div className="text-gray-400">Third sector</div>
            </div>
          </div>

          {/* Tire Info */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h4 className="text-lg font-bold text-white mb-4">Tire Information</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-sm text-gray-400">Compound</div>
                <div className="text-lg font-bold text-white">
                  {fastestLapData.fastest_lap.compound || 'Unknown'}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-400">Tire Age</div>
                <div className="text-lg font-bold text-white">
                  {fastestLapData.fastest_lap.tyre_life ? `${fastestLapData.fastest_lap.tyre_life} laps` : 'Unknown'}
                </div>
              </div>
            </div>
          </div>

          {/* Speed Trace */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-lg font-bold text-white mb-4">Speed Trace</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={formatTelemetryForChart(fastestLapData.telemetry)}>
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

          {/* Throttle and Brake */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-lg font-bold text-white mb-4">Throttle & Brake Application</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={formatTelemetryForChart(fastestLapData.telemetry)}>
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

          {/* Gear and RPM */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-lg font-bold text-white mb-4">Gear & RPM</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={formatTelemetryForChart(fastestLapData.telemetry)}>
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
      {!loading && !fastestLapData && selectedSession && (
        <div className="text-center py-12">
          <Zap className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-400 mb-2">No Fastest Lap Data</h3>
          <p className="text-gray-500">No fastest lap data found for the selected session.</p>
        </div>
      )}
    </div>
  );
};

export default FastestLap;