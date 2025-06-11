import React, { useState, useEffect } from 'react';
import { Clock, Zap, TrendingUp } from 'lucide-react';
import { generateMockLapTimes, mockDrivers, mockSessionData } from '../data/mockData';
import { LapTime } from '../types/f1';

const LiveTiming: React.FC = () => {
  const [lapTimes, setLapTimes] = useState<LapTime[]>([]);
  const [currentLap, setCurrentLap] = useState(1);
  const [selectedDriver, setSelectedDriver] = useState<string>('VER');

  useEffect(() => {
    const mockData = generateMockLapTimes(50);
    setLapTimes(mockData);
    
    // Simulate live updates
    const interval = setInterval(() => {
      setCurrentLap(prev => (prev % 50) + 1);
    }, 3000);
    
    return () => clearInterval(interval);
  }, []);

  const currentLapData = lapTimes.filter(lt => lt.lap === currentLap);
  const selectedDriverData = lapTimes.filter(lt => lt.driver === selectedDriver);

  const formatTime = (ms: number): string => {
    const minutes = Math.floor(ms / 60000);
    const seconds = ((ms % 60000) / 1000).toFixed(3);
    return `${minutes}:${seconds.padStart(6, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* Session Info */}
      <div className="bg-gradient-to-r from-gray-800 to-gray-900 rounded-xl p-6 border border-gray-700">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white mb-2">{mockSessionData.circuit}</h2>
            <div className="flex items-center space-x-6 text-gray-300">
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4" />
                <span>Lap {currentLap}/50</span>
              </div>
              <div className="flex items-center space-x-2">
                <Zap className="w-4 h-4" />
                <span>{mockSessionData.weather.temperature}°C</span>
              </div>
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-4 h-4" />
                <span>{mockSessionData.weather.condition}</span>
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-3xl font-mono text-red-400">
              {new Date().toLocaleTimeString()}
            </div>
            <div className="text-gray-400">Live Timing</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Current Lap Standings */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-xl font-bold text-white mb-4">Current Lap Times</h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {currentLapData
              .sort((a, b) => a.lapTime - b.lapTime)
              .map((lapTime, index) => {
                const driver = mockDrivers.find(d => d.abbreviation === lapTime.driver);
                return (
                  <div
                    key={lapTime.driver}
                    className={`flex items-center justify-between p-3 rounded-lg transition-all cursor-pointer ${
                      selectedDriver === lapTime.driver
                        ? 'bg-red-600/20 border border-red-600/50'
                        : 'bg-gray-700/50 hover:bg-gray-700'
                    }`}
                    onClick={() => setSelectedDriver(lapTime.driver)}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="text-sm font-bold text-gray-400 w-6">
                        {index + 1}
                      </div>
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: driver?.color }}
                      />
                      <div>
                        <div className="text-white font-medium">
                          {driver?.abbreviation}
                        </div>
                        <div className="text-xs text-gray-400">
                          {driver?.team}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-white font-mono">
                        {formatTime(lapTime.lapTime)}
                      </div>
                      <div className="text-xs text-gray-400">
                        Gap: +{((lapTime.lapTime - currentLapData[0]?.lapTime) / 1000).toFixed(3)}s
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Driver Lap History */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-xl font-bold text-white mb-4">
            {mockDrivers.find(d => d.abbreviation === selectedDriver)?.name} - Lap History
          </h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {selectedDriverData
              .slice(-10)
              .reverse()
              .map((lapTime) => (
                <div
                  key={`${lapTime.driver}-${lapTime.lap}`}
                  className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <div className="text-sm font-bold text-gray-400 w-8">
                      L{lapTime.lap}
                    </div>
                    <div className="text-white font-mono">
                      {formatTime(lapTime.lapTime)}
                    </div>
                  </div>
                  <div className="flex space-x-4 text-xs">
                    <div className="text-purple-400">
                      S1: {formatTime(lapTime.sector1)}
                    </div>
                    <div className="text-yellow-400">
                      S2: {formatTime(lapTime.sector2)}
                    </div>
                    <div className="text-green-400">
                      S3: {formatTime(lapTime.sector3)}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveTiming;