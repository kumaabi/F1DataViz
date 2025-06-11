export interface Driver {
  id: string;
  name: string;
  team: string;
  number: number;
  color: string;
  abbreviation: string;
}

export interface LapTime {
  driver: string;
  lap: number;
  sector1: number;
  sector2: number;
  sector3: number;
  lapTime: number;
  position: number;
}

export interface TelemetryData {
  timestamp: number;
  speed: number;
  throttle: number;
  brake: number;
  gear: number;
  rpm: number;
  drs: boolean;
}

export interface SessionData {
  sessionType: 'practice' | 'qualifying' | 'race';
  circuit: string;
  date: string;
  weather: {
    temperature: number;
    humidity: number;
    windSpeed: number;
    condition: string;
  };
}

export interface StandingsData {
  position: number;
  driver: Driver;
  points: number;
  wins: number;
  podiums: number;
}