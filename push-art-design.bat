@echo off
rem Commits and pushes Art and Design: the teaching guide, its ECZ theory and practical styles, five art
rem figures, the paper check for Art, and five syllabus-reader fixes. Also includes the earlier rounds if not yet pushed.
rem See ADDITIONAL_MATHS_HISTORY_AGRIC_STUDY.md. No new packages to install. Output: push-art-design.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-art-design.log"
set "BRANCH=mnakwebwa-contribution"
echo Push art and design  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving Art and Design to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
echo ==== type check (ai-server)>>"%LOG%"
pushd ai-server
call npm run typecheck>>"%LOG%" 2>&1
set "TSERR=%ERRORLEVEL%"
popd
if not "%TSERR%"=="0" goto :typefailed
git add -- ai-server/src client/components/ai/figures public/geo/history-places.json ADDITIONAL_MATHS_HISTORY_AGRIC_STUDY.md SYLLABUS_READER.md push-maths-history-agric.bat push-agric-diagrams-checks.bat push-art-design.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI tools: Art and Design guide, ECZ theory and practical styles, art figures and reader fixes" -m "artDesignGuide.ts: an entry for each of the 125 sub-topics of the 2024 syllabus, from the syllabus, the Form 1 teaching modules and 13 ECZ papers 2016-2025. eczStyle.ts: Art and Design was using the Computer Studies style; it now has Paper 1 (short answers, picture study, structured) and Paper 2 (one subject from five, marked by a criteria grid). scenes/art.ts: picture-study landscape, perspective, shading, colour wheel, loom, pattern repeats. studyCheck.ts: picture study and practical checks." -m "SyllabusParser.ts: competences numbered under the previous sub-topic, a sub-topic code printed twice, watermark lettering and page numbers, words always printed broken, and a split header are read correctly (Art and Design, Civic Education, Food and Nutrition, Hospitality). 11 new tests." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p7NWBtQag5gWsG5Njc" >>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git push origin %BRANCH% >>"%LOG%" 2>&1
if errorlevel 1 goto :pushfailed
echo ALL DONE>>"%LOG%"
echo  Done. Pushed to %BRANCH%.
goto :end
:wrongbranch
echo  STOPPED: you are on branch %CUR%, not %BRANCH%. Nothing was changed.
goto :end
:typefailed
echo  STOPPED: the AI server code has a type error. Nothing was committed. See push-art-design.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-art-design.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
