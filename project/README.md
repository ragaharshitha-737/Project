# Unified Emergency Response Support System

Responsive frontend prototype built with HTML, CSS and Vanilla JavaScript.

## Run
1. Extract the ZIP archive.
2. Open this folder in Visual Studio Code.
3. Open `index.html` with Live Server, or open it directly in a browser.

## Included modules
- Sign-in screen (frontend demonstration only)
- Dashboard
- Call Receiver
- Dispatcher and unit assignment
- Available Units
- Incident History
- Activity Logs
- Settings: profile, appearance, notifications and password-change preview
- Light and dark themes, with theme preference retained in localStorage
- Responsive sidebar and layouts

## Frontend sign-in
The sign-in form accepts any non-empty username and password. This is only a visual workflow demonstration, not secure authentication. The password change is held only in the current page session.

## Data and security limitations
Incident and unit records are sample data held in JavaScript memory and reset on refresh. Profile, theme and notification preferences are stored locally in the browser. This project does not connect to emergency services or a server. Do not enter real personal or emergency information. A production system requires secure backend authentication, authorization, encrypted transport, server-side validation and persistent database storage.


## Activity Logs road graph
The Activity Logs page now includes an interactive weighted road graph based on the supplied reference screenshot. Choose a start and destination junction, then select **Find shortest route** to run Dijkstra's algorithm and highlight the resulting path. Clicking a junction selects it as the destination. The displayed weights are reproduced from the screenshot and are illustrative units, not verified live distances or ETA values.

This update is a frontend-only graph integration. It does not add backend APIs, GPS tracking, persistent incident storage, or real-time vehicle telemetry.
