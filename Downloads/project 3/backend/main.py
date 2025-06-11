"""
FastAPI backend for F1 Telemetry Dashboard
Integrates with FastF1 for real Formula 1 data
"""

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import asyncio
import json
import uvicorn
from datetime import datetime, timedelta
from typing import List, Dict, Optional, Union
import logging
import pandas as pd
import numpy as np
from pathlib import Path
import os

# FastF1 imports
try:
    import fastf1
    from fastf1 import plotting
    FASTF1_AVAILABLE = True
except ImportError:
    FASTF1_AVAILABLE = False
    print("FastF1 not available. Install with: pip install fastf1")

app = FastAPI(
    title="F1 Telemetry API",
    description="Real-time Formula 1 telemetry and race data API using FastF1",
    version="2.0.0"
)

# CORS middleware for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# FastF1 Configuration
if FASTF1_AVAILABLE:
    # Enable cache for faster subsequent loads
    cache_dir = Path("./cache")
    cache_dir.mkdir(exist_ok=True)
    fastf1.Cache.enable_cache(str(cache_dir))
    
    # Enable plotting backend
    plotting.setup_mpl(mpl_timedelta_support=False, misc_mpl_mods=False)

# WebSocket connection manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except:
                pass

manager = ConnectionManager()

# Global session cache
session_cache = {}

@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "message": "F1 Telemetry API with FastF1",
        "status": "running",
        "fastf1_available": FASTF1_AVAILABLE,
        "timestamp": datetime.now().isoformat(),
        "version": "2.0.0"
    }

@app.get("/api/seasons")
async def get_available_seasons():
    """Get available F1 seasons"""
    if not FASTF1_AVAILABLE:
        raise HTTPException(status_code=503, detail="FastF1 library not available")
    
    # FastF1 supports data from 2018 onwards
    current_year = datetime.now().year
    seasons = list(range(2018, current_year + 1))
    
    return {
        "seasons": seasons,
        "current_season": current_year,
        "note": "FastF1 data available from 2018 onwards"
    }

# NEW FEATURE 1: Race Schedule
@app.get("/api/seasons/{year}/schedule")
async def get_race_schedule(year: int):
    """Get complete race schedule for a season"""
    if not FASTF1_AVAILABLE:
        raise HTTPException(status_code=503, detail="FastF1 library not available")
    
    try:
        schedule = fastf1.get_event_schedule(year, include_testing=False)
        
        events = []
        for _, event in schedule.iterrows():
            events.append({
                "round_number": int(event['RoundNumber']),
                "event_name": event['EventName'],
                "location": event['Location'],
                "country": event['Country'],
                "event_date": event['EventDate'].isoformat() if pd.notna(event['EventDate']) else None,
                "event_format": event.get('EventFormat', 'conventional'),
                "session_1_date": event['Session1Date'].isoformat() if pd.notna(event.get('Session1Date')) else None,
                "session_2_date": event['Session2Date'].isoformat() if pd.notna(event.get('Session2Date')) else None,
                "session_3_date": event['Session3Date'].isoformat() if pd.notna(event.get('Session3Date')) else None,
                "session_4_date": event['Session4Date'].isoformat() if pd.notna(event.get('Session4Date')) else None,
                "session_5_date": event['Session5Date'].isoformat() if pd.notna(event.get('Session5Date')) else None,
            })
        
        return {
            "year": year,
            "events": events,
            "total_events": len(events)
        }
        
    except Exception as e:
        logger.error(f"Error fetching schedule for {year}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error fetching schedule: {str(e)}")

