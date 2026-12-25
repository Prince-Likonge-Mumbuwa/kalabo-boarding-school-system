@echo off
rem Commits and pushes: learners who should repeat (Year Transition), boarding (hostels, boarders, day scholars)
rem the repeat consultation (after Term 3 is published: list, SMS, consent, outcomes; Year Transition waits for it),
rem and boarding care (hostel tutors, Boarding Master and Assistant: bed checks, sick bay, exeats, welfare notes, guardian SMS).
rem See BOARDING_AND_REPEATERS.md and BOARDING_CARE.md. Safe to run again if you already ran the first version.
rem No new packages. AFTER PUSHING run deploy-firestore-rules.bat and deploy-sms-and-portal.bat.
rem Output: push-boarding-repeaters.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-boarding-repeaters.log"
set "BRANCH=mnakwebwa-contribution"
echo Push boarding and repeaters  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving repeaters, boarding and boarding care to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
rem The old "Tell parents" box from Year Transition was replaced by the Repeat Consultation page.
if exist client\components\repeat\RepeatNoticesPanel.tsx del client\components\repeat\RepeatNoticesPanel.tsx
echo ==== tests>>"%LOG%"
call pnpm exec vitest --run client/services/repeatFlags.spec.ts client/services/boardingPlan.spec.ts client/services/admissionsService.spec.ts client/services/admissionsPlan.spec.ts client/components/admissions/AdmissionsWorkspace.spec.tsx client/components/boarding/ClassBoardingList.spec.tsx client/pages/admin/workspaces/workspaces.spec.tsx client/services/nerveCentre.spec.ts client/pages/AdminDashboard.spec.tsx client/services/promotionPlan.spec.ts client/services/promotionService.spec.ts client/services/boardingCare.spec.ts client/services/boardingCareService.spec.ts client/components/boarding/HostelCare.spec.tsx client/components/DashboardLayout.spec.tsx client/components/guidance/GuidanceWorkspace.spec.tsx client/services/repeatNotice.spec.ts client/components/repeat/repeatReport.spec.ts client/components/repeat/PortalRepeatNotices.spec.tsx client/pages/admin/YearTransition.spec.tsx client/pages/admin/RepeatConsultation.spec.tsx client/components/results/PublishResultsPanel.spec.tsx sms-functions/portal/portal.spec.ts>>"%LOG%" 2>&1
if errorlevel 1 goto :testfailed
git add -- client/services/repeatFlags.ts client/services/repeatFlags.spec.ts client/services/repeatFlagsLoader.ts client/pages/admin/YearTransition.tsx client/services/boardingPlan.ts client/services/boardingPlan.spec.ts client/services/hostelService.ts client/components/boarding/BoardingWorkspace.tsx client/components/boarding/ClassBoardingList.tsx client/components/boarding/ClassBoardingList.spec.tsx client/services/admissionsService.ts client/services/admissionsService.spec.ts client/services/admissionsPlan.ts client/services/admissionsPlan.spec.ts client/types/admissions.ts client/components/admissions/AdmissionsWorkspace.tsx client/components/admissions/AdmissionsWorkspace.spec.tsx client/components/admissions/admissionSlip.ts client/pages/admin/workspaces/AdmissionsClasses.tsx client/pages/admin/workspaces/workspaces.spec.tsx client/routes/adminWorkspaceRoutes.tsx client/pages/teacher/MyClass.tsx client/pages/AdminDashboard.tsx client/services/nerveCentre.ts client/services/nerveCentreLoader.ts client/services/boardingCare.ts client/services/boardingCare.spec.ts client/services/boardingCareService.ts client/services/boardingCareService.spec.ts client/hooks/useBoardingAccess.ts client/pages/teacher/MyHostel.tsx client/components/boarding/HostelCare.tsx client/components/boarding/HostelCare.spec.tsx client/components/boarding/BoardingOverview.tsx client/components/boarding/ReferralsPanel.tsx client/components/admissions/TeacherRolesSection.tsx client/components/DashboardLayout.tsx client/components/DashboardLayout.spec.tsx client/App.tsx client/components/guidance/GuidanceWorkspace.tsx client/components/guidance/GuidanceWorkspace.spec.tsx sms-functions/functions/package.json sms-functions/functions/src/http/sendAnnouncement.js sms-functions/functions/src/lib/requireSmsSender.js sms-functions/functions/src/lib/requireSmsSender.selftest.js client/services/repeatNotice.ts client/services/repeatNotice.spec.ts client/services/repeatNoticeService.ts client/components/repeat/RepeatConsultationWorkspace.tsx client/pages/admin/RepeatConsultation.tsx client/pages/admin/RepeatConsultation.spec.tsx client/components/results/PublishResultsPanel.tsx client/components/repeat/repeatReport.ts client/components/repeat/repeatReport.spec.ts client/components/repeat/PortalRepeatNotices.tsx client/components/repeat/PortalRepeatNotices.spec.tsx client/pages/admin/YearTransition.spec.tsx client/services/portalDirect.ts client/services/portalApi.ts client/pages/ParentPortal.tsx sms-functions/functions/src/portal/portal.js sms-functions/functions/src/portal/portalCore.cjs sms-functions/portal/portal.spec.ts firestore.rules BOARDING_AND_REPEATERS.md BOARDING_CARE.md push-boarding-repeaters.bat >>"%LOG%" 2>&1
git diff --cached --name-only | findstr /i /r "\.env$ ai-server/storage/" >nul
if not errorlevel 1 goto :secrets
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Repeaters at year transition; boarding with automatic hostels; boarding care for hostel tutors, Boarding Master and Assistant" -m "Repeat flag: more than five subjects with a year average below 40 percent (Week 4, Week 8, End of Term of Terms 1-3); names in red. Repeat Consultation (after Term 3 results are published): printed list with reasons, SMS to parents with a consent code, consent at the office or on the Parent Portal, an outcome per learner (repeats, promoted, transferring out), concluded before the transition; Year Transition runs only once concluded and fills in Repeat and Leaves school from the outcomes. Boarding: admin creates hostels; admission requires boarder or day scholar and allocates a hostel. Boarding care: My Hostel page for tutors (bed numbers, bed checks with follow-up, sick bay and exeats, private welfare notes, referral to guidance, SMS to guardian); Boarding Master sees all hostels and manages them, Assistant covers all hostels; guidance sees referrals." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" >>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git push origin %BRANCH% >>"%LOG%" 2>&1
if errorlevel 1 goto :pushfailed
echo ALL DONE>>"%LOG%"
echo  Done. Pushed to %BRANCH%.
echo  NEXT: run deploy-firestore-rules.bat, then deploy-sms-and-portal.bat.
echo  Then appoint the Boarding Master in Teacher roles and set a tutor on each hostel.
goto :end
:wrongbranch
echo  STOPPED: you are on branch %CUR%, not %BRANCH%. Nothing was changed.
goto :end
:testfailed
echo  STOPPED: a test failed. Nothing was committed. See push-boarding-repeaters.log
goto :end
:secrets
git reset -q >>"%LOG%" 2>&1
echo  STOPPED: a .env or storage file was about to be committed. Nothing was committed.
goto :end
:failed
echo  STOPPED: could not commit. See push-boarding-repeaters.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
