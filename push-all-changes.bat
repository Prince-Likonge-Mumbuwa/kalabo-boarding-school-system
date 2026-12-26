@echo off
rem push-all-changes.bat - commits and pushes ALL the assessment-tool changes from every round in one go:
rem   1 diagram variety + topic lock   2 examiner figures (circle kits, letters)   3 Biology round 2
rem   4 Geography map extracts         5 Mathematics kits                         6 vectors kit
rem   7 Biology round 3                8 Geography map work 2 (land use, area, cross-sections)
rem   9 Physics and Chemistry kits     10 answers-given-away check            11 Biology round 4
rem   12 Physics drawing fixes
rem and the school-system changes (see BOARDING_AND_REPEATERS.md and BOARDING_CARE.md):
rem   13 learners to repeat + the repeat consultation with parents (after Term 3 is published; Year Transition waits for it)
rem   14 boarding: hostels, boarder / day scholar at admission, automatic hostel
rem   15 boarding care: hostel tutors, Boarding Master and Assistant, bed checks, sick bay, exeats, welfare notes, guardian SMS
rem Safe to run even if you already ran some of the single push files: it only commits what is still new.
rem Refuses to commit .env or ai-server/storage files. No new packages.
rem AFTER PUSHING: 1) deploy-firestore-rules.bat  2) deploy-sms-and-portal.bat  3) restart the AI server (ai-server\restart-ai-server.bat).
rem Output: push-all-changes.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-all-changes.log"
set "BRANCH=mnakwebwa-contribution"
set /a ADDED=0
set /a MISSING=0
echo Push all changes  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving all the changes (assessment tool, repeaters, boarding) to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :mergefailed

call :add "BIOLOGY_DIAGRAMS_ROUND2.md"
call :add "BIOLOGY_DIAGRAMS_ROUND3.md"
call :add "DIAGRAM_VARIETY_AND_TOPIC_LOCK.md"
call :add "EXAMINER_FIGURES.md"
call :add "GEOGRAPHY_MAP_EXTRACTS.md"
call :add "MATHEMATICS_KITS.md"
call :add "VECTORS_KIT.md"
call :add "ai-server/src/config/env.ts"
call :add "ai-server/src/routes/teacher.ts"
call :add "ai-server/src/services/figures/check.ts"
call :add "ai-server/src/services/figures/checkMaths.ts"
call :add "ai-server/src/services/figures/letters.spec.ts"
call :add "ai-server/src/services/figures/letters.ts"
call :add "ai-server/src/services/figures/process.ts"
call :add "ai-server/src/services/figures/sceneCatalog.ts"
call :add "ai-server/src/services/figures/sceneViews.spec.ts"
call :add "ai-server/src/services/figures/spec.ts"
call :add "ai-server/src/services/figures/topo.spec.ts"
call :add "ai-server/src/services/figures/topoMath.ts"
call :add "ai-server/src/services/generation/figures.ts"
call :add "ai-server/src/services/generation/geographyGuide.ts"
call :add "ai-server/src/services/generation/prompts.ts"
call :add "ai-server/src/services/generation/topicCheck.spec.ts"
call :add "ai-server/src/services/generation/topicCheck.ts"
call :add "ai-server/src/services/generation/variety.spec.ts"
call :add "ai-server/src/services/generation/variety.ts"
call :add "client/components/ai/figures/render/geometry.ts"
call :add "client/components/ai/figures/render/index.ts"
call :add "client/components/ai/figures/render/scene.ts"
call :add "client/components/ai/figures/render/sceneVariety.spec.ts"
call :add "client/components/ai/figures/render/scenes/cells.ts"
call :add "client/components/ai/figures/render/scenes/fungi.ts"
call :add "client/components/ai/figures/render/scenes/human1.ts"
call :add "client/components/ai/figures/render/scenes/human2.ts"
call :add "client/components/ai/figures/render/scenes/kit.ts"
call :add "client/components/ai/figures/render/scenes/plants.ts"
call :add "client/components/ai/figures/render/scenes/practicals.ts"
call :add "client/components/ai/figures/render/scenes/skeleton.ts"
call :add "client/components/ai/figures/render/scenes/water.ts"
call :add "client/components/ai/figures/render/topo.spec.ts"
call :add "client/components/ai/figures/render/topo.ts"
call :add "client/components/ai/figures/sceneCatalog.ts"
call :add "client/components/ai/figures/spec.ts"
call :add "client/components/ai/figures/topoMath.ts"
call :add "push-biology-diagrams-2.bat"
call :add "push-biology-diagrams-3.bat"
call :add "push-diagram-variety-topic-lock.bat"
call :add "push-examiner-figures.bat"
call :add "push-map-extracts.bat"
call :add "push-maths-kits.bat"
call :add "push-vectors-kit.bat"
call :add "GEOGRAPHY_MAP_WORK_2.md"
call :add "push-map-work-2.bat"
call :add "ai-server/src/services/generation/scienceKits.ts"
call :add "ai-server/src/services/generation/scienceKits.spec.ts"
call :add "SCIENCE_KITS.md"
call :add "push-science-kits.bat"
call :add "ai-server/src/services/figures/giveaways.ts"
call :add "ai-server/src/services/figures/giveaways.spec.ts"
call :add "GIVEAWAY_CHECK.md"
call :add "push-giveaway-check.bat"
call :add "client/components/ai/figures/render/scenes/biokit.ts"
call :add "BIOLOGY_DIAGRAMS_ROUND4.md"
call :add "push-biology-diagrams-4.bat"
call :add "client/components/ai/figures/render/circuit.ts"
call :add "client/components/ai/figures/render/machine.ts"
call :add "PHYSICS_CHEMISTRY_DRAWINGS.md"
call :add "push-physics-drawings.bat"
call :add "ai-server/src/services/generation/civicRound.spec.ts"
call :add "ai-server/src/services/generation/figureBank/humanities.ts"
call :add "ai-server/src/services/generation/marksCheck.ts"
call :add "ai-server/src/services/generation/keyTasks.ts"
call :add "ai-server/src/services/generation/civicEducationGuide.ts"
call :add "CIVIC_EDUCATION.md"
call :add "push-civic-education-2.bat"
call :add "PUSH_ALL_CHANGES.md"
call :add "push-all-changes.bat"

