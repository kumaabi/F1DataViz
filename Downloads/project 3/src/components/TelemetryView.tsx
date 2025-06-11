import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { generateMockTelemetry, mockDrivers } from '../data/mockData';
import { TelemetryData } from '../types/f1';
import { Activity, Gauge, Zap, Settings } from 'lucide-react';

const TelemetryView: React.FC = () => {
  const [telemetryData, setTelemetryData] = useState<TelemetryData[]>([]);
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>(['speed', 'throttle', 'brake']);
  const [selectedDriver, setSelectedDriver] = useState('VER');

  useEffect(() => {
    const mockData = generateMockTelemetry(60000); // 1 minute of data
    setTelemetryData(mockData);
  }, [selectedDriver]);

  const formatTelemetryData = (data: TelemetryData[]) => {
    return data.map((point, index) => ({
      time: (point.timestamp / 1000).toFixed(1),
      speed: Math.round(point.speed),
      throttle: Math.round(point.throttle),
      brake: Math.round(point.brake),
      gear: point.gear,
      rpm: Math.round(point.rpm),
      drs: point.drs ? 1 : 0,
    }));
  };

  const chartData = formatTelemetryData(telemetryData);
  const currentData = chartData[chartData.length - 1] || {};

  const metricOptions = [
    { id: 'speed', label: 'Speed (km/h)', color: '#3B82F6', icon: Activity },
    { id: 'throttle', label: 'Throttle (%)', color: '#10B981', icon: Zap },
    { id: 'brake', label: 'Brake (%)', color: '#EF4444', icon: Settings },
    { id: 'rpm', label: 'RPM', color: '#F59E0B', icon: Gauge },
  ];

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
          <div>
            <h2 className="text-xl font-bold text-white mb-2">Live Telemetry</h2>
            <select
              value={selectedDriver}
              onChange={(e) => setSelectedDriver(e.target.value)}
              className="bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-500 focus:border-transparent"
            >
              {mockDrivers.map((driver) => (
                <option key={driver.id} value={driver.abbreviation}>
                  {driver.name} ({driver.abbreviation})
                </option>
              ))}
            </select>
          </div>
          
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
      </div>

      {/* Current Values */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {metricOptions.map((metric) => {
          const Icon = metric.icon;
          const value = currentData[metric.id as keyof typeof currentData] || 0;
          return (
            <div key={metric.id} className="bg-gray-800 rounded-xl p-4 border border-gray-700">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-lg" style={{ backgroundColor: `${metric.color}20` }}>
                  <Icon className="w-5 h-5" style={{ color: metric.color }} />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">{value}</div>
                  <div className="text-xs text-gray-400">{metric.label}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Speed and Inputs Chart */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h3 className="text-lg font-bold text-white mb-4">Speed vs Inputs</h3>
        <div className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                dataKey="time" 
                stroke="#9CA3AF"
                tick={{ fontSize: 12 }}
              />
              <YAxis 
                stroke="#9CA3AF"
                tick={{ fontSize: 12 }}
              />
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

      {/* Throttle vs Brake */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h3 className="text-lg font-bold text-white mb-4">Throttle vs Brake Application</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                dataKey="time" 
                stroke="#9CA3AF"
                tick={{ fontSize: 12 }}
              />
              <YAxis 
                stroke="#9CA3AF"
                tick={{ fontSize: 12 }}
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: '#1F2937',
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#FFFFFF'
                }}
              />
              <Area
                type="monotone"
                dataKey="throttle"
                stackId="1"
                stroke="#10B981"
                fill="#10B981"
                fillOpacity={0.6}
                name="Throttle %"
              />
              <Area
                type="monotone"
                dataKey="brake"
                stackId="2"
                stroke="#EF4444"
                fill="#EF4444"
                fillOpacity={0.6}
                name="Brake %"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default TelemetryView;