# NEW FEATURE 2: Race Results
@app.get("/api/race-results/{year}/{event_name}")
async def get_race_results(year: int, event_name: str):
    """Get race results for a specific event"""
    if not FASTF1_AVAILABLE:
        raise HTTPException(status_code=503, detail="FastF1 library not available")
    
    try:
        session = fastf1.get_session(year, event_name, 'R')
        session.load(laps=False, telemetry=False, weather=False, messages=False)
        
        results = []
        for _, result in session.results.iterrows():
            results.append({
                "position": int(result['Position']) if pd.notna(result['Position']) else None,
                "driver_number": result['DriverNumber'],
                "abbreviation": result['Abbreviation'],
                "full_name": result['FullName'],
                "team": result['TeamName'],
                "grid_position": int(result['GridPosition']) if pd.notna(result['GridPosition']) else None,
                "time": str(result['Time']) if pd.notna(result['Time']) else None,
                "status": result['Status'],
                "points": float(result['Points']) if pd.notna(result['Points']) else 0,
            })
        
        # Get sprint results if available
        sprint_results = []
        try:
            sprint = fastf1.get_session(year, event_name, 'S')
            sprint.load(laps=False, telemetry=False, weather=False, messages=False)
            
            for _, result in sprint.results.iterrows():
                sprint_results.append({
                    "position": int(result['Position']) if pd.notna(result['Position']) else None,
                    "driver_number": result['DriverNumber'],
                    "abbreviation": result['Abbreviation'],
                    "full_name": result['FullName'],
                    "team": result['TeamName'],
                    "time": str(result['Time']) if pd.notna(result['Time']) else None,
                    "points": float(result['Points']) if pd.notna(result['Points']) else 0,
                })
        except:
            pass  # No sprint race
        
        return {
            "year": year,
            "event_name": event_name,
            "race_results": results,
            "sprint_results": sprint_results,
            "has_sprint": len(sprint_results) > 0
        }
        
    except Exception as e:
        logger.error(f"Error fetching race results: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error fetching race results: {str(e)}")

# NEW FEATURE 3: Fastest Lap
@app.get("/api/fastest-lap/{year}/{event_name}/{session_type}")
async def get_fastest_lap(year: int, event_name: str, session_type: str):
    """Get fastest lap information for a session"""
    if not FASTF1_AVAILABLE:
        raise HTTPException(status_code=503, detail="FastF1 library not available")
    
    try:
        session_key = f"{year}_{event_name}_{session_type}"
        
        if session_key not in session_cache:
            session = fastf1.get_session(year, event_name, session_type)
            session.load()
            session_cache[session_key] = session
        else:
            session = session_cache[session_key]
        
        # Get fastest lap overall
        fastest_lap = session.laps.pick_fastest()
        
        if fastest_lap.empty:
            raise HTTPException(status_code=404, detail="No lap data found")
        
        # Get driver info
        driver_info = session.get_driver(fastest_lap['Driver'])
        
        # Get telemetry for fastest lap
        telemetry = fastest_lap.get_telemetry()
        
        telemetry_data = []
        for _, point in telemetry.iterrows():
            telemetry_data.append({
                "time": point['Time'].total_seconds() * 1000,
                "distance": float(point['Distance']) if pd.notna(point['Distance']) else 0,
                "speed": float(point['Speed']) if pd.notna(point['Speed']) else 0,
                "throttle": float(point['Throttle']) if pd.notna(point['Throttle']) else 0,
                "brake": float(point['Brake']) if pd.notna(point['Brake']) else 0,
                "gear": int(point['nGear']) if pd.notna(point['nGear']) else 0,
                "rpm": float(point['RPM']) if pd.notna(point['RPM']) else 0,
            })
        
        return {
            "year": year,
            "event_name": event_name,
            "session_type": session_type,
            "fastest_lap": {
                "driver": fastest_lap['Driver'],
                "driver_name": driver_info.get('FullName', ''),
                "team": driver_info.get('TeamName', ''),
                "lap_number": int(fastest_lap['LapNumber']),
                "lap_time": fastest_lap['LapTime'].total_seconds() * 1000,
                "sector_1": fastest_lap['Sector1Time'].total_seconds() * 1000 if pd.notna(fastest_lap['Sector1Time']) else None,
                "sector_2": fastest_lap['Sector2Time'].total_seconds() * 1000 if pd.notna(fastest_lap['Sector2Time']) else None,
                "sector_3": fastest_lap['Sector3Time'].total_seconds() * 1000 if pd.notna(fastest_lap['Sector3Time']) else None,
                "compound": fastest_lap.get('Compound', ''),
                "tyre_life": int(fastest_lap['TyreLife']) if pd.notna(fastest_lap['TyreLife']) else None,
            },
            "telemetry": telemetry_data
        }
        
    except Exception as e:
        logger.error(f"Error fetching fastest lap: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error fetching fastest lap: {str(e)}")

