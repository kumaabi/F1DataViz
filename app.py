import streamlit as st
import fastf1
import pandas as pd
import numpy as np
import time
import matplotlib.pyplot as plt
from utils import load_session, get_available_sessions, get_available_drivers
import optimizations as opt

def format_laptime(seconds):
    """
    Format lap time as MM:SS.sss like the provided example (01:26.204)
    Args:
        seconds: Lap time in seconds
    Returns:
        Formatted lap time string
    """
    minutes = int(seconds // 60)
    seconds_remainder = seconds % 60
    formatted_time = f"{minutes:02d}:{seconds_remainder:06.3f}"
    
    # Remove trailing zeros from milliseconds but keep at least one decimal
    if formatted_time.endswith('0'):
        formatted_time = formatted_time.rstrip('0')
    if formatted_time.endswith('.'):
        formatted_time = formatted_time + '0'
    
    return formatted_time
from visualizations import (
    plot_lap_times, 
    plot_driver_comparison, 
    plot_telemetry_data, 
    plot_track_position,
    plot_lap_time_distribution,
    create_speed_trace,
    plot_position_changes,
    plot_team_pace_comparison,
    plot_tyre_strategies,
    plot_qualifying_results,
    plot_gear_shifts_on_track,
    plot_laptimes_scatter,
    plot_tyre_degradation,
    plot_top_speed_heatmap,
    plot_speed_trace_with_corners,
    plot_laptime_distribution,
    plot_track_map_with_corners,
    analyze_driver_tyre_stints,
    analyze_sector_times,
    plot_sector_times_comparison,
    plot_weather_data,
    plot_humidity_data,
    plot_wind_data,
    plot_dhl_fastest_lap
)

# Configure page settings
st.set_page_config(
    page_title="F1 Data Visualization",
    page_icon="🏎️",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Enable performance optimizations
opt.enable_performance_optimizations()

# Close any existing matplotlib figures to prevent memory leaks
opt.close_all_figures()

# Create cache directory if it doesn't exist
import os
cache_dir = "./cache"
if not os.path.exists(cache_dir):
    os.makedirs(cache_dir)

# Configure FastF1 cache
try:
    fastf1.Cache.enable_cache(cache_dir)
except Exception as e:
    st.warning(f"Could not enable cache: {e}. Continuing without cache.")

# App title
st.title("🏎️ Formula 1 Data Visualization")
st.markdown("Explore F1 race data visualizations powered by FastF1")

# Sidebar for data selection
st.sidebar.header("Data Selection")

# Season selection
available_seasons = list(range(2018, 2026))  # Extended to include 2025 data
selected_season = st.sidebar.selectbox("Select Season", available_seasons, index=len(available_seasons)-1)

# Load available events for the selected season
with st.spinner("Loading events..."):
    try:
        # Special handling for 2025 data
        if selected_season >= 2025:
            # Try to get 2025 event schedule from our data fetcher
            import f1_data_fetcher
            events_df = f1_data_fetcher.get_2025_season_schedule()
            event_names = events_df['raceName'].tolist()
            selected_event = st.sidebar.selectbox("Select Event (2025)", event_names)
        else:
            # Normal handling for past seasons
            try:
                events = fastf1.get_event_schedule(selected_season)
            except AttributeError:
                # Fallback for older FastF1 versions
                events = fastf1.core.get_event_schedule(selected_season)
                
            event_names = events['EventName'].tolist()
            selected_event = st.sidebar.selectbox("Select Event", event_names)
    except Exception as e:
        st.sidebar.error(f"Error loading events: {e}")
        # Fallback to a default list of popular events, including 2025 events
        default_events = [
            "Bahrain Grand Prix", 
            "Saudi Arabian Grand Prix", 
            "Australian Grand Prix",
            "Japanese Grand Prix",
            "Chinese Grand Prix",
            "Miami Grand Prix",
            "Emilia Romagna Grand Prix",
            "Monaco Grand Prix",
            "Canadian Grand Prix",
            "Spanish Grand Prix",
            "Austrian Grand Prix",
            "British Grand Prix", 
            "Hungarian Grand Prix",
            "Belgian Grand Prix",
            "Dutch Grand Prix",
            "Italian Grand Prix", 
            "Azerbaijan Grand Prix",
            "Singapore Grand Prix", 
            "United States Grand Prix", 
            "Mexico City Grand Prix",
            "São Paulo Grand Prix",
            "Las Vegas Grand Prix",
            "Qatar Grand Prix",
            "Abu Dhabi Grand Prix"
        ]
        selected_event = st.sidebar.selectbox("Select Event (Default List)", default_events)

# Session type selection
session_types = ['Race', 'Qualifying', 'Sprint', 'Practice 3', 'Practice 2', 'Practice 1']
selected_session_type = st.sidebar.selectbox("Select Session Type", session_types)

# Qualifying session selection (only show when Qualifying is selected)
if selected_session_type == 'Qualifying':
    quali_sessions = ['Qualifying 1', 'Qualifying 2', 'Qualifying 3']
    selected_quali_session = st.sidebar.selectbox("Select Qualifying Session", quali_sessions, index=2)
elif selected_session_type == 'Sprint':
    sprint_quali_sessions = ['Practice 1', 'Sprint Quali 1', 'Sprint Quali 2', 'Sprint Quali 3', 'Sprint']
    selected_sprint_session = st.sidebar.selectbox("Select Sprint Session", sprint_quali_sessions, index=4)

# Load session data
try:
    with st.spinner(f"Loading {selected_session_type} data for {selected_event} {selected_season}..."):
        # Pass the qualifying or sprint session selection if applicable
        if selected_session_type == 'Qualifying':
            session = load_session(selected_season, selected_event, selected_session_type, quali_session=selected_quali_session)
        elif selected_session_type == 'Sprint':
            session = load_session(selected_season, selected_event, selected_session_type, sprint_session=selected_sprint_session)
        else:
            session = load_session(selected_season, selected_event, selected_session_type)
        
        # Check if session is available
        if session is None:
            st.error(f"❌ {selected_session_type} data is not available for {selected_event} {selected_season}.")
            # Rather than stopping, show a message to guide the user
            st.info("Please try selecting a different event, session type, or season. The API could not provide data for this specific selection.")
            # Add a special notice for 2025 data
            if selected_season >= 2025:
                st.info("Note: 2025 data is only available as it becomes available during the F1 season. Many sessions may not have data yet.")
                # Create a placeholder session to prevent errors
                class PlaceholderSession:
                    def __init__(self):
                        self.event = {"EventName": selected_event, "year": selected_season}
                        # Create empty DataFrames for laps and results with proper structure
                        self.laps = pd.DataFrame(columns=['Driver', 'LapNumber', 'LapTime', 'Stint', 'Compound'])
                        self.results = None
                        
                    def load(self):
                        pass
                
                session = PlaceholderSession()
        else:
            # Load session data
            try:
                session.load()
            except Exception as load_error:
                st.error(f"Error loading session data: {load_error}")
                st.info("Attempting to continue with limited functionality.")
                # Session exists but couldn't load data, proceed with empty laps with proper structure
                session.laps = pd.DataFrame(columns=['Driver', 'LapNumber', 'LapTime', 'Stint', 'Compound'])
except Exception as e:
    st.error(f"Error loading session data: {e}")
    st.info("Unable to load session data. Please try selecting a different event or season.")
    # Create a placeholder session to prevent errors
    class PlaceholderSession:
        def __init__(self):
            self.event = {"EventName": selected_event, "year": selected_season}
            # Create empty DataFrames for laps and results with proper structure
            self.laps = pd.DataFrame(columns=['Driver', 'LapNumber', 'LapTime', 'Stint', 'Compound'])
            self.results = None
    
    session = PlaceholderSession()

# Main content
if selected_session_type == 'Qualifying' and 'selected_quali_session' in locals():
    st.header(f"{selected_event} {selected_season} - {selected_quali_session}")
elif selected_session_type == 'Sprint' and 'selected_sprint_session' in locals():
    st.header(f"{selected_event} {selected_season} - {selected_sprint_session}")
else:
    st.header(f"{selected_event} {selected_season} - {selected_session_type}")

# Display info message for 2025 data
if selected_season >= 2025:
    st.info("""
    🔄 The app will try to fetch 2025 F1 season data directly from the FastF1 API.
    
    If data is not available for the selected session, you'll see an error message.
    As real 2025 data becomes available throughout the season, visualizations will update automatically.
    
    Try selecting different events or session types that have already taken place in the 2025 season.
    """)

# Get available drivers from the session
available_drivers = get_available_drivers(session)

# Note about future FastF1 API changes
if st.sidebar.checkbox("Show API notes", value=False):
    st.sidebar.info("""
    **Note for developers**: The FastF1 library will deprecate the `pick_driver` method 
    in a future release. It will be replaced with `pick_drivers`. This app will be 
    updated when the change occurs.
    
    For now, we handle all potential errors with this transition to ensure 
    a smooth user experience.
    """)

# Analysis selection tabs
analysis_tabs = [
        "Lap Times", 
        "Driver Comparison", 
        "Telemetry Analysis", 
        "Position Changes", 
        "Team Pace", 
        "Tyre Strategies",
        "Track Position", 
    "Sector Times",
    "Weather Data",
    "Championship",
    "Statistics",
    "Advanced"
]

# Add a qualifying-specific tab only for qualifying sessions
if selected_session_type == 'Qualifying':
    analysis_tabs.insert(1, "Qualifying Analysis")
    
analysis_tab = st.tabs(analysis_tabs)

# Dedicated Qualifying Analysis Tab (only appears for qualifying sessions)
if selected_session_type == 'Qualifying' and 'Qualifying Analysis' in analysis_tabs:
    # Calculate the index where the Qualifying Analysis tab was inserted
    quali_tab_index = analysis_tabs.index("Qualifying Analysis")
    
    with analysis_tab[quali_tab_index]:
        st.subheader("Qualifying Session Analysis")
        st.info("This tab provides dedicated analysis tools for qualifying sessions.")
        
        # Display the results from the Ergast API if available
        try:
            # Use Ergast API to get qualifying results if available
            st.markdown("### Qualifying Classification")
            
            # Check if we can get official classification first
            official_quali_results = []
            try:
                # First try to access official qualifying classification if available
                if hasattr(session, 'results') and session.results is not None:
                    for i, result in enumerate(session.results):
                        if 'Driver' in result and 'Position' in result and 'TeamName' in result:
                            # Extract Q3 time if available, otherwise Q2, then Q1
                            lap_time_str = 'No Time'
                            if 'Q3' in result and result['Q3'] is not None:
                                lap_time_str = result['Q3']
                            elif 'Q2' in result and result['Q2'] is not None:
                                lap_time_str = result['Q2']
                            elif 'Q1' in result and result['Q1'] is not None:
                                lap_time_str = result['Q1']
                            
                            tyre = 'SOFT'  # Most qualifying laps are on softs
                            
                            official_quali_results.append({
                                'Position': int(result['Position']),
                                'Driver': result['Driver'],
                                'Team': result['TeamName'],
                                'Best Lap': lap_time_str,
                                'Tyre': tyre
                            })
                    
                    # If we have official data, use it directly
                    if official_quali_results:
                        st.success("Using official qualifying classification data")
                        quali_results = official_quali_results
                        st.caption("Note: Official positions are shown as per FIA classification")
            except Exception as official_err:
                st.info(f"Official qualifying data not available: {str(official_err)}")
                official_quali_results = []
            
            # If no official data, calculate it from lap times
            if not official_quali_results:
                st.info("Using calculated qualifying classification based on fastest lap times")
                # Create a simple qualifying results display that won't fail
                # This bypasses the common 'Lap object has no attribute columns' error
                quali_results = []
                
                # Try to get qualifying results from our multi-source fetcher
                try:
                    from f1_data_fetcher import get_qualifying_results
                    
                    official_results = get_qualifying_results(session.event.year, session.event.EventName)
                    if official_results is not None and len(official_results) > 0:
                        st.success("Using official qualifying classification data")
                        quali_results = official_results
                        
                        # Let the user know we're using official data
                        st.caption("Positions shown are based on official F1 classification data")
                except Exception as official_data_error:
                    st.warning(f"Could not fetch official qualifying results: {str(official_data_error)}")
                    quali_results = []
                
                # Fallback to lap time calculation if no official data available
                if not quali_results:
                    for driver in available_drivers:
                        try:
                            # Try to safely get the driver's fastest lap
                            driver_laps = session.laps.pick_drivers(driver)
                            fastest_lap = None
                            fastest_time = float('inf')
                            
                            # Manual method to find fastest lap without depending on pick_fastest()
                            if not driver_laps.empty and 'LapTime' in driver_laps.columns:
                                for _, lap in driver_laps.iterrows():
                                    if pd.notnull(lap['LapTime']) and lap['LapTime'].total_seconds() < fastest_time:
                                        fastest_time = lap['LapTime'].total_seconds()
                                        fastest_lap = lap
                            
                            if fastest_lap is not None:
                                # Extract needed information
                                # Format lap time as MM:SS.sss like the provided example (01:26.204)
                                lap_time_str = format_laptime(fastest_time)
                                compound = fastest_lap['Compound'] if 'Compound' in fastest_lap and pd.notnull(fastest_lap['Compound']) else 'Unknown'
                                team = fastest_lap['Team'] if 'Team' in fastest_lap and pd.notnull(fastest_lap['Team']) else 'Unknown'
                                
                                quali_results.append({
                                    'Driver': driver,
                                    'Team': team,
                                    'Best Lap': lap_time_str,
                                    'Tyre': compound
                                })
                            else:
                                # Driver has no valid lap time
                                quali_results.append({
                                    'Driver': driver,
                                    'Team': 'Unknown',
                                    'Best Lap': 'No Time',
                                    'Tyre': 'Unknown'
                                })
                        except Exception as e:
                            # Fallback for any error
                            quali_results.append({
                                'Driver': driver,
                                'Team': 'Unknown',
                                'Best Lap': 'Error',
                                'Tyre': 'Unknown'
                            })
                    
                    # Sort by lap time (putting errors and no times at the end)
                    def sort_key(result):
                        if result['Best Lap'] == 'No Time' or result['Best Lap'] == 'Error':
                            return float('inf')
                        try:
                            # Extract minutes and seconds from the time string
                            parts = result['Best Lap'].split(':')
                            return int(parts[0]) * 60 + float(parts[1])
                        except:
                            return float('inf')
                    
                    quali_results.sort(key=sort_key)
                    
                    # Add position based on sorted order
                    for i, result in enumerate(quali_results):
                        result['Position'] = i + 1
                    
                    st.caption("Note: Positions calculated based on lap times may differ from official classification")
                    st.info("⚠️ The position data is calculated from lap times and may differ from the official FIA classification. For definitive results, please refer to the official F1 website.")
            
            # Ensure results are sorted by position if position is available
            if 'Position' in quali_results[0]:
                quali_results.sort(key=lambda x: x['Position'])
            
            # Show the results
            if quali_results:
                # Reorder columns to show position first
                display_columns = ['Position', 'Driver', 'Team', 'Best Lap', 'Tyre']
                quali_df = pd.DataFrame(quali_results)
                st.dataframe(quali_df[display_columns], use_container_width=True)
            else:
                st.info("No qualifying results available for this session.")
                
            # Identify drivers who advanced to Q2 and Q3
            # We'll assume a standard format with 20 drivers, top 15 advance to Q2, top 10 to Q3
            # This is basic logic based on position - for more accurate data we'd need session-specific info
            q1_drivers = [result['Driver'] for result in quali_results]
            q2_drivers = q1_drivers[:15] if len(q1_drivers) >= 15 else q1_drivers
            q3_drivers = q2_drivers[:10] if len(q2_drivers) >= 10 else q2_drivers
            
            # Q1, Q2, Q3 Session Analysis with driver filtering
            st.markdown("### Session Breakdown")
            st.info("Qualifying is typically divided into Q1, Q2, and Q3 segments.")
            
            q_tabs = st.tabs(["Q1", "Q2", "Q3"])
            
            with q_tabs[0]:
                st.markdown("#### Q1 Session")
                st.info("All drivers participate in Q1, with the slowest five eliminated.")
                
                # Driver comparison selection for Q1
                st.subheader("Q1 Driver Comparison")
                if len(q1_drivers) >= 2:
                    # Two columns for driver selection
                    col1, col2 = st.columns(2)
                    with col1:
                        driver1 = st.selectbox("Select First Driver (Q1)", q1_drivers, index=0, key="q1_driver1")
                        # Get fastest lap information
                        try:
                            driver1_laps = session.laps.pick_drivers(driver1)
                            if not driver1_laps.empty:
                                fastest_lap = driver1_laps.pick_fastest()
                                if not fastest_lap.empty and 'LapTime' in fastest_lap:
                                    lap_time = fastest_lap['LapTime'].total_seconds()
                                    lap_num = int(fastest_lap['LapNumber'])
                                    lap_time_str = format_laptime(lap_time)
                                    st.info(f"🏁 {driver1}'s fastest lap: Lap {lap_num} ({lap_time_str})")
                        except Exception as e:
                            st.warning(f"Could not determine fastest lap for {driver1}: {e}")
                    
                    with col2:
                        default_idx = 1 if len(q1_drivers) > 1 else 0
                        driver2 = st.selectbox("Select Second Driver (Q1)", q1_drivers, index=default_idx, key="q1_driver2")
                        # Get fastest lap information
                        try:
                            driver2_laps = session.laps.pick_drivers(driver2)
                            if not driver2_laps.empty:
                                fastest_lap = driver2_laps.pick_fastest()
                                if not fastest_lap.empty and 'LapTime' in fastest_lap:
                                    lap_time = fastest_lap['LapTime'].total_seconds()
                                    lap_num = int(fastest_lap['LapNumber'])
                                    lap_time_str = format_laptime(lap_time)
                                    st.info(f"🏁 {driver2}'s fastest lap: Lap {lap_num} ({lap_time_str})")
                        except Exception as e:
                            st.warning(f"Could not determine fastest lap for {driver2}: {e}")
                    
                    # Compare the drivers
                    if st.button("Compare Q1 Laps", key="compare_q1"):
                        try:
                            fig = plot_driver_comparison(session, driver1, driver2)
                            opt.display_figure_with_cleanup(fig)
                        except Exception as e:
                            st.error(f"Error comparing drivers: {e}")
                
            with q_tabs[1]:
                st.markdown("#### Q2 Session")
                st.info("Q2 features the 15 remaining drivers, with the slowest five eliminated.")
                
                # Show which drivers advanced to Q2
                if len(q2_drivers) > 0:
                    st.markdown(f"##### Drivers in Q2 ({len(q2_drivers)})")
                    st.write(", ".join(q2_drivers))
                    
                    # Driver comparison selection for Q2
                    st.subheader("Q2 Driver Comparison")
                    if len(q2_drivers) >= 2:
                        # Two columns for driver selection
                        col1, col2 = st.columns(2)
                        with col1:
                            driver1 = st.selectbox("Select First Driver (Q2)", q2_drivers, index=0, key="q2_driver1")
                            # Get fastest lap information
                            try:
                                driver1_laps = session.laps.pick_drivers(driver1)
                                if not driver1_laps.empty:
                                    fastest_lap = driver1_laps.pick_fastest()
                                    if not fastest_lap.empty and 'LapTime' in fastest_lap:
                                        lap_time = fastest_lap['LapTime'].total_seconds()
                                        lap_num = int(fastest_lap['LapNumber'])
                                        lap_time_str = format_laptime(lap_time)
                                        st.info(f"🏁 {driver1}'s fastest lap: Lap {lap_num} ({lap_time_str})")
                            except Exception as e:
                                st.warning(f"Could not determine fastest lap for {driver1}: {e}")
                        
                        with col2:
                            default_idx = 1 if len(q2_drivers) > 1 else 0
                            driver2 = st.selectbox("Select Second Driver (Q2)", q2_drivers, index=default_idx, key="q2_driver2")
                            # Get fastest lap information
                            try:
                                driver2_laps = session.laps.pick_drivers(driver2)
                                if not driver2_laps.empty:
                                    fastest_lap = driver2_laps.pick_fastest()
                                    if not fastest_lap.empty and 'LapTime' in fastest_lap:
                                        lap_time = fastest_lap['LapTime'].total_seconds()
                                        lap_num = int(fastest_lap['LapNumber'])
                                        lap_time_str = format_laptime(lap_time)
                                        st.info(f"🏁 {driver2}'s fastest lap: Lap {lap_num} ({lap_time_str})")
                            except Exception as e:
                                st.warning(f"Could not determine fastest lap for {driver2}: {e}")
                        
                        # Compare the drivers
                        if st.button("Compare Q2 Laps", key="compare_q2"):
                            try:
                                fig = plot_driver_comparison(session, driver1, driver2)
                                opt.display_figure_with_cleanup(fig)
                            except Exception as e:
                                st.error(f"Error comparing drivers: {e}")
                
            with q_tabs[2]:
                st.markdown("#### Q3 Session")
                st.info("Q3 is the final qualifying segment with the top 10 drivers competing for pole position.")
                
                # Show which drivers advanced to Q3
                if len(q3_drivers) > 0:
                    st.markdown(f"##### Drivers in Q3 ({len(q3_drivers)})")
                    st.write(", ".join(q3_drivers))
                    
                    # Driver comparison selection for Q3
                    st.subheader("Q3 Driver Comparison")
                    if len(q3_drivers) >= 2:
                        # Two columns for driver selection
                        col1, col2 = st.columns(2)
                        with col1:
                            driver1 = st.selectbox("Select First Driver (Q3)", q3_drivers, index=0, key="q3_driver1")
                            # Get fastest lap information
                            try:
                                driver1_laps = session.laps.pick_drivers(driver1)
                                if not driver1_laps.empty:
                                    fastest_lap = driver1_laps.pick_fastest()
                                    if not fastest_lap.empty and 'LapTime' in fastest_lap:
                                        lap_time = fastest_lap['LapTime'].total_seconds()
                                        lap_num = int(fastest_lap['LapNumber'])
                                        lap_time_str = format_laptime(lap_time)
                                        st.info(f"🏁 {driver1}'s fastest lap: Lap {lap_num} ({lap_time_str})")
                            except Exception as e:
                                st.warning(f"Could not determine fastest lap for {driver1}: {e}")
                        
                        with col2:
                            default_idx = 1 if len(q3_drivers) > 1 else 0
                            driver2 = st.selectbox("Select Second Driver (Q3)", q3_drivers, index=default_idx, key="q3_driver2")
                            # Get fastest lap information
                            try:
                                driver2_laps = session.laps.pick_drivers(driver2)
                                if not driver2_laps.empty:
                                    fastest_lap = driver2_laps.pick_fastest()
                                    if not fastest_lap.empty and 'LapTime' in fastest_lap:
                                        lap_time = fastest_lap['LapTime'].total_seconds()
                                        lap_num = int(fastest_lap['LapNumber'])
                                        lap_time_str = format_laptime(lap_time)
                                        st.info(f"🏁 {driver2}'s fastest lap: Lap {lap_num} ({lap_time_str})")
                            except Exception as e:
                                st.warning(f"Could not determine fastest lap for {driver2}: {e}")
                        
                        # Compare the drivers
                        if st.button("Compare Q3 Laps", key="compare_q3"):
                            try:
                                fig = plot_driver_comparison(session, driver1, driver2)
                                opt.display_figure_with_cleanup(fig)
                            except Exception as e:
                                st.error(f"Error comparing drivers: {e}")
                
        except Exception as e:
            st.error(f"Error in qualifying analysis: {str(e)}")
            st.info("The Qualifying Analysis tab handles qualifying data separately from other tabs to avoid data structure errors.")


with analysis_tab[0]:  # Lap Times
    st.subheader("Lap Time Analysis")
    
    # Driver selection for lap time analysis
    selected_drivers_lap = st.multiselect(
        "Select Drivers", 
        available_drivers,
        default=available_drivers[:3] if len(available_drivers) > 2 else available_drivers
    )
    
    if selected_drivers_lap:
        try:
            fig_lap_times = plot_lap_times(session, selected_drivers_lap)
            opt.display_figure_with_cleanup(fig_lap_times)
        except Exception as e:
            st.error(f"Error generating lap time plot: {e}")
    else:
        st.info("Please select at least one driver to view lap times.")

with analysis_tab[1]:  # Driver Comparison
    st.subheader("Driver Comparison")
    
    # Select two drivers to compare
    if len(available_drivers) >= 2:
        # Two columns for driver selection
        col1, col2 = st.columns(2)
        with col1:
            driver1 = st.selectbox("Select First Driver", available_drivers, index=0)
            selected_lap_d1 = None # Initialize
            # Get laps for the selected driver
            try: # Protect session.laps access
                driver1_laps = session.laps.pick_drivers(driver1)
                if not driver1_laps.empty:
                    lap_numbers_d1 = driver1_laps['LapNumber'].astype(int).unique().tolist()
                    fastest_lap_idx = 0
                    fastest_lap_num_d1 = None  # Initialize fastest_lap_num_d1
                    # Try to find the fastest lap index
                    try:
                        fastest_lap = driver1_laps.pick_fastest() # Returns a Series
                        if not fastest_lap.empty and 'LapNumber' in fastest_lap.index:
                            fastest_lap_num_d1 = int(fastest_lap['LapNumber'])
                            if fastest_lap_num_d1 in lap_numbers_d1:
                                fastest_lap_idx = lap_numbers_d1.index(fastest_lap_num_d1)
                                # Show the fastest lap time
                                lap_time_seconds = fastest_lap['LapTime'].total_seconds()
                                lap_time_str = format_laptime(lap_time_seconds)
                                st.info(f"🏁 {driver1}'s fastest lap: Lap {fastest_lap_num_d1} ({lap_time_str})")
                    except Exception as e:
                        # st.warning(f"Could not determine fastest lap for {driver1}: {e}") # Optional
                        pass
                    
                    # Create lap options with clear indication of the fastest lap
                    lap_options = []
                    for lap_num in lap_numbers_d1:
                        if fastest_lap_num_d1 is not None and lap_num == fastest_lap_num_d1:
                            lap_options.append(f"Lap {lap_num} (Fastest)")
                        else:
                            lap_options.append(f"Lap {lap_num}")
                    
                    selected_lap_option = st.selectbox(
                        f"Select Lap for {driver1}",
                        lap_options,
                        index=fastest_lap_idx,
                        key=f"lap_d1_{driver1}"
                    )
                    selected_lap_d1 = int(selected_lap_option.split(' ')[1].split(' ')[0])
                else:
                    st.warning(f"No lap data available for {driver1}")
            except AttributeError:
                 st.warning(f"Lap data structure error for {driver1}.")
                 selected_lap_d1 = None
            except Exception as e: # General error for driver1 lap processing
                 st.warning(f"Error processing laps for {driver1}: {e}")
                 selected_lap_d1 = None
                
        with col2:
            # Set default to second driver in the list
            default_idx = 1 if len(available_drivers) > 1 else 0
            driver2 = st.selectbox("Select Second Driver", available_drivers, index=default_idx)
            selected_lap_d2 = None # Initialize
            # Get laps for the selected driver
            try: # Protect session.laps access
                driver2_laps = session.laps.pick_drivers(driver2)
                if not driver2_laps.empty:
                    lap_numbers_d2 = driver2_laps['LapNumber'].astype(int).unique().tolist()
                    fastest_lap_idx = 0
                    fastest_lap_num_d2 = None  # Initialize fastest_lap_num_d2
                    # Try to find the fastest lap index
                    try:
                        fastest_lap = driver2_laps.pick_fastest() # Returns a Series
                        if not fastest_lap.empty and 'LapNumber' in fastest_lap.index:
                            fastest_lap_num_d2 = int(fastest_lap['LapNumber'])
                            if fastest_lap_num_d2 in lap_numbers_d2:
                                fastest_lap_idx = lap_numbers_d2.index(fastest_lap_num_d2)
                                # Show the fastest lap time
                                lap_time_seconds = fastest_lap['LapTime'].total_seconds()
                                lap_time_str = format_laptime(lap_time_seconds)
                                st.info(f"🏁 {driver2}'s fastest lap: Lap {fastest_lap_num_d2} ({lap_time_str})")
                    except Exception as e:
                        # st.warning(f"Could not determine fastest lap for {driver2}: {e}") # Optional
                        pass
                    
                    # Create lap options with clear indication of the fastest lap
                    lap_options = []
                    for lap_num in lap_numbers_d2:
                        if fastest_lap_num_d2 is not None and lap_num == fastest_lap_num_d2:
                            lap_options.append(f"Lap {lap_num} (Fastest)")
                        else:
                            lap_options.append(f"Lap {lap_num}")
                    
                    selected_lap_option = st.selectbox(
                        f"Select Lap for {driver2}",
                        lap_options,
                        index=fastest_lap_idx,
                        key=f"lap_d2_{driver2}"
                    )
                    selected_lap_d2 = int(selected_lap_option.split(' ')[1].split(' ')[0])
                else:
                    st.warning(f"No lap data available for {driver2}")
            except AttributeError:
                 st.warning(f"Lap data structure error for {driver2}.")
                 selected_lap_d2 = None
            except Exception as e: # General error for driver2 lap processing
                 st.warning(f"Error processing laps for {driver2}: {e}")
                 selected_lap_d2 = None
        
        # Check if we can compare the drivers
        if driver1 != driver2 and selected_lap_d1 is not None and selected_lap_d2 is not None:
            # Modified plot_driver_comparison function with specific lap numbers
            st.info(f"Comparing {driver1} (Lap {selected_lap_d1}) vs {driver2} (Lap {selected_lap_d2})")
            try:
                comp_fig = plot_driver_comparison(session, driver1, driver2, selected_lap_d1, selected_lap_d2)
                opt.display_figure_with_cleanup(comp_fig)
            except Exception as e:
                st.error(f"Error generating driver comparison plot: {e}")
        else:
            if driver1 == driver2:
                st.warning("Please select two different drivers for comparison.")
            elif selected_lap_d1 is None or selected_lap_d2 is None: # This condition is now more robust
                st.warning("Lap data not available for one or both drivers, or an error occurred loading their laps.")
    else:
        st.info("Need at least two drivers in the session for comparison.")

with analysis_tab[2]:  # Telemetry Analysis
    st.subheader("Telemetry Analysis")
    
    if not available_drivers: # Guard condition
        st.warning("No drivers available for telemetry analysis.")
    else:
        selected_driver_telemetry = st.selectbox(
            "Select Driver for Telemetry",
            available_drivers,
            index=0 
        )
        
        try:
            # Ensure selected_driver_telemetry is valid before proceeding
            if not selected_driver_telemetry:
                 st.info("Please select a driver.") # Should not happen if available_drivers is not empty
            else:
                driver_laps = session.laps.pick_drivers(selected_driver_telemetry)
                if not driver_laps.empty: # Check if driver_laps is not empty
                    lap_numbers = driver_laps['LapNumber'].astype(int).unique().tolist() 
                    if len(lap_numbers) > 0: # Check if there are any laps
                        selected_lap = st.selectbox(
                            "Select Lap Number",
                            lap_numbers,
                            index=len(lap_numbers) // 2 
                        )
                        
                        try:
                            telemetry_fig = plot_telemetry_data(session, selected_driver_telemetry, selected_lap)
                            opt.display_figure_with_cleanup(telemetry_fig)
                        except Exception as plot_exc:
                            st.error(f"Error generating telemetry plot: {plot_exc}")
                        
                        st.subheader("Speed Trace")
                        try:
                            speed_fig = create_speed_trace(session, selected_driver_telemetry, selected_lap)
                            opt.display_figure_with_cleanup(speed_fig)
                        except Exception as speed_exc:
                            st.error(f"Error generating speed trace plot: {speed_exc}")
                    else:
                        st.info(f"No laps with telemetry data found for {selected_driver_telemetry}.")
                else:
                    st.info(f"No lap data available for {selected_driver_telemetry}.")
        except AttributeError as ae: # Catch if session.laps is None, for example
            st.error(f"Data loading error for telemetry: {ae}. Session might not have lap data loaded.")
        except Exception as e: # General catch-all
            st.error(f"Error generating telemetry: {e}")

with analysis_tab[3]:  # Position Changes
    st.subheader("Position Changes Throughout the Race")
    
    if selected_session_type == 'Race':
        try: 
            st.markdown("### Track position changes for all drivers")
            
            all_drivers_checkbox = st.checkbox("Show all drivers", value=True, key="pos_all_drivers") 
            selected_drivers_position = []
            
            proceed_with_plot = False # Flag to control plotting

            if not all_drivers_checkbox:
                if not available_drivers: 
                    st.warning("No drivers available to select.")
                else:
                    selected_drivers_position = st.multiselect(
                        "Select specific drivers to display",
                        available_drivers,
                        default=available_drivers[:5] if len(available_drivers) >= 5 else available_drivers,
                        key="pos_select_drivers" 
                    )
                    if not selected_drivers_position: 
                        st.info("Please select at least one driver or check 'Show all drivers'.")
                    else:
                        proceed_with_plot = True # Plot if specific drivers are selected
            else: # if all_drivers_checkbox is checked
                proceed_with_plot = True

            if proceed_with_plot:
                if not hasattr(session, 'laps') or session.laps is None or session.laps.empty:
                    st.warning("Lap data is not available for position changes analysis.")
                else:
                    try: 
                        fig_position_changes = plot_position_changes(
                            session, 
                            drivers=None if all_drivers_checkbox else selected_drivers_position
                        )
                        opt.display_figure_with_cleanup(fig_position_changes)
                    except Exception as plot_exc:
                        st.error(f"Error generating position changes plot: {plot_exc}")
            
        except AttributeError as ae: 
             st.error(f"Data loading error for position changes: {ae}. Session might not have lap data.")
        except Exception as e: 
            st.error(f"Error generating position changes visualization: {e}")
    else:
        st.info("Position changes visualization is only available for Race sessions.")

with analysis_tab[4]:  # Team Pace
    st.subheader("Team Pace Comparison")
    
    try: 
        if not hasattr(session, 'laps') or session.laps is None or session.laps.empty:
            st.warning("Lap data is not available for team pace comparison.")
        else:
            st.markdown("### Compare lap time distributions by team")
            try: 
                fig_team_pace = plot_team_pace_comparison(session)
                opt.display_figure_with_cleanup(fig_team_pace)
            except Exception as plot_exc:
                st.error(f"Error generating team pace distribution plot: {plot_exc}")
            
            st.markdown("### Lap Times Scatter Plot")
            
            all_drivers_scatter_checkbox = st.checkbox("Show all drivers in scatter plot", value=True, key="team_pace_all_drivers_scatter") 
            selected_drivers_scatter = []
            proceed_with_scatter_plot = False # Flag

            if not all_drivers_scatter_checkbox:
                if not available_drivers: 
                    st.warning("No drivers available to select for scatter plot.")
                else:
                    selected_drivers_scatter = st.multiselect(
                        "Select specific drivers for lap time scatter",
                        available_drivers,
                        default=available_drivers[:3] if len(available_drivers) >= 3 else available_drivers,
                        key="team_pace_select_drivers_scatter" 
                    )
                    if not selected_drivers_scatter: 
                        st.info("Please select at least one driver or check 'Show all drivers in scatter plot'.")
                    else:
                        proceed_with_scatter_plot = True
            else: # if all_drivers_scatter_checkbox is checked
                proceed_with_scatter_plot = True
            
            if proceed_with_scatter_plot:
                try: 
                    fig_laptimes_scatter = plot_laptimes_scatter(
                        session, 
                        drivers=None if all_drivers_scatter_checkbox else selected_drivers_scatter
                    )
                    opt.display_figure_with_cleanup(fig_laptimes_scatter)
                except Exception as scatter_exc:
                    st.error(f"Error generating lap times scatter plot: {scatter_exc}")
            
    except AttributeError as ae: 
        st.error(f"Data loading error for team pace analysis: {ae}. Session might not have lap data.")
    except Exception as e: 
        st.error(f"Error generating team pace comparison: {e}")

with analysis_tab[5]:  # Tyre Strategies
    st.subheader("Tyre Strategies")
    
    if selected_session_type == 'Race':
        try: 
            if not hasattr(session, 'laps') or session.laps is None or session.laps.empty:
                st.warning("Lap data is not available for tyre strategy analysis.")
            else:
                st.markdown("### Tyre compound strategies used during the race")
                try: 
                    fig_tyre_strategies = plot_tyre_strategies(session)
                    opt.display_figure_with_cleanup(fig_tyre_strategies)
                except Exception as plot_exc:
                    st.error(f"Error generating tyre strategies plot: {plot_exc}")
                
                st.markdown("### Driver Tyre Stint Analysis")
                st.info("Select a driver to view detailed information about each tyre stint: compound used, stint length, and tyre life.")
                
                if not available_drivers: 
                    st.warning("No drivers available for stint analysis.")
                else:
                    selected_driver_stint = st.selectbox(
                        "Select Driver for Stint Analysis",
                        available_drivers,
                        index=0, 
                        key="stint_analysis_driver"
                    )
                    
                    if selected_driver_stint: 
                        try: 
                            stint_data = analyze_driver_tyre_stints(session, selected_driver_stint)
                            
                            if stint_data and stint_data.get('stints'): 
                                st.markdown(f"#### Tyre Stint Details for {stint_data.get('driver', 'N/A')} ({stint_data.get('team', 'N/A')})")
                                
                                stint_rows = []
                                for stint_item in stint_data['stints']: 
                                    stint_rows.append({
                                        "Stint": stint_item.get('stint_number', 'N/A'),
                                        "Compound": stint_item.get('compound', 'N/A'),
                                        "Laps": f"{stint_item.get('start_lap', 'N/A')}-{stint_item.get('end_lap', 'N/A')}",
                                        "Length": f"{stint_item.get('length', 'N/A')} laps",
                                        "Tyre Life": f"{stint_item.get('start_tyre_life', 'N/A')}-{stint_item.get('end_tyre_life', 'N/A')}"
                                    })
                                
                                if stint_rows:
                                    stint_df = pd.DataFrame(stint_rows)
                                    st.dataframe(stint_df, use_container_width=True)
                                    
                                    total_race_laps = max([s.get('end_lap', 0) for s in stint_data['stints']]) if stint_data.get('stints') else 0
                                    total_stints = len(stint_data['stints']) if stint_data.get('stints') else 0
                                    compounds_used = ", ".join(set([s.get('compound', 'Unknown') for s in stint_data['stints']])) if stint_data.get('stints') else "Unknown"
                                    
                                    st.markdown(f"**Race Summary**: {total_race_laps} total laps, {total_stints} tyre changes, compounds used: {compounds_used}")
                                else:
                                    st.info(f"No processed stint data to display for {selected_driver_stint}.")
                            else:
                                st.warning(f"No tyre stint data available or data is in unexpected format for {selected_driver_stint}.")
                        except Exception as stint_exc:
                            st.error(f"Error analyzing driver tyre stints for {selected_driver_stint}: {stint_exc}")
            
        except AttributeError as ae: 
            st.error(f"Data loading error for tyre strategy analysis: {ae}. Session might not have lap data.")
        except Exception as e: 
            st.error(f"Error generating tyre strategies visualization: {e}")
    else:
        st.info("Tyre strategies visualization is only available for Race sessions.")

with analysis_tab[6]:  # Track Position
                
                selected_lap_option = st.selectbox(
                    f"Select Lap for {driver1}",
                    lap_options,
                    index=fastest_lap_idx,
                    key=f"lap_d1_{driver1}"
                )
                
                # Extract the lap number from the selected option
                selected_lap_d1 = int(selected_lap_option.split(' ')[1].split(' ')[0])
            else:
                st.warning(f"No lap data available for {driver1}")
                selected_lap_d1 = None
                
        with col2:
            # Set default to second driver in the list
            default_idx = 1 if len(available_drivers) > 1 else 0
            driver2 = st.selectbox("Select Second Driver", available_drivers, index=default_idx)
            selected_lap_d2 = None # Initialize
            # Get laps for the selected driver
            try: # Protect session.laps access
                driver2_laps = session.laps.pick_drivers(driver2)
                if not driver2_laps.empty:
                    lap_numbers_d2 = driver2_laps['LapNumber'].astype(int).unique().tolist()
                    fastest_lap_idx = 0
                    fastest_lap_num_d2 = None  # Initialize fastest_lap_num_d2
                    # Try to find the fastest lap index
                    try:
                        fastest_lap = driver2_laps.pick_fastest() # Returns a Series
                        if not fastest_lap.empty and 'LapNumber' in fastest_lap.index:
                            fastest_lap_num_d2 = int(fastest_lap['LapNumber'])
                            if fastest_lap_num_d2 in lap_numbers_d2:
                                fastest_lap_idx = lap_numbers_d2.index(fastest_lap_num_d2)
                                # Show the fastest lap time
                                lap_time_seconds = fastest_lap['LapTime'].total_seconds()
                                lap_time_str = format_laptime(lap_time_seconds)
                                st.info(f"🏁 {driver2}'s fastest lap: Lap {fastest_lap_num_d2} ({lap_time_str})")
                    except Exception as e:
                        # st.warning(f"Could not determine fastest lap for {driver2}: {e}") # Optional
                        pass
                    
                    # Create lap options with clear indication of the fastest lap
                    lap_options = []
                    for lap_num in lap_numbers_d2:
                        if fastest_lap_num_d2 is not None and lap_num == fastest_lap_num_d2:
                            lap_options.append(f"Lap {lap_num} (Fastest)")
                        else:
                            lap_options.append(f"Lap {lap_num}")
                
                selected_lap_option = st.selectbox(
                    f"Select Lap for {driver2}",
                    lap_options,
                    index=fastest_lap_idx,
                    key=f"lap_d2_{driver2}"
                )
                
                # Extract the lap number from the selected option
                selected_lap_d2 = int(selected_lap_option.split(' ')[1].split(' ')[0])
            else:
                st.warning(f"No lap data available for {driver2}")
                selected_lap_d2 = None
        
                    
                    selected_lap_option = st.selectbox(
                        f"Select Lap for {driver2}",
                        lap_options,
                        index=fastest_lap_idx,
                        key=f"lap_d2_{driver2}"
                    )
                    selected_lap_d2 = int(selected_lap_option.split(' ')[1].split(' ')[0])
                else:
                    st.warning(f"No lap data available for {driver2}")
            except AttributeError:
                 st.warning(f"Lap data structure error for {driver2}.")
                 selected_lap_d2 = None
            except Exception as e: # General error for driver2 lap processing
                 st.warning(f"Error processing laps for {driver2}: {e}")
                 selected_lap_d2 = None
        
        # Check if we can compare the drivers
        if driver1 != driver2 and selected_lap_d1 is not None and selected_lap_d2 is not None:
            # Modified plot_driver_comparison function with specific lap numbers
            st.info(f"Comparing {driver1} (Lap {selected_lap_d1}) vs {driver2} (Lap {selected_lap_d2})")
            try:
                comp_fig = plot_driver_comparison(session, driver1, driver2, selected_lap_d1, selected_lap_d2)
                opt.display_figure_with_cleanup(comp_fig)
            except Exception as e:
                st.error(f"Error generating driver comparison plot: {e}")
        else:
            if driver1 == driver2:
                st.warning("Please select two different drivers for comparison.")
            elif selected_lap_d1 is None or selected_lap_d2 is None:
                st.warning("Lap data not available for one or both drivers.")
    else:
        st.info("Need at least two drivers in the session for comparison.")

with analysis_tab[2]:  # Telemetry Analysis
    st.subheader("Telemetry Analysis")
    
    # Driver selection for telemetry
    if not available_drivers: # Guard condition
        st.warning("No drivers available for telemetry analysis.")
    else:
        selected_driver_telemetry = st.selectbox(
            "Select Driver for Telemetry",
            available_drivers,
            index=0 
        )
        
        try:
            # Ensure selected_driver_telemetry is valid before proceeding
            if not selected_driver_telemetry:
                 st.info("Please select a driver.") # Should not happen if available_drivers is not empty
            else:
                driver_laps = session.laps.pick_drivers(selected_driver_telemetry)
                if not driver_laps.empty: # Check if driver_laps is not empty
                    lap_numbers = driver_laps['LapNumber'].astype(int).unique().tolist() 
                    if len(lap_numbers) > 0: # Check if there are any laps
                        selected_lap = st.selectbox(
                            "Select Lap Number",
                            lap_numbers,
                            index=len(lap_numbers) // 2 
                        )
                        
                        try:
                            telemetry_fig = plot_telemetry_data(session, selected_driver_telemetry, selected_lap)
                            opt.display_figure_with_cleanup(telemetry_fig)
                        except Exception as plot_exc:
                            st.error(f"Error generating telemetry plot: {plot_exc}")
                        
                        st.subheader("Speed Trace")
                        try:
                            speed_fig = create_speed_trace(session, selected_driver_telemetry, selected_lap)
                            opt.display_figure_with_cleanup(speed_fig)
                        except Exception as speed_exc:
                            st.error(f"Error generating speed trace plot: {speed_exc}")
                    else:
                        st.info(f"No laps with telemetry data found for {selected_driver_telemetry}.")
                else:
                    st.info(f"No lap data available for {selected_driver_telemetry}.")
        except AttributeError as ae: # Catch if session.laps is None, for example
            st.error(f"Data loading error for telemetry: {ae}. Session might not have lap data loaded.")
        except Exception as e: # General catch-all
            st.error(f"Error generating telemetry: {e}")

with analysis_tab[3]:  # Position Changes
    st.subheader("Position Changes Throughout the Race")
    
    if selected_session_type == 'Race':
        try: 
            st.markdown("### Track position changes for all drivers")
            
            all_drivers_checkbox = st.checkbox("Show all drivers", value=True, key="pos_all_drivers") 
            selected_drivers_position = []
            
            proceed_with_plot = False # Flag to control plotting

            if not all_drivers_checkbox:
                if not available_drivers: 
                    st.warning("No drivers available to select.")
                else:
                    selected_drivers_position = st.multiselect(
                        "Select specific drivers to display",
                        available_drivers,
                        default=available_drivers[:5] if len(available_drivers) >= 5 else available_drivers,
                        key="pos_select_drivers" 
                    )
                    if not selected_drivers_position: 
                        st.info("Please select at least one driver or check 'Show all drivers'.")
                    else:
                        proceed_with_plot = True # Plot if specific drivers are selected
            else: # if all_drivers_checkbox is checked
                proceed_with_plot = True

            if proceed_with_plot:
                if not hasattr(session, 'laps') or session.laps is None or session.laps.empty:
                    st.warning("Lap data is not available for position changes analysis.")
                else:
                    try: 
                        fig_position_changes = plot_position_changes(
                            session, 
                            drivers=None if all_drivers_checkbox else selected_drivers_position
                        )
                        opt.display_figure_with_cleanup(fig_position_changes)
                    except Exception as plot_exc:
                        st.error(f"Error generating position changes plot: {plot_exc}")
            
        except AttributeError as ae: 
             st.error(f"Data loading error for position changes: {ae}. Session might not have lap data.")
        except Exception as e: 
            st.error(f"Error generating position changes visualization: {e}")
    else:
        st.info("Position changes visualization is only available for Race sessions.")

with analysis_tab[4]:  # Team Pace
    st.subheader("Team Pace Comparison")
    
    try: 
        if not hasattr(session, 'laps') or session.laps is None or session.laps.empty:
            st.warning("Lap data is not available for team pace comparison.")
        else:
            st.markdown("### Compare lap time distributions by team")
            try: 
                fig_team_pace = plot_team_pace_comparison(session)
                opt.display_figure_with_cleanup(fig_team_pace)
            except Exception as plot_exc:
                st.error(f"Error generating team pace distribution plot: {plot_exc}")
            
            st.markdown("### Lap Times Scatter Plot")
            
            all_drivers_scatter_checkbox = st.checkbox("Show all drivers in scatter plot", value=True, key="team_pace_all_drivers_scatter") 
            selected_drivers_scatter = []
            proceed_with_scatter_plot = False # Flag

            if not all_drivers_scatter_checkbox:
                if not available_drivers: 
                    st.warning("No drivers available to select for scatter plot.")
                else:
                    selected_drivers_scatter = st.multiselect(
                        "Select specific drivers for lap time scatter",
                        available_drivers,
                        default=available_drivers[:3] if len(available_drivers) >= 3 else available_drivers,
                        key="team_pace_select_drivers_scatter" 
                    )
                    if not selected_drivers_scatter: 
                        st.info("Please select at least one driver or check 'Show all drivers in scatter plot'.")
                    else:
                        proceed_with_scatter_plot = True
            else: # if all_drivers_scatter_checkbox is checked
                proceed_with_scatter_plot = True
            
            if proceed_with_scatter_plot:
                try: 
                    fig_laptimes_scatter = plot_laptimes_scatter(
                        session, 
                        drivers=None if all_drivers_scatter_checkbox else selected_drivers_scatter
                    )
                    opt.display_figure_with_cleanup(fig_laptimes_scatter)
                except Exception as scatter_exc:
                    st.error(f"Error generating lap times scatter plot: {scatter_exc}")
            
    except AttributeError as ae: 
        st.error(f"Data loading error for team pace analysis: {ae}. Session might not have lap data.")
    except Exception as e: 
        st.error(f"Error generating team pace comparison: {e}")

with analysis_tab[5]:  # Tyre Strategies
    st.subheader("Tyre Strategies")
    
    if selected_session_type == 'Race':
        try: 
            if not hasattr(session, 'laps') or session.laps is None or session.laps.empty:
                st.warning("Lap data is not available for tyre strategy analysis.")
            else:
                st.markdown("### Tyre compound strategies used during the race")
                try: 
                    fig_tyre_strategies = plot_tyre_strategies(session)
                    opt.display_figure_with_cleanup(fig_tyre_strategies)
                except Exception as plot_exc:
                    st.error(f"Error generating tyre strategies plot: {plot_exc}")
                
                st.markdown("### Driver Tyre Stint Analysis")
                st.info("Select a driver to view detailed information about each tyre stint: compound used, stint length, and tyre life.")
                
                if not available_drivers: 
                    st.warning("No drivers available for stint analysis.")
                else:
                    selected_driver_stint = st.selectbox(
                        "Select Driver for Stint Analysis",
                        available_drivers,
                        index=0, 
                        key="stint_analysis_driver"
                    )
                    
                    if selected_driver_stint: 
                        try: 
                            stint_data = analyze_driver_tyre_stints(session, selected_driver_stint)
                            
                            if stint_data and stint_data.get('stints'): 
                                st.markdown(f"#### Tyre Stint Details for {stint_data.get('driver', 'N/A')} ({stint_data.get('team', 'N/A')})")
                                
                                stint_rows = []
                                for stint_item in stint_data['stints']: 
                                    stint_rows.append({
                                        "Stint": stint_item.get('stint_number', 'N/A'),
                                        "Compound": stint_item.get('compound', 'N/A'),
                                        "Laps": f"{stint_item.get('start_lap', 'N/A')}-{stint_item.get('end_lap', 'N/A')}",
                                        "Length": f"{stint_item.get('length', 'N/A')} laps",
                                        "Tyre Life": f"{stint_item.get('start_tyre_life', 'N/A')}-{stint_item.get('end_tyre_life', 'N/A')}"
                                    })
                                
                                if stint_rows:
                                    stint_df = pd.DataFrame(stint_rows)
                                    st.dataframe(stint_df, use_container_width=True)
                                    
                                    total_race_laps = max([s.get('end_lap', 0) for s in stint_data['stints']]) if stint_data.get('stints') else 0
                                    total_stints = len(stint_data['stints']) if stint_data.get('stints') else 0
                                    compounds_used = ", ".join(set([s.get('compound', 'Unknown') for s in stint_data['stints']])) if stint_data.get('stints') else "Unknown"
                                    
                                    st.markdown(f"**Race Summary**: {total_race_laps} total laps, {total_stints} tyre changes, compounds used: {compounds_used}")
                                else:
                                    st.info(f"No processed stint data to display for {selected_driver_stint}.")
                            else:
                                st.warning(f"No tyre stint data available or data is in unexpected format for {selected_driver_stint}.")
                        except Exception as stint_exc:
                            st.error(f"Error analyzing driver tyre stints for {selected_driver_stint}: {stint_exc}")
            
        except AttributeError as ae: 
            st.error(f"Data loading error for tyre strategy analysis: {ae}. Session might not have lap data.")
        except Exception as e: 
            st.error(f"Error generating tyre strategies visualization: {e}")
    else:
        st.info("Tyre strategies visualization is only available for Race sessions.")

with analysis_tab[6]:  # Track Position
    st.subheader("Track Position Visualization")
    
    if selected_session_type == 'Race':
        # Select lap for track position
        try: 
            if not hasattr(session, 'laps') or session.laps is None or session.laps.empty:
                st.warning("Lap data is not available for track position analysis.")
            elif 'LapNumber' not in session.laps.columns: 
                st.warning("LapNumber column is missing from lap data.")
            else:
                max_lap = session.laps['LapNumber'].max()
                if pd.isna(max_lap) or max_lap < 1 : 
                    st.warning("No valid laps available to display track position.")
                else:
                    selected_position_lap = st.slider(
                        "Select Lap Number for Position View", 
                        min_value=1, 
                        max_value=int(max_lap), 
                        value=min(int(max_lap // 2), int(max_lap)) if max_lap > 0 else 1, 
                        key="track_pos_lap_slider" 
                    )
                    
                    try: 
                        position_fig = plot_track_position(session, selected_position_lap)
                        opt.display_figure_with_cleanup(position_fig)
                    except Exception as plot_exc:
                        st.error(f"Error generating track position plot: {plot_exc}")

        except AttributeError as ae: 
             st.error(f"Data loading error for track position: {ae}. Session might not have lap data.")
        except Exception as e: 
            st.error(f"Error generating track position: {e}")
    else:
        st.info("Track position visualization is only available for Race sessions.")

with analysis_tab[7]:  # Sector Times
    st.subheader("Sector Times Analysis")
    
    st.markdown("### Fastest Sector Times Comparison")
    st.info("This visualization compares the overall fastest lap sectors with the fastest individual sectors from all drivers.")
    
    import matplotlib.pyplot as plt # Already imported globally, but fine here for clarity
    import matplotlib.ticker as mticker
    # import matplotlib.dates as mdates # Not strictly needed
    
    try: 
        required_cols = ['LapTime', 'Sector1Time', 'Sector2Time', 'Sector3Time', 'Driver', 'LapNumber']
        if not hasattr(session, 'laps') or session.laps is None or session.laps.empty:
            st.error("No valid lap data available for sector time analysis.")
            st.info("Please select a different session or event with complete lap and sector time data.")
        elif not all(col in session.laps.columns for col in required_cols):
            missing_cols = [col for col in required_cols if col not in session.laps.columns]
            st.error(f"Lap data is missing required columns for sector time analysis: {', '.join(missing_cols)}")
        else:
            laps_with_times = session.laps.dropna(subset=required_cols)
            
            if laps_with_times.empty:
                st.warning("No complete sector time data available for this session after removing rows with missing values.")
                st.info("This visualization requires laps with complete sector time data for all required fields.")
            else:
                try: 
                    fastest_overall = laps_with_times.loc[laps_with_times['LapTime'].idxmin()]
                    fastest_s1_lap = laps_with_times.loc[laps_with_times['Sector1Time'].idxmin()]
                    fastest_s2_lap = laps_with_times.loc[laps_with_times['Sector2Time'].idxmin()]
                    fastest_s3_lap = laps_with_times.loc[laps_with_times['Sector3Time'].idxmin()]
                    
                    st.markdown("#### Overall Fastest Lap")
                col1, col2 = st.columns(2)
                
                with col1:
                    fastest_lap_time = fastest_overall['LapTime'].total_seconds()
                    fastest_lap_time_str = format_laptime(fastest_lap_time)
                    
                    st.markdown(f"**Driver:** {fastest_overall.get('Driver', 'N/A')}")
                    st.markdown(f"**Team:** {fastest_overall.get('Team', 'Unknown')}")
                    st.markdown(f"**Lap Number:** {int(fastest_overall.get('LapNumber', 0))}")
                    st.markdown(f"**Time:** {fastest_lap_time_str}")
                
                with col2:
                    # Format sector times
                    s1_time = fastest_overall['Sector1Time'].total_seconds()
                    s2_time = fastest_overall['Sector2Time'].total_seconds()
                    s3_time = fastest_overall['Sector3Time'].total_seconds()
                    
                    s1_time_str = format_laptime(s1_time).lstrip('0')
                    s2_time_str = format_laptime(s2_time).lstrip('0')
                    s3_time_str = format_laptime(s3_time).lstrip('0')
                    
                    st.markdown("**Sector Breakdown:**")
                    st.markdown(f"Sector 1: {s1_time_str}")
                    st.markdown(f"Sector 2: {s2_time_str}")
                    st.markdown(f"Sector 3: {s3_time_str}")
                
                # Display fastest individual sectors information
                st.markdown("#### Fastest Individual Sectors")
                
                col1, col2, col3 = st.columns(3)
                
                with col1:
                    s1_time = fastest_s1_lap['Sector1Time'].total_seconds()
                    s1_time_str = format_laptime(s1_time).lstrip('0')
                    st.markdown(f"**Sector 1**")
                    st.markdown(f"{s1_time_str}")
                    st.markdown(f"by **{fastest_s1_lap['Driver']}**")
                    st.markdown(f"on Lap {int(fastest_s1_lap['LapNumber'])}")
                
                with col2:
                    s2_time = fastest_s2_lap['Sector2Time'].total_seconds()
                    s2_time_str = format_laptime(s2_time).lstrip('0')
                    st.markdown(f"**Sector 2**")
                    st.markdown(f"{s2_time_str}")
                    st.markdown(f"by **{fastest_s2_lap['Driver']}**")
                    st.markdown(f"on Lap {int(fastest_s2_lap['LapNumber'])}")
                
                with col3:
                    s3_time = fastest_s3_lap['Sector3Time'].total_seconds()
                    s3_time_str = format_laptime(s3_time).lstrip('0')
                    st.markdown(f"**Sector 3**")
                    st.markdown(f"{s3_time_str}")
                    st.markdown(f"by **{fastest_s3_lap['Driver']}**")
                    st.markdown(f"on Lap {int(fastest_s3_lap['LapNumber'])}")
                
                # Create a visualization comparing the fastest lap to fastest individual sectors
                st.markdown("#### Visual Comparison")
                
                # Define sector colors for consistency
                sector_colors = ['#FF9999', '#99FF99', '#9999FF']
                
                # Create plot
                fig, ax = plt.subplots(figsize=(14, 6))
                
                # Prepare data for plotting
                drivers_plot_labels = ['Fastest Lap', 'Fastest Sectors']
                s1_times = [fastest_overall['Sector1Time'].total_seconds(), fastest_s1_lap['Sector1Time'].total_seconds()]
                s2_times = [fastest_overall['Sector2Time'].total_seconds(), fastest_s2_lap['Sector2Time'].total_seconds()]
                s3_times = [fastest_overall['Sector3Time'].total_seconds(), fastest_s3_lap['Sector3Time'].total_seconds()]
                
                # Set up positions for the bars
                y_pos = np.arange(len(drivers))
                bar_height = 0.6
                
                # Plot each sector time as stacked bars
                bars1 = ax.barh(y_pos, s1_times, bar_height, color=sector_colors[0], label='Sector 1')
                bars2 = ax.barh(y_pos, s2_times, bar_height, left=s1_times, color=sector_colors[1], label='Sector 2')
                bars3 = ax.barh(y_pos, s3_times, bar_height, left=[s1+s2 for s1, s2 in zip(s1_times, s2_times)], color=sector_colors[2], label='Sector 3')
                
                # Add total lap time at the end of each bar
                for i, (s1, s2, s3) in enumerate(zip(s1_times, s2_times, s3_times)):
                    total = s1 + s2 + s3
                    ax.text(total + 0.1, i, format_laptime(total), va='center', fontsize=10, fontweight='bold')
                
                # Add driver labels to the sectors
                ax.text(s1_times[1]/2, 1, fastest_s1_lap['Driver'], ha='center', va='center', fontsize=8, fontweight='bold')
                ax.text(s1_times[1] + s2_times[1]/2, 1, fastest_s2_lap['Driver'], ha='center', va='center', fontsize=8, fontweight='bold')
                ax.text(s1_times[1] + s2_times[1] + s3_times[1]/2, 1, fastest_s3_lap['Driver'], ha='center', va='center', fontsize=8, fontweight='bold')
                
                # Customize axis and labels
                ax.set_yticks(y_pos)
                ax.set_yticklabels(drivers_plot_labels, fontsize=12, fontweight='bold')
                
                # Format x-axis as time
                def format_seconds_as_time_xaxis(seconds, pos): # Renamed
                    minutes = int(seconds // 60)
                    remaining_seconds = seconds % 60
                    return f"{minutes:02d}:{remaining_seconds:05.2f}" # Adjusted format
                
                ax.xaxis.set_major_formatter(mticker.FuncFormatter(format_seconds_as_time_xaxis))
                
                # Add title and labels
                ax.set_title('Fastest Lap vs. Fastest Individual Sectors', fontsize=14)
                ax.set_xlabel('Time (MM:SS.ss)', fontsize=10) # Adjusted label
                
                # Add legend
                ax.legend(loc='upper center', bbox_to_anchor=(0.5, -0.15), ncol=3)
                
                # Add grid
                ax.grid(True, which='major', linestyle='-', linewidth=0.5, color='gray', alpha=0.3)
                ax.set_axisbelow(True)
                
                # Show the plot
                plt.tight_layout()
                opt.display_figure_with_cleanup(fig)
                
                st.markdown("#### Detailed Sector Times by Driver")
                display_data = []
                unique_drivers_list = laps_with_times['Driver'].unique()

                for driver_code in unique_drivers_list: 
                    driver_laps_detail = laps_with_times[laps_with_times['Driver'] == driver_code]
                    if driver_laps_detail.empty:
                        continue
                    
                    fastest_lap_for_driver = driver_laps_detail.loc[driver_laps_detail['LapTime'].idxmin()]
                    
                    lap_time_str = format_laptime(fastest_lap_for_driver['LapTime'].total_seconds())
                    s1_str = format_laptime(fastest_lap_for_driver['Sector1Time'].total_seconds()).lstrip('0')
                    s2_str = format_laptime(fastest_lap_for_driver['Sector2Time'].total_seconds()).lstrip('0')
                    s3_str = format_laptime(fastest_lap_for_driver['Sector3Time'].total_seconds()).lstrip('0')
                    
                    s1_best = driver_code == fastest_s1_lap['Driver']
                    s2_best = driver_code == fastest_s2_lap['Driver']
                    s3_best = driver_code == fastest_s3_lap['Driver']
                    
                    display_data.append({
                        'Driver': driver_code,
                        'Team': fastest_lap_for_driver.get('Team', 'Unknown'), 
                        'Best Lap': lap_time_str,
                        'Lap #': int(fastest_lap_for_driver['LapNumber']),
                        'Sector 1': f"{s1_str} ★" if s1_best else s1_str,
                        'Sector 2': f"{s2_str} ★" if s2_best else s2_str,
                        'Sector 3': f"{s3_str} ★" if s3_best else s3_str
                    })
                
                if display_data: 
                    display_df = pd.DataFrame(display_data)
                    display_df = display_df.sort_values('Best Lap')
                    st.dataframe(display_df, use_container_width=True)
                else:
                    st.info("No detailed sector times to display.")

                except Exception as plot_data_exc: 
                    st.error(f"Error processing or plotting sector time data: {plot_data_exc}")

    except AttributeError as ae: 
        st.error(f"Data loading error for sector times: {ae}. Session might not have lap data.")
    except Exception as e: 
        st.error(f"Error analyzing sector times: {e}")
        st.info("This analysis requires complete sector time data which may not be available for this session.")

with analysis_tab[8]:  # Weather Data
    st.markdown("### Weather Conditions Analysis")

    from weather_visualization import create_weather_visualization 
    
    try: 
        if not hasattr(session, 'weather_data') or session.weather_data is None or session.weather_data.empty:
            st.warning("Weather data is not available for this session.")
            st.info("Some sessions do not include detailed weather information in the FastF1 dataset.")
        else:
            st.markdown("#### Temperature and Rainfall Conditions")
            st.info("This visualization shows air temperature, track temperature, and rainfall data throughout the session.")
            
            with st.spinner("Generating weather visualization..."):
                try: 
                    weather_fig = create_weather_visualization(session)
                    if weather_fig is not None:
                        opt.display_figure_with_cleanup(weather_fig)
                    else:
                        st.warning("Could not generate weather visualization with the available data (plot function returned None).")
                except Exception as weather_plot_exc:
                    st.error(f"Error generating main weather plot: {weather_plot_exc}")
                    
            # Show additional weather-related information
            st.markdown("#### Weather Impact on Racing")
            st.markdown("""
            Weather conditions can significantly impact F1 racing performance:
            - **Temperature**: Affects tire grip and degradation
            - **Track Temperature**: Influences optimal tire compound selection
            - **Rainfall**: Can dramatically change track conditions, requiring wet or intermediate tires
            - **Humidity**: Impacts engine performance and cooling
            - **Wind**: Affects aerodynamics and braking points
            """)
            
            
            # Show additional weather-related information
            st.markdown("#### Weather Impact on Racing")
            st.markdown("""
            Weather conditions can significantly impact F1 racing performance:
            - **Temperature**: Affects tire grip and degradation
            - **Track Temperature**: Influences optimal tire compound selection
            - **Rainfall**: Can dramatically change track conditions, requiring wet or intermediate tires
            - **Humidity**: Impacts engine performance and cooling
            - **Wind**: Affects aerodynamics and braking points
            """)
            
            if 'Humidity' in session.weather_data.columns and not session.weather_data['Humidity'].empty:
                with st.spinner("Generating humidity plot..."): 
                    st.markdown("#### Humidity Data")
                    try: 
                        humidity_data = session.weather_data['Humidity']
                        humidity_fig, hum_ax = plt.subplots(figsize=(10, 4))
                        hum_ax.plot(np.arange(len(humidity_data)), humidity_data, label='Humidity (%)', color='green')
                        hum_ax.set_xlabel('Session Progress')
                        hum_ax.set_ylabel('Humidity (%)')
                        hum_ax.grid(False)
                        hum_ax.set_title('Humidity Levels During Session')
                        opt.display_figure_with_cleanup(humidity_fig)
                    except Exception as hum_plot_exc:
                        st.error(f"Error generating humidity plot: {hum_plot_exc}")
            else:
                st.info("Humidity data not available or empty for this session.") 
            
            if 'WindSpeed' in session.weather_data.columns and not session.weather_data['WindSpeed'].empty:
                with st.spinner("Generating wind speed plot..."): 
                    st.markdown("#### Wind Conditions")
                    try: 
                        wind_speed = session.weather_data['WindSpeed']
                        wind_fig, wind_ax = plt.subplots(figsize=(10, 4))
                        wind_ax.plot(np.arange(len(wind_speed)), wind_speed, label='Wind Speed', color='purple')
                        wind_ax.set_xlabel('Session Progress')
                        wind_ax.set_ylabel('Wind Speed')
                        wind_ax.grid(False)
                        wind_ax.set_title('Wind Speed During Session')
                        opt.display_figure_with_cleanup(wind_fig)
                    except Exception as wind_plot_exc:
                        st.error(f"Error generating wind speed plot: {wind_plot_exc}")
            else:
                st.info("Wind speed data not available or empty for this session.") 

    except AttributeError as ae: 
        st.error(f"Data loading error for weather analysis: {ae}. Session might not have weather data attribute.")
    except Exception as e: 
        st.error(f"Error analyzing weather data: {e}")
        # st.write("Debug - Exception details:", str(e)) # Kept for debugging if needed

with analysis_tab[9]:  # Championship
    st.subheader("F1 Championship Standings")
    
    try: # Overall try-except for the tab
        # Import championship data functions (imports are fine, but function calls need try-except)
        from championship_data import (
            get_driver_standings, # Used
            get_constructor_standings, # Used
            get_historical_driver_standings, # Used
            get_historical_constructor_standings, # Used
            get_driver_standings_after_round, # Used
            get_constructor_standings_after_round, # Used
            get_season_rounds, # Used
            get_driver_standings_direct, # Used
            get_constructor_standings_direct # Used
        )
        
        # Import championship visualization functions
        from championship_visualizations import (
            plot_driver_championship_standings, # Used
            plot_constructor_championship_standings, # Used
            plot_championship_progression, # Used
            plot_historical_championship_winners, # Used
            plot_points_gap_to_leader # Used
        )
        
        championship_viz_type = st.selectbox(
            "Select Visualization Type",
            [
                "Current Driver Standings",
                "Current Constructor Standings",
                "Championship Progress by Round",
                "Historical Championship Winners",
                "Points Gap to Leader"
            ],
            key="champ_viz_type" 
        )
    
    # Add season selection for the visualization
    current_year = 2025  # Default to 2025 for now
    try:
        if hasattr(session, 'event') and hasattr(session.event, 'year'):
            current_year = session.event.year
    except:
        pass
    
    # current_year logic seems fine, uses session if available, otherwise defaults.
    current_year = 2025 
    try:
        if hasattr(session, 'event') and hasattr(session.event, 'year') and session.event.year: # check year has value
            current_year = session.event.year
    except: # Broad except, but for a default value, it's low risk.
        pass 
    
    # Each of these blocks should have its own try-except for data fetching and plotting
    if championship_viz_type == "Current Driver Standings":
        selected_year = st.slider("Select Season", min_value=2010, max_value=2025, value=current_year, key="champ_ds_year") 
        up_to_round = st.slider("Calculate Up To Round", min_value=1, max_value=23, value=5, key="champ_ds_round") 
        
        with st.spinner(f"Calculating {selected_year} driver standings up to round {up_to_round}..."):
            try: 
                driver_standings = get_driver_standings_direct(selected_year, up_to_round)
                if driver_standings.empty:
                    st.warning(f"No driver standings data could be calculated for {selected_year} up to round {up_to_round}.")
                else:
                    st.success(f"Showing calculated driver standings for {selected_year} (first {up_to_round} rounds)")
                    st.dataframe(driver_standings, use_container_width=True)
                    fig = plot_driver_championship_standings(driver_standings)
                    opt.display_figure_with_cleanup(fig)
            except Exception as e_ds:
                st.error(f"Error processing 'Current Driver Standings': {e_ds}")

    elif championship_viz_type == "Current Constructor Standings":
        selected_year = st.slider("Select Season", min_value=2010, max_value=2025, value=current_year, key="champ_cs_year") 
        up_to_round = st.slider("Calculate Up To Round", min_value=1, max_value=23, value=5, key="champ_cs_round") 
        with st.spinner(f"Calculating {selected_year} constructor standings up to round {up_to_round}..."):
            try: 
                constructor_standings = get_constructor_standings_direct(selected_year, up_to_round)
                if constructor_standings.empty:
                    st.warning(f"No constructor standings data could be calculated for {selected_year} up to round {up_to_round}.")
                else:
                    st.success(f"Showing calculated constructor standings for {selected_year} (first {up_to_round} rounds)")
                    display_columns = ['Position', 'Team', 'Points', 'Wins']
                    st.dataframe(constructor_standings[display_columns], use_container_width=True)
                    fig = plot_constructor_championship_standings(constructor_standings)
                    opt.display_figure_with_cleanup(fig)
            except Exception as e_cs:
                st.error(f"Error processing 'Current Constructor Standings': {e_cs}")

    elif championship_viz_type == "Championship Progress by Round":
        selected_year = st.slider("Select Season", min_value=2010, max_value=2025, value=current_year, key="champ_prog_year") 
        champ_type = st.radio("Championship Type", ["Drivers", "Constructors"], horizontal=True, key="champ_prog_type") 
        with st.spinner(f"Loading {selected_year} championship progression..."):
            try: 
                rounds = get_season_rounds(selected_year)
                if rounds.empty:
                    st.warning(f"No round data available for {selected_year}.")
                else:
                    standings_by_round = {}
                    progress_bar = st.progress(0)
                    for i, (_, round_data) in enumerate(rounds.iterrows()):
                        round_num = round_data['Round']
                        progress_percent = int(((i + 1) / len(rounds)) * 100) 
                        progress_bar.progress(progress_percent, text=f"Loading round {round_num}...")
                        try: 
                            if champ_type == "Drivers":
                                round_standings = get_driver_standings_after_round(selected_year, round_num)
                            else:
                                round_standings = get_constructor_standings_after_round(selected_year, round_num)
                            if not round_standings.empty: 
                                 standings_by_round[round_num] = round_standings
                            # else: # Optionally inform user if a specific round has no data
                                 # st.caption(f"No data for round {round_num}, skipping.")
                        except Exception as e_round:
                            st.warning(f"Error fetching data for round {round_num}: {e_round}. Skipping this round.")
                            continue 
                    
                    progress_bar.progress(100, text="Loading complete!")
                    
                    if not standings_by_round: 
                        st.warning(f"No championship progression data could be loaded for {selected_year}.")
                    else:
                        championship_type_plot = 'driver' if champ_type == "Drivers" else 'constructor'
                        fig = plot_championship_progression(standings_by_round, championship_type_plot)
                        opt.display_figure_with_cleanup(fig)
            except Exception as e_prog:
                st.error(f"Error processing 'Championship Progress by Round': {e_prog}")
    
    elif championship_viz_type == "Historical Championship Winners":
        col1, col2 = st.columns(2)
        with col1:
            start_year = st.number_input("Start Year", min_value=1950, max_value=2025, value=2010, key="champ_hist_start") 
        with col2:
            end_year = st.number_input("End Year", min_value=1950, max_value=2025, value=current_year, key="champ_hist_end") 
        champ_type = st.radio("Championship Type", ["Drivers", "Constructors"], horizontal=True, key="champ_hist_type") 
        
        if start_year > end_year:
            st.error("Start year must be less than or equal to end year.")
        else:
            with st.spinner(f"Loading championship winners from {start_year} to {end_year}..."):
                try: 
                    if champ_type == "Drivers":
                        historical_standings = get_historical_driver_standings(start_year, end_year)
                        championship_type_plot = 'driver'
                    else:
                        historical_standings = get_historical_constructor_standings(start_year, end_year)
                        championship_type_plot = 'constructor'
                    
                    if historical_standings.empty:
                         st.warning(f"No historical data found for {champ_type} between {start_year} and {end_year}.")
                    else:
                        fig = plot_historical_championship_winners(historical_standings, championship_type_plot)
                        opt.display_figure_with_cleanup(fig)
                except Exception as e_hist:
                    st.error(f"Error processing 'Historical Championship Winners': {e_hist}")

    elif championship_viz_type == "Points Gap to Leader":
        selected_year = st.slider("Select Season", min_value=2010, max_value=2025, value=current_year, key="champ_gap_year") 
        champ_type = st.radio("Championship Type", ["Drivers", "Constructors"], horizontal=True, key="champ_gap_type") 
        with st.spinner(f"Loading {selected_year} standings..."):
            try: 
                if champ_type == "Drivers":
                    standings = get_driver_standings(selected_year)
                    championship_type_plot = 'driver'
                else:
                    standings = get_constructor_standings(selected_year)
                    championship_type_plot = 'constructor'
                
                if standings.empty:
                    st.warning(f"No {champ_type.lower()} standings data available for {selected_year}.")
                else:
                    fig = plot_points_gap_to_leader(standings, championship_type_plot)
                    opt.display_figure_with_cleanup(fig)
            except Exception as e_gap:
                st.error(f"Error processing 'Points Gap to Leader': {e_gap}")
                
    except ImportError as ie: 
        st.error(f"Error importing championship modules: {ie}. Please ensure necessary files are present.")
    except Exception as e_main: 
        st.error(f"An unexpected error occurred in the Championship tab: {e_main}")


# Determine actual index for 'Statistics' tab
stats_tab_idx = -1
if "Statistics" in analysis_tabs:
    stats_tab_idx = analysis_tabs.index("Statistics")

# Ensure the tab exists before trying to use it
if stats_tab_idx != -1:
    with analysis_tab[stats_tab_idx]:
        st.subheader("Session Statistics")
        
        try: 
            if not hasattr(session, 'laps') or session.laps is None or not hasattr(session.laps, 'columns') or session.laps.empty: 
                st.error("No valid lap data available for this session.")
                st.info("Please select a different session or event that has lap data.")
                st.stop() 

            if selected_session_type == 'Qualifying':
                st.info("📊 For qualifying session statistics, please use the dedicated **Qualifying Analysis** tab.")
                st.warning("The Statistics tab is currently optimized for Race sessions.")
            else: 
                if selected_session_type == 'Race':
                    st.markdown("### 🏆 DHL Fastest Lap Award")
                    st.info("The DHL Fastest Lap Award is presented to the driver who sets the fastest lap in a race.")
                    try: 
                        fastest_lap_fig = plot_dhl_fastest_lap(session)
                        opt.display_figure_with_cleanup(fastest_lap_fig)
                    except Exception as e_dhl:
                        st.error(f"Error generating DHL Fastest Lap plot: {e_dhl}")

                st.markdown("### Lap Time Distribution")
                try: 
                    dist_fig = plot_lap_time_distribution(session) 
                    opt.display_figure_with_cleanup(dist_fig)
                except Exception as e_dist:
                    st.error(f"Error generating lap time distribution plot: {e_dist}")
                
                st.markdown("### Session Results")
                if selected_session_type == 'Race':
                    if hasattr(session, 'results') and session.results is not None and not session.results.empty:
                        try: 
                            results_df = pd.DataFrame(session.results)
                            selected_columns = ['DriverNumber', 'Abbreviation', 'FullName', 'TeamName', 'Position', 'Points', 'Status']
                            available_display_columns = [col for col in selected_columns if col in results_df.columns]
                            
                            if available_display_columns:
                                st.dataframe(results_df[available_display_columns], use_container_width=True)
                            else:
                                st.info("Results data is available but not in the expected column format.")
                        except Exception as e_race_results:
                            st.error(f"Error displaying race results table: {e_race_results}")
                    else:
                        st.info("No race results data available for this session.")
                else: 
                    try:
                        required_fastest_cols = ['Driver', 'Team', 'LapTime', 'Compound']
                        if not all(col in session.laps.columns for col in required_fastest_cols):
                            missing_cols_sprint = [col for col in required_fastest_cols if col not in session.laps.columns]
                            st.warning(f"Fastest lap data is missing columns: {', '.join(missing_cols_sprint)}")
                        else:
                            if not session.laps.empty:
                                fastest_laps_per_driver = session.laps.loc[session.laps.groupby('Driver')['LapTime'].idxmin()]
                                fastest_laps_per_driver = fastest_laps_per_driver.sort_values(by='LapTime')

                                if not fastest_laps_per_driver.empty:
                                    lap_times_formatted = []
                                    for _, lap_series in fastest_laps_per_driver.iterrows():
                                        lap_time_val = lap_series['LapTime']
                                        lap_time_seconds = lap_time_val.total_seconds() if isinstance(lap_time_val, pd.Timedelta) else lap_time_val
                                        lap_times_formatted.append(format_laptime(lap_time_seconds))
                                    
                                    display_df = pd.DataFrame({
                                        'Position': range(1, len(fastest_laps_per_driver) + 1),
                                        'Driver': fastest_laps_per_driver['Driver'],
                                        'Team': fastest_laps_per_driver['Team'],
                                        'Best Lap': lap_times_formatted,
                                        'Compound': fastest_laps_per_driver['Compound']
                                    })
                                    st.dataframe(display_df, use_container_width=True)
                                else:
                                    st.info("No fastest lap data could be processed for Practice/Sprint.")
                            else:
                                st.info("No lap data available for Practice/Sprint fastest laps.")

                    except Exception as e_sprint_results:
                        st.error(f"Error processing fastest laps for Practice/Sprint: {e_sprint_results}")
                        
        except ValueError as ve: 
            st.error(f"Statistics Tab Error: {ve}") 
        except Exception as e: 
            st.error(f"An error occurred in the Statistics tab: {e}")


# Determine actual index for 'Advanced' tab
adv_tab_idx = -1
if "Advanced" in analysis_tabs: 
    adv_tab_idx = analysis_tabs.index("Advanced")

if adv_tab_idx != -1:
    with analysis_tab[adv_tab_idx]: 
        st.subheader("Advanced Visualizations")
        
        advanced_sub_tabs_names = [
            "Lap Time Distribution", 
            "Gear Shifts on Track", 
            "Speed Trace with Corners",
            "Track Map",
            "Top Speed Heatmap"
        ]
        advanced_sub_tabs = st.tabs(advanced_sub_tabs_names)

        laps_data_available = hasattr(session, 'laps') and session.laps is not None and not session.laps.empty and hasattr(session.laps, 'columns')

        with advanced_sub_tabs[0]:
            st.markdown("### Lap Time Distribution Analysis")
            if not laps_data_available:
                st.warning("Lap data is not available for this visualization.")
            else:
                driver_specific_dist = st.checkbox("Analyze specific driver", value=False, key="adv_dist_specific_driver") 
                selected_driver_adv_dist = None
                if driver_specific_dist:
                    if not available_drivers:
                        st.warning("No drivers available to select.")
                    else:
                        selected_driver_adv_dist = st.selectbox(
                            "Select Driver for Distribution Analysis",
                            available_drivers,
                            index=0, 
                            key="adv_dist_select_driver" 
                        )
                try:
                    fig_laptime_dist_adv = plot_laptime_distribution(session, driver=selected_driver_adv_dist) 
                    opt.display_figure_with_cleanup(fig_laptime_dist_adv)
                except Exception as e_adv_dist:
                    st.error(f"Error generating advanced lap time distribution: {e_adv_dist}")
        
        with advanced_sub_tabs[1]:
            st.markdown("### Gear Shifts Visualization on Track")
            if not laps_data_available:
                st.warning("Lap data is not available for this visualization.")
            elif not available_drivers:
                 st.warning("No drivers available for gear shift analysis.")
            else:
                selected_driver_gear = st.selectbox(
                    "Select Driver for Gear Shifts",
                    available_drivers,
                    index=0,
                    key="adv_gear_select_driver" 
                )
                try:
                    driver_laps_gear = session.laps.pick_drivers(selected_driver_gear) 
                    if not driver_laps_gear.empty and 'LapNumber' in driver_laps_gear.columns:
                        lap_numbers_gear = driver_laps_gear['LapNumber'].astype(int).unique().tolist()
                        if lap_numbers_gear:
                            selected_lap_gear = st.selectbox(
                                "Select Lap Number for Gear Shifts",
                                lap_numbers_gear,
                                index=len(lap_numbers_gear) // 2, 
                                key="adv_gear_select_lap" 
                            )
                            fig_gear_shifts = plot_gear_shifts_on_track(session, selected_driver_gear, selected_lap_gear)
                            opt.display_figure_with_cleanup(fig_gear_shifts)
                        else:
                            st.info(f"No laps with data found for {selected_driver_gear}.")
                    else:
                        st.info(f"No lap data available for {selected_driver_gear} for gear shift analysis.")
                except Exception as e_adv_gear:
                    st.error(f"Error generating gear shifts visualization: {e_adv_gear}")

        with advanced_sub_tabs[2]:
            st.markdown("### Speed Trace with Corner Annotations")
            if not laps_data_available:
                st.warning("Lap data is not available for this visualization.")
            elif not available_drivers:
                 st.warning("No drivers available for speed trace analysis.")
            else:
                selected_driver_speed_adv = st.selectbox(
                    "Select Driver for Speed Trace",
                    available_drivers,
                    index=0,
                    key="adv_speed_select_driver" 
                )
                try:
                    driver_laps_speed_adv = session.laps.pick_drivers(selected_driver_speed_adv)
                    if not driver_laps_speed_adv.empty and 'LapNumber' in driver_laps_speed_adv.columns:
                        lap_numbers_speed_adv = driver_laps_speed_adv['LapNumber'].astype(int).unique().tolist()
                        if lap_numbers_speed_adv:
                            selected_lap_speed_adv = st.selectbox(
                                "Select Lap Number for Speed Trace",
                                lap_numbers_speed_adv,
                                index=len(lap_numbers_speed_adv) // 2,
                                key="adv_speed_select_lap" 
                            )
                            fig_speed_trace_adv = plot_speed_trace_with_corners(session, selected_driver_speed_adv, selected_lap_speed_adv)
                            opt.display_figure_with_cleanup(fig_speed_trace_adv)
                        else:
                            st.info(f"No laps with data found for {selected_driver_speed_adv}.")
                    else:
                        st.info(f"No lap data available for {selected_driver_speed_adv} for speed trace analysis.")
                except Exception as e_adv_speed:
                    st.error(f"Error generating speed trace with corners: {e_adv_speed}")

        with advanced_sub_tabs[3]:
            st.markdown("### Track Map with Numbered Corners")
            try: 
                fig_track_map_adv = plot_track_map_with_corners(session) 
                opt.display_figure_with_cleanup(fig_track_map_adv)
            except Exception as e_adv_trackmap:
                st.error(f"Error generating track map: {e_adv_trackmap}")
            
            if selected_session_type == 'Qualifying': 
                st.markdown("### Qualifying Results Overview")
                try:
                    if not laps_data_available: 
                         st.warning("Lap data is not available for qualifying results overview.")
                    else:
                        fig_quali_adv = plot_qualifying_results(session)
                        opt.display_figure_with_cleanup(fig_quali_adv)
                except Exception as e_adv_quali:
                    st.error(f"Error generating qualifying results overview: {e_adv_quali}")
        
        with advanced_sub_tabs[4]:
            st.markdown("### Top Speed Heatmap Analysis")
            st.markdown("This visualization shows a color-coded heatmap of top speeds across the track. Redder areas indicate higher speeds.") # Original markdown
            if not laps_data_available:
                st.warning("Lap data is not available for this visualization.")
            else:
                driver_filter_heatmap = st.checkbox("Filter by specific driver", value=False, key="adv_heatmap_filter_driver") 
                selected_driver_adv_heatmap = None
                selected_lap_adv_heatmap = None 

                if driver_filter_heatmap:
                    if not available_drivers:
                        st.warning("No drivers available to select.")
                    else:
                        selected_driver_adv_heatmap = st.selectbox(
                            "Select Driver for Speed Heatmap",
                            available_drivers,
                            index=0,
                            key="adv_heatmap_select_driver" 
                        )
                        if selected_driver_adv_heatmap: 
                            lap_filter_heatmap = st.checkbox("Filter by specific lap", value=False, key="adv_heatmap_filter_lap") 
                            if lap_filter_heatmap:
                                try:
                                    driver_laps_heatmap = session.laps.pick_drivers(selected_driver_adv_heatmap)
                                    if not driver_laps_heatmap.empty and 'LapNumber' in driver_laps_heatmap.columns:
                                        lap_numbers_heatmap = driver_laps_heatmap['LapNumber'].astype(int).unique().tolist()
                                        if lap_numbers_heatmap:
                                            selected_lap_adv_heatmap = st.selectbox(
                                                "Select Lap Number for Heatmap",
                                                lap_numbers_heatmap,
                                                index=len(lap_numbers_heatmap) // 2,
                                                key="adv_heatmap_select_lap" 
                                            )
                                        else:
                                            st.info(f"No laps found for driver {selected_driver_adv_heatmap} to filter by lap.")
                                    else:
                                        st.info(f"No lap data for driver {selected_driver_adv_heatmap} to filter by lap.")
                                except Exception as e_lap_filter:
                                    st.error(f"Error preparing lap filter for heatmap: {e_lap_filter}")
                try:
                    speed_heatmap_fig = plot_top_speed_heatmap(
                        session, 
                        lap_number=selected_lap_adv_heatmap, 
                        driver=selected_driver_adv_heatmap 
                    )
                    opt.display_figure_with_cleanup(speed_heatmap_fig)
                    st.markdown("""
            #### How to interpret this visualization:
            - **Color Scale**: From blue/green (lower speeds) to yellow/red (higher speeds)
            - **Track Layout**: Black line shows the track shape
            - **Red Dot**: Indicates the start/finish line
            - This visualization compiles data from all laps (or filtered laps) to show where drivers reach their maximum speeds
            """) # Original markdown
                except Exception as e_adv_heatmap:
                    st.error(f"Error generating top speed heatmap: {e_adv_heatmap}")

# Footer
st.markdown("---")
st.markdown("Data provided by [FastF1](https://theoehrly.github.io/Fast-F1/) Python package")

# Final cleanup of all matplotlib resources
st.sidebar.markdown("---")
if st.sidebar.checkbox("Debug Mode", value=False):
    if st.sidebar.button("Force Memory Cleanup"):
        opt.close_all_figures()
        st.sidebar.success("Memory cleanup completed")

# Always clean up at the end
opt.close_all_figures()
