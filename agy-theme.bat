@echo off
chcp 65001 >nul
setlocal EnableExtensions
cd /d "%~dp0"

if /i "%~1"=="--install" goto :cli_install
if /i "%~1"=="-NoStartup" goto :cli_install_nostartup
if /i "%~1"=="--start" goto :cli_start
if /i "%~1"=="--stop" goto :cli_stop
if /i "%~1"=="--build" goto :cli_build
if /i "%~1"=="--doctor" goto :cli_doctor
if /i "%~1"=="--uninstall" goto :cli_uninstall
if /i "%~1"=="--help" goto :cli_help
if /i "%~1"=="-h" goto :cli_help
if not "%~1"=="" (
    echo [Antigravity Custom Theme] Tùy chọn không hợp lệ: %~1
    goto :cli_help
)

:menu
cls
echo ============================================================
echo   Antigravity Custom Theme (slim) - Trình khởi chạy
echo ============================================================
echo.
echo   [1] Cài đặt / sửa chữa (vá shortcut + chạy daemon)
echo   [2] Bật daemon
echo   [3] Tắt daemon
echo   [4] Kiểm tra sức khỏe (doctor)
echo   [5] Gỡ cài đặt hoàn toàn
echo   [0] Thoát
echo.
set "choice="
set /p "choice=Chọn chức năng [0-5]: "
if "%choice%"=="1" goto :do_install
if "%choice%"=="2" goto :do_start
if "%choice%"=="3" goto :do_stop
if "%choice%"=="4" goto :do_doctor
if "%choice%"=="5" goto :do_uninstall
if "%choice%"=="0" goto :end
echo Lựa chọn không hợp lệ. Vui lòng nhập 0-5.
timeout /t 2 /nobreak >nul
goto :menu

:do_install
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\install-win.ps1"
echo.
pause
goto :menu

:do_start
call :start_daemon
echo.
pause
goto :menu

:do_stop
call :stop_daemon
echo.
pause
goto :menu

:do_doctor
node "%~dp0scripts\doctor.js"
echo.
pause
goto :menu

:do_uninstall
node "%~dp0scripts\uninstall.js"
echo.
pause
goto :menu

:start_daemon
if not exist "%~dp0dist\theme_payload.js" (
    echo [Antigravity Custom Theme] Đang build payload...
    node "%~dp0scripts\build_payload.mjs" || exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -Command "$pidFile='%~dp0daemon.pid'; if (Test-Path $pidFile) { $old=[int](Get-Content $pidFile -First 1); $cmd=(Get-CimInstance Win32_Process -Filter \"ProcessId=$old\" -ErrorAction SilentlyContinue).CommandLine; if ($cmd -like '*theme_daemon.js*') { Write-Host \"[Antigravity Custom Theme] Daemon đang chạy (PID $old).\"; exit 0 } }; if (Test-Path '%~dp0silent-start.vbs') { Start-Process wscript.exe -ArgumentList ('\"' + '%~dp0silent-start.vbs' + '\"') -WorkingDirectory '%~dp0' } else { $node=(Get-Command node).Source; Start-Process $node -ArgumentList ('\"' + '%~dp0daemon\theme_daemon.js' + '\"') -WorkingDirectory '%~dp0' -WindowStyle Hidden }; Write-Host '[Antigravity Custom Theme] Đã bật daemon.'"
exit /b %ERRORLEVEL%

:stop_daemon
powershell -NoProfile -ExecutionPolicy Bypass -Command "$pidFile='%~dp0daemon.pid'; if (-not (Test-Path $pidFile)) { Write-Host '[Antigravity Custom Theme] Daemon chưa chạy.'; exit 0 }; $old=[int](Get-Content $pidFile -First 1); $cmd=(Get-CimInstance Win32_Process -Filter \"ProcessId=$old\" -ErrorAction SilentlyContinue).CommandLine; if ($cmd -like '*theme_daemon.js*') { Stop-Process -Id $old -Force; Remove-Item $pidFile -Force -ErrorAction SilentlyContinue; Write-Host \"[Antigravity Custom Theme] Đã tắt daemon (PID $old).\" } else { Write-Host '[Antigravity Custom Theme] daemon.pid không trỏ tới daemon theme; không tắt tiến trình nào.' }"
exit /b %ERRORLEVEL%

:cli_install
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\install-win.ps1" %*
exit /b %ERRORLEVEL%

:cli_start
call :start_daemon
exit /b %ERRORLEVEL%

:cli_stop
call :stop_daemon
exit /b %ERRORLEVEL%

:cli_build
node "%~dp0scripts\build_payload.mjs"
exit /b %ERRORLEVEL%

:cli_doctor
node "%~dp0scripts\doctor.js" %*
exit /b %ERRORLEVEL%

:cli_uninstall
node "%~dp0scripts\uninstall.js"
exit /b %ERRORLEVEL%

:cli_help
echo Cách dùng: agy-theme.bat [--install ^| --start ^| --stop ^| --build ^| --doctor ^| --uninstall]
echo Chạy không kèm tham số để mở menu tương tác.
exit /b 0

:end
endlocal
exit /b 0
