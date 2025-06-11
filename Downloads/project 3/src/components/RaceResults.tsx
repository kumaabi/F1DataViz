import React, { useState, useEffect } from 'react';
import { Trophy, Award, Clock, Users, AlertCircle, CheckCircle, Flag, Zap } from 'lucide-react';

interface RaceResult {
  position: number;
  driver_number: string;
  abbreviation: string;
  full_name: string;
  team: string;
  grid_position: number;
  time: string;
  status: string;
  points: number;
}

interface RaceResultsData {
  year: number;
  event_name: string;
  race_results: RaceResult[];
  sprint_results: RaceResult[];
  has_sprint: boolean;
}

const RaceResults: React.FC = () => {
  const [seasons, setSeasons] = useState<number[]>([]);
  const [selectedSeason, setSelectedSeason] = useState<number>(2024);
  const [events, setEvents] = useState<any[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<string>('');
  const [results, setResults] = useState<RaceResultsData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [apiStatus, setApiStatus] = useState<'checking' | 'available' | 'unavailable'>('checking');
  const [activeTab, setActiveTab] = useState<'race' | 'sprint'>('race');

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
      setResults(null);
    } catch (error) {
      setError('Failed to load events');
    }
  };

  const loadResults = async (year: number, eventName: string) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/race-results/${year}/${encodeURIComponent(eventName)}`);
      const data = await response.json();
      setResults(data);
      setActiveTab(data.has_sprint ? 'race' : 'race');
    } catch (error) {
      setError('Failed to load race results');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (timeString: string | null): string => {
    if (!timeString || timeString === 'NaT') return 'DNF';
    return timeString;
  };

  const getPositionColor = (position: number): string => {
    if (position === 1) return 'text-yellow-400';
    if (position === 2) return 'text-gray-300';
    if (position === 3) return 'text-yellow-600';
    return 'text-white';
  };

  const getPositionIcon = (position: number) => {
    if (position === 1) return <Trophy className="w-5 h-5 text-yellow-400" />;
    if (position === 2) return <Award className="w-5 h-5 text-gray-300" />;
    if (position === 3) return <Award className="w-5 h-5 text-yellow-600" />;
    return null;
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
              The FastF1 backend API is not running. Please start the backend to view race results.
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
          <span className="text-green-200">FastF1 API Connected - Real F1 Results Data</span>
        </div>
      </div>

      {/* Selection Controls */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-xl font-bold text-white mb-4">Race Results</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  loadResults(selectedSeason, e.target.value);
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
            <p className="text-gray-300">Loading race results...</p>
          </div>
        </div>
      )}

      {/* Results Display */}
      {results && !loading && (
        <div className="space-y-6">
          {/* Race/Sprint Tabs */}
          {results.has_sprint && (
            <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
              <div className="flex space-x-1">
                <button
                  onClick={() => setActiveTab('race')}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-all ${
                    activeTab === 'race'
                      ? 'bg-red-600 text-white'
                      : 'text-gray-300 hover:text-white hover:bg-gray-700'
                  }`}
                >
                  <Flag className="w-4 h-4" />
                  <span>Race Results</span>
                </button>
                <button
                  onClick={() => setActiveTab('sprint')}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-all ${
                    activeTab === 'sprint'
                      ? 'bg-red-600 text-white'
                      : 'text-gray-300 hover:text-white hover:bg-gray-700'
                  }`}
                >
                  <Zap className="w-4 h-4" />
                  <span>Sprint Results</span>
                </button>
              </div>
            </div>
          )}

          {/* Results Table */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
            <div className="px-6 py-4 bg-gray-900 border-b border-gray-700">
              <h3 className="text-xl font-bold text-white flex items-center space-x-2">
                {activeTab === 'sprint' ? <Zap className="w-5 h-5" /> : <Flag className="w-5 h-5" />}
                <span>
                  {results.event_name} {selectedSeason} - {activeTab === 'sprint' ? 'Sprint' : 'Race'} Results
                </span>
              </h3>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-900">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Position
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Driver
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Team
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Grid
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Time
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Points
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-gray-800 divide-y divide-gray-700">
                  {(activeTab === 'sprint' ? results.sprint_results : results.race_results).map((result, index) => (
                    <tr
                      key={result.driver_number}
                      className={`hover:bg-gray-700 transition-colors ${
                        result.position <= 3 ? 'bg-gray-750' : ''
                      }`}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-3">
                          <div className={`flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm ${
                            result.position === 1 ? 'bg-yellow-600 text-white' :
                            result.position === 2 ? 'bg-gray-400 text-white' :
                            result.position === 3 ? 'bg-yellow-700 text-white' :
                            'bg-gray-600 text-gray-300'
                          }`}>
                            {result.position || 'DNF'}
                          </div>
                          {getPositionIcon(result.position)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-white">
                            {result.full_name}
                          </div>
                          <div className="text-xs text-gray-400">
                            #{result.driver_number} • {result.abbreviation}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        {result.team}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-300">
                        {result.grid_position || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="text-sm font-mono text-white">
                          {formatTime(result.time)}
                        </div>
                        <div className="text-xs text-gray-400">
                          {result.status}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="text-lg font-bold text-white">
                          {result.points}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center space-x-3 mb-4">
                <Trophy className="w-6 h-6 text-yellow-400" />
                <h4 className="text-lg font-bold text-white">Winner</h4>
              </div>
              {(activeTab === 'sprint' ? results.sprint_results : results.race_results)[0] && (
                <div>
                  <div className="text-xl font-bold text-white">
                    {(activeTab === 'sprint' ? results.sprint_results : results.race_results)[0].full_name}
                  </div>
                  <div className="text-gray-400">
                    {(activeTab === 'sprint' ? results.sprint_results : results.race_results)[0].team}
                  </div>
                  <div className="text-sm text-gray-500 mt-2">
                    Time: {formatTime((activeTab === 'sprint' ? results.sprint_results : results.race_results)[0].time)}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center space-x-3 mb-4">
                <Users className="w-6 h-6 text-blue-400" />
                <h4 className="text-lg font-bold text-white">Finishers</h4>
              </div>
              <div className="text-2xl font-bold text-white">
                {(activeTab === 'sprint' ? results.sprint_results : results.race_results).filter(r => r.position).length}
              </div>
              <div className="text-gray-400">
                out of {(activeTab === 'sprint' ? results.sprint_results : results.race_results).length} drivers
              </div>
            </div>

            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center space-x-3 mb-4">
                <Clock className="w-6 h-6 text-green-400" />
                <h4 className="text-lg font-bold text-white">Points Awarded</h4>
              </div>
              <div className="text-2xl font-bold text-white">
                {(activeTab === 'sprint' ? results.sprint_results : results.race_results)
                  .reduce((sum, result) => sum + result.points, 0)}
              </div>
              <div className="text-gray-400">total points</div>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !results && selectedEvent && (
        <div className="text-center py-12">
          <Trophy className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-400 mb-2">No Results Data</h3>
          <p className="text-gray-500">No race results found for the selected event.</p>
        </div>
      )}
    </div>
  );
};

export default RaceResults;