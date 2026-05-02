@echo off
echo Starting NourishShare servers...

REM Start backend server
start "Backend Server" cmd /k "cd /d d:\dti\backend && npm start"

REM Wait a moment for backend to initialize
timeout /t 3 /nobreak > nul

REM Start frontend server
start "Frontend Server" cmd /k "cd /d d:\dti\frontend && npm run dev"

echo Both servers are starting...
echo Backend: http://localhost:5000 (or configured port)
echo Frontend: http://localhost:5173 (or next available port)
pause