rem ---- School system: repeaters and the repeat consultation, boarding, boarding care ----
rem The old "Tell parents" box in Year Transition was replaced by the Repeat Consultation page.
if exist "client\components\repeat\RepeatNoticesPanel.tsx" del "client\components\repeat\RepeatNoticesPanel.tsx"
call :add "client/services/repeatFlags.ts"
call :add "client/services/repeatFlags.spec.ts"
call :add "client/services/repeatFlagsLoader.ts"
call :add "client/pages/admin/YearTransition.tsx"
call :add "client/services/boardingPlan.ts"
call :add "client/services/boardingPlan.spec.ts"
call :add "client/services/hostelService.ts"
call :add "client/components/boarding/BoardingWorkspace.tsx"
call :add "client/components/boarding/ClassBoardingList.tsx"
call :add "client/components/boarding/ClassBoardingList.spec.tsx"
call :add "client/services/admissionsService.ts"
call :add "client/services/admissionsService.spec.ts"
call :add "client/services/admissionsPlan.ts"
call :add "client/services/admissionsPlan.spec.ts"
call :add "client/types/admissions.ts"
call :add "client/components/admissions/AdmissionsWorkspace.tsx"
call :add "client/components/admissions/AdmissionsWorkspace.spec.tsx"
call :add "client/components/admissions/admissionSlip.ts"
call :add "client/pages/admin/workspaces/AdmissionsClasses.tsx"
call :add "client/pages/admin/workspaces/workspaces.spec.tsx"
call :add "client/routes/adminWorkspaceRoutes.tsx"
call :add "client/pages/teacher/MyClass.tsx"
call :add "client/pages/AdminDashboard.tsx"
call :add "client/services/nerveCentre.ts"
call :add "client/services/nerveCentreLoader.ts"
call :add "client/services/boardingCare.ts"
call :add "client/services/boardingCare.spec.ts"
call :add "client/services/boardingCareService.ts"
call :add "client/services/boardingCareService.spec.ts"
call :add "client/hooks/useBoardingAccess.ts"
call :add "client/pages/teacher/MyHostel.tsx"
call :add "client/components/boarding/HostelCare.tsx"
call :add "client/components/boarding/HostelCare.spec.tsx"
call :add "client/components/boarding/BoardingOverview.tsx"
call :add "client/components/boarding/ReferralsPanel.tsx"
call :add "client/components/admissions/TeacherRolesSection.tsx"
call :add "client/components/DashboardLayout.tsx"
call :add "client/components/DashboardLayout.spec.tsx"
call :add "client/App.tsx"
call :add "client/components/guidance/GuidanceWorkspace.tsx"
call :add "client/components/guidance/GuidanceWorkspace.spec.tsx"
call :add "sms-functions/functions/package.json"
call :add "sms-functions/functions/src/http/sendAnnouncement.js"
call :add "sms-functions/functions/src/lib/requireSmsSender.js"
call :add "sms-functions/functions/src/lib/requireSmsSender.selftest.js"
call :add "client/services/repeatNotice.ts"
call :add "client/services/repeatNotice.spec.ts"
call :add "client/services/repeatNoticeService.ts"
call :add "client/components/repeat/RepeatConsultationWorkspace.tsx"
call :add "client/pages/admin/RepeatConsultation.tsx"
call :add "client/pages/admin/RepeatConsultation.spec.tsx"
call :add "client/components/results/PublishResultsPanel.tsx"
call :add "client/components/repeat/repeatReport.ts"
call :add "client/components/repeat/repeatReport.spec.ts"
call :add "client/components/repeat/PortalRepeatNotices.tsx"
call :add "client/components/repeat/PortalRepeatNotices.spec.tsx"
call :add "client/pages/admin/YearTransition.spec.tsx"
call :add "client/services/portalDirect.ts"
call :add "client/services/portalApi.ts"
call :add "client/pages/ParentPortal.tsx"
call :add "sms-functions/functions/src/portal/portal.js"
call :add "sms-functions/functions/src/portal/portalCore.cjs"
call :add "sms-functions/portal/portal.spec.ts"
call :add "firestore.rules"
call :add "BOARDING_AND_REPEATERS.md"
call :add "BOARDING_CARE.md"
call :add "firestore.indexes.json"
call :add "push-boarding-repeaters.bat"

