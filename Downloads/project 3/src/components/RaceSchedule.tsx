import React, { useState, useEffect } from 'react';
import { Calendar, MapPin, Clock, Flag, AlertCircle, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';

interface ScheduleEvent {
  round_number: number;
  event_name: string;
  location: string;
  country: string;
  event_date: string;
  event_format: string;
  session_1_date: string;
  session_2_date: string;
  session_3_date: string;
  session_4_date: string;
  session_5_date: string;
}

const RaceSchedule: React.FC = () => {
  const [seasons, setSeasons] = useState<number[]>([]);
  const [selectedSeason, setSelectedSeason] = useState<number>(2024);
  const [schedule, setSchedule] = useState<ScheduleEvent[]>([]);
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
      loadSchedule(data.current_season);
    } catch (error) {
      setError('Failed to load seasons');
    }
  };

  const loadSchedule = async (year: number) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/seasons/${year}/schedule`);
      const data = await response.json();
      setSchedule(data.events);
    } catch (error) {
      setError('Failed to load race schedule');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string | null): string => {
    if (!dateString) return 'TBD';
    try {
      return format(new Date(dateString), 'MMM dd, yyyy');
    } catch {
      return 'TBD';
    }
  };

  const formatDateTime = (dateString: string | null): string => {
    if (!dateString) return 'TBD';
    try {
      return format(new Date(dateString), 'MMM dd, HH:mm');
    } catch {
      return 'TBD';
    }
  };

  const getEventStatus = (eventDate: string | null): 'upcoming' | 'current' | 'completed' => {
    if (!eventDate) return 'upcoming';
    const now = new Date();
    const event = new Date(eventDate);
    const daysDiff = Math.ceil((event.getTime() - now.getTime()) / (1000 * 3600 * 24));
    
    if (daysDiff < -3) return 'completed';
    if (daysDiff <= 3 && daysDiff >= -3) return 'current';
    return 'upcoming';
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
              The FastF1 backend API is not running. Please start the backend to view race schedules.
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
          <span className="text-green-200">FastF1 API Connected - Real F1 Schedule Data</span>
        </div>
      </div>

      {/* Season Selection */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">F1 Race Schedule</h2>
          <div className="flex items-center space-x-4">
            <label className="text-sm font-medium text-gray-300">Season:</label>
            <select
              value={selectedSeason}
              onChange={(e) => {
                const year = Number(e.target.value);
                setSelectedSeason(year);
                loadSchedule(year);
              }}
              className="bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-500"
            >
              {seasons.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="mb-4 bg-red-900/20 border border-red-600/30 rounded-lg p-3">
            <p className="text-red-200">{error}</p>
          </div>
        )}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center h-32">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mx-auto mb-2"></div>
            <p className="text-gray-300">Loading race schedule...</p>
          </div>
        </div>
      )}

      {/* Schedule Grid */}
      {!loading && schedule.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {schedule.map((event) => {
            const status = getEventStatus(event.event_date);
            return (
              <div
                key={event.round_number}
                className={`bg-gray-800 rounded-xl p-6 border transition-all hover:scale-105 ${
                  status === 'current' 
                    ? 'border-red-500 bg-red-900/20' 
                    : status === 'completed'
                    ? 'border-gray-600 opacity-75'
                    : 'border-gray-700 hover:border-gray-600'
                }`}
              >
                {/* Event Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                      status === 'current' ? 'bg-red-600 text-white' :
                      status === 'completed' ? 'bg-gray-600 text-gray-300' :
                      'bg-blue-600 text-white'
                    }`}>
                      {event.round_number}
                    </div>
                    <div className={`px-2 py-1 rounded text-xs font-medium ${
                      status === 'current' ? 'bg-red-600/20 text-red-300' :
                      status === 'completed' ? 'bg-gray-600/20 text-gray-400' :
                      'bg-blue-600/20 text-blue-300'
                    }`}>
                      {status === 'current' ? 'This Weekend' :
                       status === 'completed' ? 'Completed' : 'Upcoming'}
                    </div>
                  </div>
                  {event.event_format !== 'conventional' && (
                    <div className="bg-purple-600/20 text-purple-300 px-2 py-1 rounded text-xs font-medium">
                      Sprint
                    </div>
                  )}
                </div>

                {/* Event Details */}
                <div className="space-y-3">
                  <div>
                    <h3 className="text-lg font-bold text-white mb-1">
                      {event.event_name}
                    </h3>
                    <div className="flex items-center space-x-2 text-gray-400">
                      <MapPin className="w-4 h-4" />
                      <span className="text-sm">{event.location}, {event.country}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 text-gray-300">
                    <Calendar className="w-4 h-4" />
                    <span className="text-sm font-medium">
                      {formatDate(event.event_date)}
                    </span>
                  </div>

                  {/* Session Schedule */}
                  <div className="space-y-2 pt-2 border-t border-gray-700">
                    <h4 className="text-sm font-medium text-gray-300">Sessions:</h4>
                    <div className="space-y-1 text-xs">
                      {event.session_1_date && (
                        <div className="flex items-center justify-between">
                          <span className="text-gray-400">Practice 1</span>
                          <span className="text-gray-300">{formatDateTime(event.session_1_date)}</span>
                        </div>
                      )}
                      {event.session_2_date && (
                        <div className="flex items-center justify-between">
                          <span className="text-gray-400">Practice 2</span>
                          <span className="text-gray-300">{formatDateTime(event.session_2_date)}</span>
                        </div>
                      )}
                      {event.session_3_date && (
                        <div className="flex items-center justify-between">
                          <span className="text-gray-400">Practice 3</span>
                          <span className="text-gray-300">{formatDateTime(event.session_3_date)}</span>
                        </div>
                      )}
                      {event.session_4_date && (
                        <div className="flex items-center justify-between">
                          <span className="text-gray-400">Qualifying</span>
                          <span className="text-gray-300">{formatDateTime(event.session_4_date)}</span>
                        </div>
                      )}
                      {event.session_5_date && (
                        <div className="flex items-center justify-between">
                          <span className="text-gray-400 flex items-center space-x-1">
                            <Flag className="w-3 h-3" />
                            <span>Race</span>
                          </span>
                          <span className="text-white font-medium">{formatDateTime(event.session_5_date)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {!loading && schedule.length === 0 && !error && (
        <div className="text-center py-12">
          <Calendar className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-400 mb-2">No Schedule Data</h3>
          <p className="text-gray-500">No race schedule found for the selected season.</p>
        </div>
      )}
    </div>
  );
};

export default RaceSchedule;