# NEW FEATURE 4: Lap Time Comparison
@app.get("/api/lap-comparison/{year}/{event_name}/{session_type}")
async def get_lap_comparison(
    year: int, 
    event_name: str, 
    session_type: str,
    driver1: str = Query(..., description="First driver code"),
    driver2: str = Query(..., description="Second driver code")
):
    """Compare lap times between two drivers"""
    if not FASTF1_AVAILABLE:
        raise HTTPException(status_code=503, detail="FastF1 library not available")
    
    try:
        session_key = f"{year}_{event_name}_{session_type}"
        
        if session_key not in session_cache:
            session = fastf1.get_session(year, event_name, session_type)
            session.load()
            session_cache[session_key] = session
        else:
            session = session_cache[session_key]
        
        # Get fastest laps for both drivers
        driver1_lap = session.laps.pick_drivers(driver1).pick_fastest()
        driver2_lap = session.laps.pick_drivers(driver2).pick_fastest()
        
        if driver1_lap.empty or driver2_lap.empty:
            raise HTTPException(status_code=404, detail="Lap data not found for one or both drivers")
        
        # Get telemetry for both laps
        driver1_tel = driver1_lap.get_telemetry().add_distance()
        driver2_tel = driver2_lap.get_telemetry().add_distance()
        
        # Format telemetry data
        driver1_telemetry = []
        for _, point in driver1_tel.iterrows():
            driver1_telemetry.append({
                "distance": float(point['Distance']) if pd.notna(point['Distance']) else 0,
                "speed": float(point['Speed']) if pd.notna(point['Speed']) else 0,
                "time": point['Time'].total_seconds() * 1000,
            })
        
        driver2_telemetry = []
        for _, point in driver2_tel.iterrows():
            driver2_telemetry.append({
                "distance": float(point['Distance']) if pd.notna(point['Distance']) else 0,
                "speed": float(point['Speed']) if pd.notna(point['Speed']) else 0,
                "time": point['Time'].total_seconds() * 1000,
            })
        
        # Get driver info
        driver1_info = session.get_driver(driver1)
        driver2_info = session.get_driver(driver2)
        
        return {
            "year": year,
            "event_name": event_name,
            "session_type": session_type,
            "comparison": {
                "driver1": {
                    "code": driver1,
                    "name": driver1_info.get('FullName', ''),
                    "team": driver1_info.get('TeamName', ''),
                    "team_color": driver1_info.get('TeamColor', '#FFFFFF'),
                    "lap_time": driver1_lap['LapTime'].total_seconds() * 1000,
                    "lap_number": int(driver1_lap['LapNumber']),
                    "telemetry": driver1_telemetry
                },
                "driver2": {
                    "code": driver2,
                    "name": driver2_info.get('FullName', ''),
                    "team": driver2_info.get('TeamName', ''),
                    "team_color": driver2_info.get('TeamColor', '#FFFFFF'),
                    "lap_time": driver2_lap['LapTime'].total_seconds() * 1000,
                    "lap_number": int(driver2_lap['LapNumber']),
                    "telemetry": driver2_telemetry
                },
                "time_difference": (driver2_lap['LapTime'] - driver1_lap['LapTime']).total_seconds() * 1000
            }
        }
        
    except Exception as e:
        logger.error(f"Error in lap comparison: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error in lap comparison: {str(e)}")