echo  Files found: %ADDED%   Missing (skipped): %MISSING%
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --quiet
if not errorlevel 1 goto :nothingnew
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Assessment tool figure kits; repeat consultation before year transition; boarding and boarding care" -m "School system: learners who failed more than five subjects are flagged once Term 3 results are published; Repeat Consultation (printed list with reasons, SMS to parents with a consent code, consent at the office or on the Parent Portal, an outcome per learner: repeats, promoted, transferring out); Year Transition runs only once the consultation is concluded and fills in Repeat and Leaves school from the outcomes. Boarding: hostels, boarder or day scholar at admission with automatic hostel. Boarding care: My Hostel for hostel tutors (bed numbers, bed checks with follow-up, sick bay and exeats, welfare notes, referral to guidance, SMS to guardian), Boarding Master and Assistant. See BOARDING_AND_REPEATERS.md and BOARDING_CARE.md." -m "Assessment tool, all rounds together: fresh server-made figure kits per paper (circle theorems, constructions, Venn, globe, graphs, inequalities, trigonometry, bearings, solids, transformations, speed-time, statistics, vectors), topic lock for off-topic questions, unused-letter pruning, generated 1:50 000 map extracts with worked answers, and redrawn Biology diagrams (heart, microscope, flower, digestive system, endocrine glands, neurone, Rhizopus, teeth, vertebrae, vertebral column, synovial joint, fish gill, root hair). See the .md write-ups in the project folder." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
if errorlevel 1 goto :failed
goto :push
:nothingnew
echo  Nothing new to commit (already committed). Pushing anything not yet on GitHub...
echo Nothing new to commit.>>"%LOG%"
:push
git push origin %BRANCH% >>"%LOG%" 2>&1
if errorlevel 1 goto :pushfailed
echo ALL DONE>>"%LOG%"
echo  Done. Everything is on GitHub, branch %BRANCH%.
echo  NEXT 1: run deploy-firestore-rules.bat  (hostels, bed checks, repeat consultation rules)
echo  NEXT 2: run deploy-sms-and-portal.bat   (guardian SMS by tutors, Parent Portal answers)
echo  NEXT 3: restart the AI server (ai-server\restart-ai-server.bat)
goto :end

:add
set "P=%~1"
set "W=%P:/=\%"
if exist "%W%" (
  git add -- "%P%" >>"%LOG%" 2>&1
  set /a ADDED+=1
) else (
  echo MISSING: %P%>>"%LOG%"
  set /a MISSING+=1
)
goto :eof

:wrongbranch
echo  STOPPED: you are on branch %CUR%, not %BRANCH%. Nothing was changed.
echo  Switch with:  git checkout %BRANCH%
goto :end
:mergefailed
echo  STOPPED: could not bring in the latest %BRANCH% from GitHub. See push-all-changes.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-all-changes.log
goto :end
:pushfailed
echo  STOPPED: committed, but could not push. Check your internet and run this file again. See push-all-changes.log
goto :end
:end
echo.
pause
endlocal
