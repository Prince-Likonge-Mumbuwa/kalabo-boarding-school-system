@echo off
rem Commits and pushes the landing and sign-in page polish (see the notes at
rem the top of client/pages/Landing.tsx and client/pages/SignIn.tsx).
rem Output: push-landing-polish.log
setlocal EnableExtensions
cd /d "%~dp0"
set "LOG=%~dp0push-landing-polish.log"
set "BRANCH=mnakwebwa-contribution"
echo Push landing polish  %DATE% %TIME%> "%LOG%"
echo.
echo  Saving the landing and sign-in polish to GitHub...
for /f %%b in ('git rev-parse --abbrev-ref HEAD') do set "CUR=%%b"
if /i not "%CUR%"=="%BRANCH%" goto :wrongbranch
git fetch origin>>"%LOG%" 2>&1
git merge --ff-only origin/%BRANCH%>>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git add -- index.html client/global.css client/pages/Landing.tsx client/pages/SignIn.tsx client/hooks/useAuth.tsx public/images/og-image.jpg public/images/landingpage-bg-1920.jpg public/images/landingpage-bg-960.jpg public/images/signin-bg-1920.jpg public/images/signin-bg-960.jpg push-landing-polish.bat >>"%LOG%" 2>&1
git diff --cached --stat>>"%LOG%" 2>&1
git commit -m "Landing and sign-in polish: phone-height hero, light photos, steady headline, link preview card, inline sign-in errors" -m "Landing: 100svh hero, photo in 960/1920 sizes (45 KB on phones instead of 930 KB), typing headline keeps its space (no page jump), screen readers hear the full name, no typing for reduce-motion, eased fade over the photo, one-line buttons with tinted shadows, feature cards for what the system really does, live year and name in the footer. Sign-in: errors in words above the button (no pop-up), Caps Lock warning, labels linked to boxes, no fixed background on phones, wrong-password message for auth/invalid-credential. Site-wide: focus ring for keyboard users, no sideways page scroll, reduce-motion respected. WhatsApp/Facebook preview card (og-image.jpg)." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01NnH9p3daBfKCZZ76yTQsn4" >>"%LOG%" 2>&1
if errorlevel 1 goto :failed
git push origin %BRANCH% >>"%LOG%" 2>&1
if errorlevel 1 goto :pushfailed
echo ALL DONE>>"%LOG%"
echo  Done. Pushed to %BRANCH%.
goto :end
:wrongbranch
echo  STOPPED: you are on branch %CUR%, not %BRANCH%. Nothing was changed.
goto :end
:failed
echo  STOPPED: could not commit. See push-landing-polish.log
goto :end
:pushfailed
echo  STOPPED: the push failed; the commit is saved on this computer.
goto :end
:end
echo.
timeout /t 8 >nul
endlocal