# NEW FEATURE 5: Fastest Lap Telemetry (Speed) for specific driver
@app.get("/api/driver-fastest-lap/{year}/{event_name}/{session_type}/{driver}")
async def get_driver_fastest_lap_telemetry(year: int, event_name: str, session_type: str, driver: str):
    """Get fastest lap telemetry for a specific driver"""
    if not FASTF1_AVAILABLE:
        raise HTTPException(status_code=503, detail="FastF1 library not available")
    
    try:
        session_key = f"{year}_{event_name}_{session_type}"
        
        if session_key not in session_cache:
            session = fastf1.get_session(year, event_name, session_type)
            session.load()
            session_cache[session_key] = session
        else:
            session = session_cache[session_key]
        
        # Get driver's fastest lap
        driver_lap = session.laps.pick_drivers(driver).pick_fastest()
        
        if driver_lap.empty:
            raise HTTPException(status_code=404, detail=f"No lap data found for driver {driver}")
        
        # Get telemetry with distance
        telemetry = driver_lap.get_telemetry().add_distance()
        
        # Format telemetry data
        telemetry_data = []
        for _, point in telemetry.iterrows():
            telemetry_data.append({
                "time": point['Time'].total_seconds() * 1000,
                "distance": float(point['Distance']) if pd.notna(point['Distance']) else 0,
                "speed": float(point['Speed']) if pd.notna(point['Speed']) else 0,
                "throttle": float(point['Throttle']) if pd.notna(point['Throttle']) else 0,
                "brake": float(point['Brake']) if pd.notna(point['Brake']) else 0,
                "gear": int(point['nGear']) if pd.notna(point['nGear']) else 0,
                "rpm": float(point['RPM']) if pd.notna(point['RPM']) else 0,
                "drs": int(point['DRS']) if pd.notna(point['DRS']) else 0,
            })
        
        # Get driver info
        driver_info = session.get_driver(driver)
        
        return {
            "year": year,
            "event_name": event_name,
            "session_type": session_type,
            "driver": {
                "code": driver,
                "name": driver_info.get('FullName', ''),
                "team": driver_info.get('TeamName', ''),
                "team_color": driver_info.get('TeamColor', '#FFFFFF'),
                "lap_number": int(driver_lap['LapNumber']),
                "lap_time": driver_lap['LapTime'].total_seconds() * 1000,
                "sector_1": driver_lap['Sector1Time'].total_seconds() * 1000 if pd.notna(driver_lap['Sector1Time']) else None,
                "sector_2": driver_lap['Sector2Time'].total_seconds() * 1000 if pd.notna(driver_lap['Sector2Time']) else None,
                "sector_3": driver_lap['Sector3Time'].total_seconds() * 1000 if pd.notna(driver_lap['Sector3Time']) else None,
                "compound": driver_lap.get('Compound', ''),
                "tyre_life": int(driver_lap['TyreLife']) if pd.notna(driver_lap['TyreLife']) else None,
            },
            "telemetry": telemetry_data,
            "data_points": len(telemetry_data)
        }
        
    except Exception as e:
        logger.error(f"Error fetching driver fastest lap telemetry: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error fetching telemetry: {str(e)}")

