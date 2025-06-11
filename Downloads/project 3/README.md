# F1 Telemetry Dashboard

A full-stack Formula 1 telemetry and race data visualization application built with modern web technologies.

## 🏎️ Features

### Frontend (React + TypeScript)
- **Live Race Timing**: Real-time lap times, sector splits, and position updates
- **Telemetry Analysis**: Interactive charts for speed, throttle, brake, and RPM data
- **Driver Standings**: Championship points, wins, and podium statistics
- **Responsive Design**: Optimized for desktop, tablet, and mobile devices
- **Modern UI**: F1-inspired design with smooth animations and transitions

### Backend (Python + FastAPI)
- **FastF1 Integration**: Official F1 data API for telemetry and session data
- **Real-time Processing**: Efficient data caching and streaming
- **RESTful API**: Clean endpoints for frontend data consumption
- **Database Storage**: SQLite for local development, PostgreSQL for production

## 🚀 Quick Start

### Frontend Development
```bash
npm install
npm run dev
```

### Backend Setup (Local)
```bash
# Install Python dependencies
pip install fastapi fastf1 uvicorn pandas numpy

# Run the backend server
cd backend
python main.py
```

## 📁 Project Structure

```
f1-telemetry-dashboard/
├── src/
│   ├── components/          # React components
│   │   ├── Header.tsx       # Navigation header
│   │   ├── LiveTiming.tsx   # Live race timing
│   │   ├── TelemetryView.tsx # Telemetry charts
│   │   ├── Standings.tsx    # Driver standings
│   │   └── Settings.tsx     # Configuration panel
│   ├── data/
│   │   └── mockData.ts      # Mock data for development
│   ├── types/
│   │   └── f1.ts           # TypeScript interfaces
│   └── App.tsx             # Main application
├── backend/                # Python FastAPI backend
│   ├── main.py            # FastAPI application
│   ├── models/            # Database models
│   ├── routes/            # API endpoints
│   └── services/          # Business logic
├── docker-compose.yml     # Container orchestration
├── Dockerfile            # Multi-stage build
└── README.md
```

## 🛠️ Technology Stack

### Frontend
- **React 18** with TypeScript
- **Tailwind CSS** for styling
- **Recharts** for data visualization
- **Lucide React** for icons
- **Vite** for build tooling

### Backend
- **FastAPI** for API framework
- **FastF1** for F1 data access
- **SQLite/PostgreSQL** for data storage
- **Pydantic** for data validation
- **Uvicorn** for ASGI server

### DevOps
- **Docker** for containerization
- **Docker Compose** for local development
- **Jest** for frontend testing
- **Pytest** for backend testing

## 🔧 Configuration

### Environment Variables
Create a `.env` file in the project root:

```env
# Backend Configuration
FASTAPI_HOST=0.0.0.0
FASTAPI_PORT=8000
DATABASE_URL=sqlite:///./f1_data.db

# F1 API Configuration
F1_API_CACHE_DIR=./cache
F1_API_TIMEOUT=30

# Frontend Configuration
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000/ws
```

### API Endpoints

```
GET /api/sessions           # Available F1 sessions
GET /api/sessions/{id}/timing # Live timing data
GET /api/sessions/{id}/telemetry # Telemetry data
GET /api/drivers           # Driver information
GET /api/standings         # Championship standings
WebSocket /ws              # Real-time updates
```

## 🐳 Docker Deployment

### Development
```bash
docker-compose up --build
```

### Production
```bash
# Build and run
docker build -t f1-dashboard .
docker run -p 3000:3000 -p 8000:8000 f1-dashboard
```

## 🧪 Testing

### Frontend Tests
```bash
npm run test
```

### Backend Tests
```bash
pytest backend/tests/
```

## 📊 Data Sources

- **FastF1**: Official F1 telemetry and timing data
- **Ergast API**: Historical F1 data (fallback)
- **Mock Data**: Development and demonstration

## 🚀 Deployment Options

### Free Hosting Platforms
- **Render.com**: Full-stack deployment
- **Railway.app**: Container deployment
- **Fly.io**: Global edge deployment
- **Netlify**: Frontend static hosting
- **Heroku**: Backend API hosting

### Deployment Steps
1. Fork this repository
2. Connect to your chosen platform
3. Set environment variables
4. Deploy with automatic builds

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🏁 Acknowledgments

- **Formula 1**: For the amazing sport and data
- **FastF1**: For the excellent Python library
- **F1 Community**: For inspiration and feedback

---

**Note**: This application uses mock data by default. To access real F1 telemetry data, you'll need to set up the Python backend with FastF1 integration.