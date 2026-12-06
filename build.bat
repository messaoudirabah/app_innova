@echo off
setlocal
cd /d "%~dp0"

echo ========================================================
echo   INNOVA SYSTEME - Build APK (Android) + EXE (Windows)
echo ========================================================
echo.

if not defined ANDROID_HOME set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if not defined ANDROID_SDK_ROOT set "ANDROID_SDK_ROOT=%ANDROID_HOME%"

echo [1/4] Compilation Production Frontend (Vite)...
cd /d "%~dp0frontend"
call npm run build
if errorlevel 1 (
    echo [ERREUR] Echec de la compilation frontend.
    pause
    exit /b 1
)

echo.
echo [2/4] Synchronisation Capacitor Android...
call npx cap sync android
if errorlevel 1 (
    echo [ERREUR] Echec de la synchronisation Capacitor Android.
    pause
    exit /b 1
)

echo.
echo [3/4] Generation de l'APK Android (Gradle)...
cd /d "%~dp0frontend\android"
if not exist "local.properties" (
    echo sdk.dir=%LOCALAPPDATA:\=\\%\\Android\\Sdk> local.properties
)
if exist "%~dp0frontend\android\app\build\outputs\apk\debug\app-debug.apk" (
    del /f /q "%~dp0frontend\android\app\build\outputs\apk\debug\app-debug.apk"
)
call gradlew.bat assembleDebug --rerun-tasks
if errorlevel 1 (
    echo [ERREUR] Echec de la generation de l'APK.
    pause
    exit /b 1
)
copy /y "%~dp0frontend\android\app\build\outputs\apk\debug\app-debug.apk" "%~dp0innova-systeme.apk"
if errorlevel 1 (
    echo [ERREUR] Impossible de copier l'APK vers %~dp0innova-systeme.apk
    pause
    exit /b 1
)

echo.
echo [4/4] Generation de l'executable Windows (.exe)...
cd /d "%~dp0"
call npm run electron:build
if errorlevel 1 (
    echo [ERREUR] Echec de la generation de l'executable Windows.
    pause
    exit /b 1
)

echo.
echo ========================================================
echo   BUILD TERMINE AVEC SUCCES !
echo   - APK Android : %~dp0innova-systeme.apk
echo   - EXE Windows : %~dp0dist-desktop\INNOVA SYSTEME 1.0.0.exe
echo ========================================================
pause