# Existing endpoints continue...
@app.get("/api/seasons/{year}/events")
async def get_season_events(year: int):
    """Get all events (Grand Prix) for a specific season"""
    if not FASTF1_AVAILABLE:
        raise HTTPException(status_code=503, detail="FastF1 library not available")
    
    try:
        # Get event schedule for the year
        schedule = fastf1.get_event_schedule(year)
        
        events = []
        for _, event in schedule.iterrows():
            events.append({
                "round_number": int(event['RoundNumber']),
                "event_name": event['EventName'],
                "location": event['Location'],
                "country": event['Country'],
                "event_date": event['EventDate'].isoformat() if pd.notna(event['EventDate']) else None,
                "event_format": event.get('EventFormat', 'conventional'),
                "session_1_date": event['Session1Date'].isoformat() if pd.notna(event.get('Session1Date')) else None,
                "session_2_date": event['Session2Date'].isoformat() if pd.notna(event.get('Session2Date')) else None,
                "session_3_date": event['Session3Date'].isoformat() if pd.notna(event.get('Session3Date')) else None,
                "session_4_date": event['Session4Date'].isoformat() if pd.notna(event.get('Session4Date')) else None,
                "session_5_date": event['Session5Date'].isoformat() if pd.notna(event.get('Session5Date')) else None,
            })
        
        return {
            "year": year,
            "events": events,
            "total_events": len(events)
        }
        
    except Exception as e:
        logger.error(f"Error fetching events for {year}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error fetching events: {str(e)}")

@app.get("/api/sessions/{year}/{event_name}")
async def get_event_sessions(year: int, event_name: str):
    """Get available sessions for a specific event"""
    if not FASTF1_AVAILABLE:
        raise HTTPException(status_code=503, detail="FastF1 library not available")
    
    try:
        # Get event info
        event = fastf1.get_event(year, event_name)
        
        sessions = []
        session_types = ['FP1', 'FP2', 'FP3', 'Q', 'R']  # Practice, Qualifying, Race
        
        for session_type in session_types:
            try:
                session = fastf1.get_session(year, event_name, session_type)
                if session is not None:
                    sessions.append({
                        "session_type": session_type,
                        "session_name": session.name,
                        "date": session.date.isoformat() if session.date else None,
                        "session_status": "available"
                    })
            except Exception as e:
                logger.warning(f"Session {session_type} not available for {event_name} {year}: {str(e)}")
        
        return {
            "year": year,
            "event_name": event_name,
            "sessions": sessions
        }
        
    except Exception as e:
        logger.error(f"Error fetching sessions for {event_name} {year}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error fetching sessions: {str(e)}")

@app.get("/api/session/{year}/{event_name}/{session_type}/drivers")
async def get_session_drivers(year: int, event_name: str, session_type: str):
    """Get drivers for a specific session"""
    if not FASTF1_AVAILABLE:
        raise HTTPException(status_code=503, detail="FastF1 library not available")
    
    try:
        session_key = f"{year}_{event_name}_{session_type}"
        
        # Check cache first
        if session_key not in session_cache:
            session = fastf1.get_session(year, event_name, session_type)
            session.load()
            session_cache[session_key] = session
        else:
            session = session_cache[session_key]
        
        drivers = []
        for driver_code in session.drivers:
            driver_info = session.get_driver(driver_code)
            drivers.append({
                "driver_code": driver_code,
                "full_name": driver_info.get('FullName', ''),
                "team": driver_info.get('TeamName', ''),
                "team_color": driver_info.get('TeamColor', '#FFFFFF'),
                "driver_number": driver_info.get('DriverNumber', ''),
                "abbreviation": driver_info.get('Abbreviation', driver_code)
            })
        
        return {
            "year": year,
            "event_name": event_name,
            "session_type": session_type,
            "drivers": drivers
        }
        
    except Exception as e:
        logger.error(f"Error fetching drivers: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error fetching drivers: {str(e)}")

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket endpoint for real-time updates"""
    await manager.connect(websocket)
    try:
        while True:
            await asyncio.sleep(5)
            
            # Send periodic status updates
            status_data = {
                "type": "status_update",
                "data": {
                    "fastf1_available": FASTF1_AVAILABLE,
                    "cached_sessions": len(session_cache),
                    "timestamp": datetime.now().isoformat()
                }
            }
            
            await manager.broadcast(json.dumps(status_data))
            
    except WebSocketDisconnect:
        manager.disconnect(websocket)

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )