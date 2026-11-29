@echo off
rem Commits and pushes the English and Literature paper check: every test is measured by the server,
rem verified by an independent AI reading, repaired and checked again. See ENGLISH_LITERATURE_STUDY.md.
rem Also includes the English and Literature guides if they were not pushed yet.
rem No new packages to install. Output: push-language-check.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-language-check.log"
set "BRANCH=mnakwebwa-contribution"
echo Push language check  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the English and Literature paper check to GitHub...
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
git add -- client/components/ai/figures ai-server/src ENGLISH_LITERATURE_STUDY.md push-language-check.bat push-english-literature.bat DESIGN_TECH_DIAGRAMS.md push-dt-diagrams-2.bat FOOD_HOSPITALITY_DIAGRAMS.md push-food-hospitality-diagrams.bat push-dt-diagrams.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI tools: check every English and Literature test before the teacher sees it" -m "languageCheck.ts: the server measures passages (length, numbered paragraphs, references, quotations), multiple choice (four options, one key letter, letters spread), transformations (key starts with the given opening words, one sentence, not sentence A), summaries (word limit, opening words, content points), directed writing notes, and Literature quotations and set-text extracts; an independent AI reading verifies that each sentence B means the same as A and that each multiple-choice question has exactly one right answer; problems are repaired and checked again, up to two rounds, and anything left is told to the teacher." -m "eczStyle.ts: the paper and key layout the check reads, and a marking-key format for English and Literature. 16 new tests." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p7NWBtQag5gWsG5Njc" >>"%LOG%" 2>&1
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
echo  STOPPED: the AI server code has a type error. Nothing was committed. See push-language-check.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-language-check.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
