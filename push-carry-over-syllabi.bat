@echo off
rem Commits and pushes: the 2013 Grade 10-12 syllabus reader (Home Economics, and any other
rem THEME / TOPIC / SPECIFIC OUTCOMES / KNOWLEDGE / SKILLS / VALUES syllabus), the Food and Nutrition
rem sub-topic 3.1.2 fix, carry-over topics from earlier Forms / Grades in AI Tools, and the AI Tools
rem white-space fix. See CARRY_OVER_AND_2013_SYLLABI.md. No new packages to install.
rem Output: push-carry-over-syllabi.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-carry-over-syllabi.log"
set "BRANCH=mnakwebwa-contribution"
echo Push carry-over and 2013 syllabi  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving carry-over topics, the Grade 10-12 syllabus reader and the AI Tools fix to GitHub...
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
git add -- ai-server/src/services/curriculum/OutcomeSyllabusParser.ts ai-server/src/services/curriculum/SyllabusParser.ts ai-server/src/services/curriculum/CurriculumMapService.ts ai-server/src/services/curriculum/TeachingModuleService.ts ai-server/src/services/generation/syllabusContext.ts ai-server/src/services/generation/carryOver.spec.ts ai-server/src/routes/superadmin.ts ai-server/src/services/rag/subjectGroups.ts client/components/ai/CurriculumFields.tsx client/components/ai/followWriting.ts client/types/ai.ts client/pages/teacher/ai/AiFeature.tsx SYLLABUS_READER.md CARRY_OVER_AND_2013_SYLLABI.md push-carry-over-syllabi.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI tools: carry-over topics, 2013 Grade 10-12 syllabi, no white gap while writing" -m "OutcomeSyllabusParser.ts reads the 2013 outcomes-based syllabi (THEME / TOPIC / SPECIFIC OUTCOMES / KNOWLEDGE / SKILLS / VALUES). Home Economics 10-12 now reads (0 -> 99 Home Management outcomes; the subject label picks Home Management, Food and Nutrition or Fashion and Fabrics). Misprinted codes are mended with a warning. Only used when no competence table is found: the other syllabi read exactly as before." -m "SyllabusParser.ts: a sub-topic printed with its competence's number (Food and Nutrition 3.1.2.1 Food Hygiene, Hospitality 2.3.2.1) is read as the sub-topic." -m "Grades map to topics (formOf: Grade 11 -> 11.x). Map save keeps knowledge, skills and values and allows Grades up to 12." -m "Carry-over: the curriculum for a class also returns earlier Forms' / Grades' topics. Schemes of work, tests, lesson plans and notes can use them; they are marked CARRIED OVER in the prompt and planned first in a scheme." -m "followWriting.ts: no more 45vh blank space under the document while it is written." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p3ZkFPPC6Gvy9PSymg" >>"%LOG%" 2>&1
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
echo  STOPPED: the AI server code has a type error. Nothing was committed. See push-carry-over-syllabi.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-carry-over-syllabi.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
