@echo off
rem Runs a full update (collect + static data + analysis). Used by the scheduled task.
cd /d "%~dp0"
call npm run update >> data\update.log 2>&1
