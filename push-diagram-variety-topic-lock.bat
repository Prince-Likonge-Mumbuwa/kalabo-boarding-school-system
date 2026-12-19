@echo off
rem Commits and pushes Diagram variety and Topic lock for the AI assessment generator. See DIAGRAM_VARIETY_AND_TOPIC_LOCK.md.
rem 1) Textbook diagrams ("scenes") now change from test to test (mirror image, letter positions) and can show the question's own values.
rem 2) Tests stay on the selected topics: a topic lock in the prompt, and a server check that replaces off-topic questions.
rem No new packages. No Firestore rules change. AFTER PUSHING: restart the AI server.
rem Output: push-diagram-variety-topic-lock.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-diagram-variety-topic-lock.log"
set "BRANCH=mnakwebwa-contribution"
echo Push diagram variety and topic lock  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving diagram variety and topic lock to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git add -- client/components/ai/figures/spec.ts client/components/ai/figures/render/scene.ts client/components/ai/figures/render/scenes/kit.ts client/components/ai/figures/render/scenes/water.ts client/components/ai/figures/render/sceneVariety.spec.ts ai-server/src/services/figures/spec.ts ai-server/src/services/figures/check.ts ai-server/src/services/figures/process.ts ai-server/src/services/figures/sceneViews.spec.ts ai-server/src/services/generation/figures.ts ai-server/src/services/generation/prompts.ts ai-server/src/services/generation/topicCheck.ts ai-server/src/services/generation/topicCheck.spec.ts ai-server/src/config/env.ts ai-server/src/routes/teacher.ts DIAGRAM_VARIETY_AND_TOPIC_LOCK.md push-diagram-variety-topic-lock.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "AI assessments: diagrams vary from test to test; questions stay on the selected topics" -m "Scenes take a view picked by the AI server for each new test (mirror image where left and right mean nothing, letter positions, natural shapes), shared by a question and its marking key and saved with the document; older documents draw as before. Scenes also take values: the question's own numbers written beside a part. Tests end with a TOPIC LOCK; after the marks check the light model lists questions outside the selected topics and only those are rewritten with the same number, marks and kind (topicCheck.ts). TOPIC_CHECK=off turns the check off." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git push origin %BRANCH% >>"%LOG%" 2>&1
if errorlevel 1 goto :pushfailed
echo ALL DONE>>"%LOG%"
echo  Done. Pushed to %BRANCH%.
echo  NEXT: restart the AI server (ai-server\restart-ai-server.bat) so it loads the topic check.
goto :end
:wrongbranch
echo  STOPPED: you are on branch %CUR%, not %BRANCH%. Nothing was changed.
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-diagram-variety-topic-lock.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
