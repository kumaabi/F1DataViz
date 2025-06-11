# FastF1 Real Data Setup Guide

## 🏎️ Connect to Real Formula 1 Data

Your dashboard now supports real F1 telemetry data through the FastF1 library! Follow these steps to get started.

## 📋 Prerequisites

1. **Python 3.8+** installed on your system
2. **Backend dependencies** installed
3. **Internet connection** for downloading F1 data

## 🚀 Quick Setup

### Step 1: Install FastF1
```bash
cd backend
pip install -r requirements.txt
```

### Step 2: Start the Backend
```bash
python main.py
```

### Step 3: Access Real Data
1. Click the **"Real F1 Data"** tab in your dashboard
2. Select a season (2018-2024)
3. Choose a Grand Prix event
4. Pick a session (Practice, Qualifying, Race)
5. Select a driver
6. View real telemetry data!

## 🔧 What You Can Analyze

### Available Data
- **Speed traces** - Exact speed at every point on track
- **Throttle application** - When and how much throttle drivers use
- **Brake pressure** - Braking points and intensity
- **Gear changes** - Transmission data throughout the lap
- **RPM data** - Engine revolutions per minute
- **DRS usage** - Drag Reduction System activation
- **Lap times** - Sector splits and full lap times
- **Tire data** - Compound and tire age information

### Analysis Features
- **Fastest lap analysis** - Compare all drivers' best times
- **Speed comparisons** - Overlay multiple drivers' speed traces
- **Sector analysis** - Break down performance by track sections
- **Telemetry visualization** - Interactive charts of all car data

## 📊 API Endpoints

Your backend now provides these real data endpoints:

```
GET /api/seasons                           # Available F1 seasons
GET /api/seasons/{year}/events             # Events for a season
GET /api/sessions/{year}/{event}           # Sessions for an event
GET /api/session/{year}/{event}/{session}/drivers     # Drivers in session
GET /api/session/{year}/{event}/{session}/timing      # Lap timing data
GET /api/session/{year}/{event}/{session}/telemetry   # Telemetry data
GET /api/session/{year}/{event}/{session}/analysis/fastest-laps  # Fastest lap analysis
GET /api/session/{year}/{event}/{session}/analysis/speed-comparison  # Speed comparison
```

## 🎯 Example Analysis Workflows

### 1. Compare Driver Performance
1. Select 2024 season
2. Choose "Monaco Grand Prix"
3. Pick "Race" session
4. Compare telemetry between different drivers
5. Analyze where time is gained/lost

### 2. Qualifying Analysis
1. Select any recent qualifying session
2. View fastest lap telemetry for each driver
3. Compare speed traces through corners
4. Identify optimal racing lines

### 3. Tire Strategy Analysis
1. Load race session data
2. Analyze lap time degradation
3. Compare different tire compounds
4. Study pit stop timing effects

## 🔍 Data Sources

- **FastF1 Library**: Official F1 timing and telemetry data
- **FIA Timing Data**: Real-time race information
- **Historical Data**: Complete archives from 2018 onwards
- **Live Sessions**: Current season data (when available)

## 🛠️ Troubleshooting

### Backend Not Starting?
```bash
# Check if FastF1 is installed
python -c "import fastf1; print('FastF1 available')"

# Install missing dependencies
pip install fastf1 pandas numpy matplotlib
```

### Data Loading Slowly?
- FastF1 downloads data on first access
- Subsequent loads use cached data
- Large sessions (races) take longer initially
- Cache is stored in `./cache` directory

### API Connection Issues?
- Ensure backend is running on port 8000
- Check CORS settings in main.py
- Verify frontend API_BASE URL

## 🎉 You're Ready!

Your F1 dashboard now has access to the same telemetry data that teams use for analysis. Explore different sessions, compare drivers, and discover insights from real Formula 1 data!

**Pro Tip**: Start with recent qualifying sessions - they have clean, fast laps perfect for analysis.