@echo off
rem Commits and pushes the AI Tools fixes: no blank scheme cells when a syllabus map has gaps (with a
rem notice to re-read the map), no jump to a white screen when ticking a topic, and the phone layout
rem (320 px and up). See AI_TOOLS_MOBILE_AND_BLANKS.md. No new packages to install.
rem Output: push-ai-mobile-blanks.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-ai-mobile-blanks.log"
set "BRANCH=mnakwebwa-contribution"
echo Push AI tools mobile and blanks  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the AI Tools fixes to GitHub...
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
git add -- ai-server/src/services/generation/syllabusContext.ts ai-server/src/services/generation/prompts.ts ai-server/src/services/generation/GenerationService.ts ai-server/src/services/generation/carryOver.spec.ts client/components/DashboardLayout.tsx client/components/ai/CurriculumFields.tsx client/components/ai/LessonImport.tsx client/components/ai/GenerationStage.tsx client/components/ai/DocumentPaper.tsx client/pages/teacher/ai/AiFeature.tsx client/pages/teacher/ai/EFile.tsx client/pages/teacher/ai/AiTools.tsx AI_TOOLS_MOBILE_AND_BLANKS.md push-ai-mobile-blanks.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI tools: no blank scheme cells, no white-screen jump, phone layout" -m "Schemes: a syllabus map with gaps (Mathematics Form 3, read before the 25 Nov reader) is named in the prompt so the AI writes those cells from the curriculum documents; teaching weeks may not leave columns blank; the teacher is told to have the map read again." -m "Ticking a topic scrolled the page to a white screen: hidden sr-only checkboxes were positioned against the page. The app frame and main panel are now positioned, so nothing can sit outside the scrolling panel." -m "Phones: the generator grid has a screen-sized column (it grew to 648 px at 320); progress steps, test sections, steppers and the carry-over controls fit 320 px. Checked at 320, 360, 390, 768 and 1280 px." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p3ZkFPPC6Gvy9PSymg" >>"%LOG%" 2>&1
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
echo  STOPPED: the AI server code has a type error. Nothing was committed. See push-ai-mobile-blanks.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-ai-mobile-blanks.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
