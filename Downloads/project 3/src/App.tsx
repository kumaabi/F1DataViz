import React, { useState } from 'react';
import Header from './components/Header';
import LiveTiming from './components/LiveTiming';
import TelemetryView from './components/TelemetryView';
import RealDataView from './components/RealDataView';
import RaceSchedule from './components/RaceSchedule';
import RaceResults from './components/RaceResults';
import FastestLap from './components/FastestLap';
import LapComparison from './components/LapComparison';
import DriverTelemetry from './components/DriverTelemetry';
import Standings from './components/Standings';
import Settings from './components/Settings';

function App() {
  const [activeTab, setActiveTab] = useState('live');

  const renderContent = () => {
    switch (activeTab) {
      case 'live':
        return <LiveTiming />;
      case 'telemetry':
        return <TelemetryView />;
      case 'real-data':
        return <RealDataView />;
      case 'schedule':
        return <RaceSchedule />;
      case 'results':
        return <RaceResults />;
      case 'fastest-lap':
        return <FastestLap />;
      case 'lap-comparison':
        return <LapComparison />;
      case 'driver-telemetry':
        return <DriverTelemetry />;
      case 'standings':
        return <Standings />;
      case 'settings':
        return <Settings />;
      default:
        return <LiveTiming />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-900">
      <Header activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {renderContent()}
      </main>
    </div>
  );
}

export default App;