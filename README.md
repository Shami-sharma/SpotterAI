Spotter AI
Weather-aware route planning and fleet operations dashboard.
Overview
Spotter AI is a logistics route-intelligence concept designed to help
fleet managers compare routes using weather conditions and
route-exposure information. The dashboard shown in the current project
includes a route planner, alternative route cards, a corridor weather
view, a weather forecast chart, and a route-exposure comparison.
Project status: This README documents the functionality visible in
the supplied Spotter AI dashboard screens. Confirm the implementation
details in the source code before treating planned integrations or
backend capabilities as complete.

Features
- Operations dashboard --- fleet and route overview with
  active-trip, route-protection, weather-alert, and average-risk
  summary cards.
- Route planning --- enter an origin, destination, departure date
  and time, and truck-load weight.
- Route alternatives --- compare route options such as Northern
  Corridor, Central Express, and Southern Bypass.
- Route metrics --- view distance, estimated drive time, ETA,
  severe-weather miles, high-risk miles, and average risk.
- Weather along a route --- view corridor conditions and route
  layers on a map.
- Weather forecast --- inspect forecast trends and move through a
  forecast window.
- Route recommendation --- surface a recommended route based on
  the displayed weather and exposure indicators.
- Workspace navigation --- Dashboard, Plan a route, Route
  comparison, Weather forecast, and Settings.
The route names and figures visible in sample screens are illustrative
UI content. They should not be interpreted as live operational or
weather data unless connected to verified data providers.
Screens and workflow
1. Open the Dashboard to review the fleet overview and current corridor
   summary.
2. Open Plan a route and enter the trip details.
3. Request route options and review the available alternatives.
4. Compare distance, travel time, weather exposure, and risk
   indicators.
5. Review the map and forecast to understand conditions along the
   corridor.
6. Select a route based on the information available to your
   deployment.
Technology stack
The exact framework, package versions, backend, database, and external
services have not been confirmed from the available project information.

Update this section after checking the repository:

  Layer          Implementation
  Frontend       Confirm from package.json and source files
Backend        Confirm from backend project files
Database       Confirm from environment/configuration and migrations
Maps           Confirm the map library and tile/data provider
Weather data   Confirm the weather API/provider
Routing data   Confirm the routing engine/API
Project structure
The repository structure was not available when this README was
prepared. Replace this note with the real folder tree once the project
files are available.

A useful way to inspect the structure:
# Run from the project root in PowerShell
tree /F
Getting started
Prerequisites
Install the tools required by the actual project. For a JavaScript
frontend, this commonly includes:
- Node.js (use the version specified by the project, if present)
- npm, pnpm, or yarn (use the package manager indicated by the
  lockfile)
If the repository includes a Python backend, install the Python version
specified by that backend and use a virtual environment.
Frontend
From the frontend directory (or repository root if the frontend is at
the root):
npm install
npm run dev
The commands above are common Vite-style commands. Check package.json
and use the scripts defined there; the actual start command may differ.
Backend
If the repository contains a Django backend, a typical local setup is:
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
Run these commands only if the repository contains a Django project and
the corresponding requirements.txt and manage.py files. Follow the
project's actual configuration if it differs.
Environment variables and secrets
Create local environment files according to the conventions used by the
project (for example, .env or .env.local). Do not commit real
credentials.

Document the actual variable names here after inspecting the code.
Possible categories include:
- Backend/API base URL
- Database connection settings
- Weather-service API key
- Maps or routing-service API key
- Authentication or signing secrets
Do not add placeholder variable names to application code unless the
application actually reads them. Keep a safe .env.example containing
names and non-secret sample values only.
API and database
API endpoints, request/response schemas, authentication, and database
models have not been confirmed from the available screens. Add endpoint
and schema documentation here after inspecting the backend routes,
serializers/views, and database models or migrations.

Do not publish credentials, private URLs, tokens, or production database
connection strings.
Development notes
- Keep weather, routing, and risk calculations tied to documented data
  sources.
- Clearly distinguish sample/demo values from live provider data.
- Handle missing or stale weather data visibly rather than presenting
  it as current.
- Keep API keys on the server when the provider requires secret
  credentials.
- Validate trip inputs such as origin, destination, departure time,
  and load weight.
Contributing
1. Create a feature branch.
2. Make a focused change.
3. Run the checks and tests available in the repository.
4. Submit a pull request describing the change and any setup
   requirements.
Add the project's actual linting, formatting, and test commands here.
License
No license has been specified yet. Add a LICENSE file and update this
section only after the project owner selects a license.
