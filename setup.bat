@echo off
echo ========================================
echo   Stock Control - Setup
echo ========================================
echo.

echo [1/4] Iniciando PostgreSQL...
docker-compose up -d
timeout /t 5 /nobreak >nul

echo [2/4] Instalando dependencias del backend...
cd backend
python -m venv venv
call venv\Scripts\activate
pip install -r requirements.txt

echo [3/4] Creando tablas en la base de datos...
python -c "from app.database import engine; from app.models import Base; Base.metadata.create_all(bind=engine)"

echo [4/4] Instalando dependencias del frontend...
cd ..\frontend
npm install

echo.
echo ========================================
echo   ¡Listo! Para iniciar el sistema:
echo ========================================
echo.
echo   Backend:  cd backend ^& python -m uvicorn app.main:app --reload
echo   Frontend: cd frontend ^& npm run dev
echo.
echo   PgAdmin: http://localhost:5050
echo   API Docs: http://localhost:8000/docs
echo.
pause
