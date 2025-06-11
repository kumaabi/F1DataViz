import { Driver, LapTime, TelemetryData, SessionData, StandingsData } from '../types/f1';

export const mockDrivers: Driver[] = [
  { id: 'VER', name: 'Max Verstappen', team: 'Red Bull Racing', number: 1, color: '#0600EF', abbreviation: 'VER' },
  { id: 'PER', name: 'Sergio Pérez', team: 'Red Bull Racing', number: 11, color: '#0600EF', abbreviation: 'PER' },
  { id: 'HAM', name: 'Lewis Hamilton', team: 'Mercedes', number: 44, color: '#00D2BE', abbreviation: 'HAM' },
  { id: 'RUS', name: 'George Russell', team: 'Mercedes', number: 63, color: '#00D2BE', abbreviation: 'RUS' },
  { id: 'LEC', name: 'Charles Leclerc', team: 'Ferrari', number: 16, color: '#DC0000', abbreviation: 'LEC' },
  { id: 'SAI', name: 'Carlos Sainz', team: 'Ferrari', number: 55, color: '#DC0000', abbreviation: 'SAI' },
  { id: 'NOR', name: 'Lando Norris', team: 'McLaren', number: 4, color: '#FF8700', abbreviation: 'NOR' },
  { id: 'PIA', name: 'Oscar Piastri', team: 'McLaren', number: 81, color: '#FF8700', abbreviation: 'PIA' },
];

export const generateMockLapTimes = (laps: number): LapTime[] => {
  const lapTimes: LapTime[] = [];
  
  mockDrivers.forEach((driver, driverIndex) => {
    const baseLapTime = 75000 + (driverIndex * 200); // Base time in milliseconds
    
    for (let lap = 1; lap <= laps; lap++) {
      const variation = (Math.random() - 0.5) * 2000; // Random variation ±1 second
      const tireWear = lap * 50; // Tire degradation
      const lapTime = baseLapTime + variation + tireWear;
      
      lapTimes.push({
        driver: driver.abbreviation,
        lap,
        sector1: lapTime * 0.3 + (Math.random() - 0.5) * 500,
        sector2: lapTime * 0.4 + (Math.random() - 0.5) * 500,
        sector3: lapTime * 0.3 + (Math.random() - 0.5) * 500,
        lapTime,
        position: Math.floor(Math.random() * 20) + 1,
      });
    }
  });
  
  return lapTimes.sort((a, b) => a.lap - b.lap);
};

export const generateMockTelemetry = (duration: number): TelemetryData[] => {
  const telemetry: TelemetryData[] = [];
  const sampleRate = 100; // 100ms intervals
  
  for (let t = 0; t < duration; t += sampleRate) {
    const speed = Math.max(0, 200 + Math.sin(t / 5000) * 100 + (Math.random() - 0.5) * 20);
    const throttle = Math.max(0, Math.min(100, speed / 3 + (Math.random() - 0.5) * 20));
    const brake = speed < 100 ? Math.random() * 80 : 0;
    
    telemetry.push({
      timestamp: t,
      speed,
      throttle,
      brake,
      gear: Math.min(8, Math.max(1, Math.floor(speed / 30))),
      rpm: 8000 + (throttle / 100) * 7000 + (Math.random() - 0.5) * 1000,
      drs: speed > 200 && Math.random() > 0.7,
    });
  }
  
  return telemetry;
};

export const mockSessionData: SessionData = {
  sessionType: 'race',
  circuit: 'Monaco Grand Prix',
  date: '2024-05-26',
  weather: {
    temperature: 24,
    humidity: 68,
    windSpeed: 12,
    condition: 'Partly Cloudy',
  },
};

export const mockStandings: StandingsData[] = mockDrivers.map((driver, index) => ({
  position: index + 1,
  driver,
  points: Math.max(0, 400 - (index * 45) + Math.floor(Math.random() * 20)),
  wins: Math.max(0, 8 - index + Math.floor(Math.random() * 3)),
  podiums: Math.max(0, 12 - index + Math.floor(Math.random() * 5)),
}));