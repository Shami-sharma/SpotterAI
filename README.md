Spotter AI — Weather-Aware Route Intelligence
Spotter AI is a route-planning and fleet-operations dashboard concept for logistics teams. It helps users compare possible truck routes using trip details, weather conditions, and route-exposure indicators so they can make more informed dispatch decisions.

This repository is intended to contain the Spotter AI frontend and backend. The dashboard design shown in the project includes an operations overview, route planner, route alternatives, corridor map, weather forecast, and route-risk comparison.
Implementation note: This README uses the development setup discussed for this project: a JavaScript frontend, a Python/Django backend, and a database managed by Django. Bolt-generated frontend projects commonly use React and Vite, but confirm the actual package.json before relying on the frontend commands below. Django uses SQLite by default unless the project is configured for another database. Weather, maps, routing, and live fleet data are only live when real providers and backend integrations have been configured.

Table of contents
- Project overview
- Goals
- Features
- User workflow
- Technology stack
- System architecture
- Project structure
- Requirements
- Installation on Windows 11
- Backend setup
- Frontend setup
- Connect frontend and backend
- Database setup
- Environment variables
- API overview
- Core data models
- Weather, maps, and routing integrations
- Run the complete application
- Testing and troubleshooting
- Security notes
- Future enhancements
- Contributing
- License
Project overview
Spotter AI focuses on weather-aware road freight planning. A fleet manager enters an origin, destination, departure date and time, and truck load weight. The application can then present route alternatives and, when connected to suitable data services, compare their distance, estimated travel time, weather exposure, and risk indicators.

The intended users include:
- Fleet managers
- Logistics coordinators
- Dispatch teams
- Transportation and supply-chain operators
Spotter AI is a decision-support tool. It should not be presented as a guarantee of road safety or a replacement for official road closures, emergency instructions, or driver judgment.
Goals
1. Make route options easier to compare.
2. Bring weather information into the route-planning workflow.
3. Highlight severe-weather exposure along a corridor.
4. Help dispatchers understand trade-offs between distance, travel time, and risk.
5. Provide a clear operational dashboard for fleet teams.
Features
Operations dashboard
The dashboard design includes:
- Active trips summary
- Routes protected summary
- Weather alerts summary
- Average risk score
- Current corridor conditions
- A route-planning entry point
- A recommended route summary
Route planner
The route-planning form is designed to collect:
- Origin
- Destination
- Departure date
- Departure time
- Truck load weight
The application can use these inputs to request route alternatives from the backend.
Route comparison
Route cards and the comparison view are designed to show:
- Route name
- Distance
- Estimated drive time
- Estimated arrival time
- Severe-weather miles
- High-risk miles
- Average risk score
- Risk/status label
Corridor map
The corridor view is designed to show the route and weather-related information along the journey. The map requires a configured map provider and route geometry source to display real data.
Weather forecast
The forecast section is designed to show changing conditions over a forecast window, such as wind, rain, or snow. Real forecasts require a weather provider and a backend integration.
Recommendations and alerts
The application can present a recommended route and weather alerts when the required route, forecast, and risk data are available. Any recommendation logic should be documented and tested before being used operationally.
Values visible in mockups or demo screens (including route distances, weather readings, risk scores, and trip counts) are sample display values unless the application is connected to verified live services.

User workflow
1. Sign in to the application if authentication is enabled.
2. Open the Dashboard to review the operations overview.
3. Select Plan a route.
4. Enter the origin, destination, departure date/time, and truck load weight.
5. Submit the form to request route options.
6. Review the route cards and compare their metrics.
7. Inspect the corridor map and weather forecast.
8. Review the risk indicators and recommendation.
9. Choose the route that best fits the dispatch requirements.
Technology stack
The project setup discussed so far uses the following intended technologies. Verify exact packages and versions in the repository before deployment.
Layer	Intended technology	Purpose
Frontend	React (confirm in package.json)	Dashboard user interface
Frontend tooling	Vite (if configured)	Local development server and build
Styling	Existing CSS / Tailwind CSS (confirm in project)	Layout and visual styling
Backend	Python and Django	Server-side application
API layer	Django REST Framework (if installed)	JSON API for the frontend
Database	SQLite for local Django development by default	Store application records
Production database	PostgreSQL (optional configuration)	Production relational database
Maps	Configure a map provider	Render map tiles and route layers
Weather	Configure a weather API provider	Retrieve forecast and current conditions
Routing	Configure a routing provider or routing engine	Calculate route alternatives


Do not assume an integration is active just because its UI component is visible. Check the source code and environment configuration.
System architecture
The intended request flow is:
User
  |
  v
React frontend (browser)
  |
  | HTTP / JSON requests
  v
Django REST API
  |
  +------> Django models / ORM
  |             |
  |             v
  |          Database
  |
  +------> Weather provider (when configured)
  |
  +------> Maps / routing provider (when configured)
  |
  v
JSON response
  |
  v
React updates the dashboard
The frontend should call the Django API rather than connect directly to the database. Database credentials and secret third-party API keys must remain on the backend.
Project structure
A suggested full-stack structure is shown below. Your actual repository may differ; keep the existing structure if it is already established.
spotter-ai/
|
+-- frontend/
|   +-- public/
|   +-- src/
|   |   +-- assets/
|   |   +-- components/
|   |   +-- pages/
|   |   +-- services/
|   |   +-- hooks/
|   |   +-- App.jsx
|   |   +-- main.jsx
|   |   +-- index.css
|   +-- .env.example
|   +-- package.json
|
+-- backend/
|   +-- config/
|   |   +-- settings.py
|   |   +-- urls.py
|   |   +-- asgi.py
|   |   +-- wsgi.py
|   +-- routes/
|   |   +-- migrations/
|   |   +-- models.py
|   |   +-- serializers.py
|   |   +-- views.py
|   |   +-- urls.py
|   +-- manage.py
|   +-- requirements.txt
|   +-- .env.example
|
+-- .gitignore
+-- README.md
The routes Django app above is a suggested organization, not a claim that it already exists. If your backend uses different app names, use those names in commands and documentation.
Requirements
For Windows 11 development:
- Windows 11
- Visual Studio Code
- Python 3.10+ (use the version supported by your Django dependencies)
- Node.js LTS (if the frontend is React/Vite)
- npm (or the package manager indicated by the frontend lockfile)
- Git
- A modern browser
Optional, depending on your configuration:
- PostgreSQL
- Weather API account and API key
- Maps or routing provider account and API key
Check installed versions:
python --version
node --version
npm --version
git --version
Installation on Windows 11
1. Get the source code
If the project is hosted on GitHub:
git clone YOUR_REPOSITORY_URL
cd spotter-ai
If you already have the project folder, open it in VS Code:
code .
2. Open two terminals
In VS Code, use Terminal → New Terminal. Keep one terminal for the backend and another for the frontend.
Backend setup
The following instructions apply when the backend is a Django project and contains manage.py.
1. Enter the backend folder
cd backend
If manage.py is in the repository root, run the Django commands from that directory instead.
2. Create and activate a virtual environment
python -m venv .venv
.\.venv\Scripts\Activate.ps1
If PowerShell blocks activation for the current session, you can use:
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
3. Install Python dependencies
python -m pip install --upgrade pip
pip install -r requirements.txt
If the repository does not yet contain requirements.txt, install the dependencies specified by the backend project. Do not create a dependency list by guessing package versions.
4. Configure Django
Ensure the Django settings include the apps and middleware actually used by the project. If the frontend and backend run on different local ports, configure CORS for the frontend development origin using an appropriate CORS package.

For a Django REST Framework backend, confirm that rest_framework is installed and listed in INSTALLED_APPS.
5. Create database tables
python manage.py makemigrations
python manage.py migrate
makemigrations creates migration files for model changes. Commit migration files to version control.
6. Create an administrator account
python manage.py createsuperuser
Follow the prompts. This account can access Django admin if the admin site is enabled.
7. Start the backend
python manage.py runserver
By default, Django serves locally at:
http://127.0.0.1:8000/
The Django admin site is commonly available at /admin/ when enabled.
Frontend setup
These commands apply if the frontend is a Node.js project with a package.json.
1. Open a second terminal
cd frontend
If package.json is in the repository root, run the commands from the root instead.
2. Install dependencies
npm install
3. Configure the API base URL
For a Vite frontend, create frontend/.env.local:
VITE_API_BASE_URL=http://127.0.0.1:8000/api
Only use this variable name if the frontend code reads import.meta.env.VITE_API_BASE_URL. If the project uses a different environment variable name or build tool, follow its existing convention.
4. Start the frontend
For a Vite project:
npm run dev
Use the local URL printed in the terminal. Vite commonly uses:
http://localhost:5173/
Check package.json for the actual scripts. Other projects may use different commands.
Connect frontend and backend
The browser frontend should send HTTP requests to Django API endpoints. It should never connect directly to SQLite or PostgreSQL.

A simple example API service for a Vite + React frontend:
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api";

export async function getRoutes() {
  const response = await fetch(`${API_BASE_URL}/routes/`);

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  return response.json();
}
A route-planning request could look like this:
export async function findRoutes(trip) {
  const response = await fetch(`${API_BASE_URL}/routes/plan/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(trip)
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `API request failed: ${response.status}`);
  }

  return response.json();
}
Example request body (the backend must implement and validate this contract):
{
  "origin": "Chicago, IL",
  "destination": "Minneapolis, MN",
  "departure_date": "2026-12-06",
  "departure_time": "09:00",
  "load_weight_lbs": 42000
}
CORS
During local development, the frontend and backend usually use different origins (for example, ports 5173 and 8000). Configure Django CORS to allow only the frontend origin(s) you use.

Do not solve CORS issues by allowing every origin in production. If using cookies or session authentication, configure allowed origins, CSRF trusted origins, and credential settings carefully.
Database setup
SQLite for local development
A new Django project commonly uses SQLite by default. It stores data in a local db.sqlite3 file and does not require a separate database server.

In Django settings, the default database configuration usually resembles:
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "db.sqlite3",
    }
}
Run migrations after configuring the database:
python manage.py migrate
PostgreSQL for production or shared development
If you choose PostgreSQL, install and configure PostgreSQL and the Python database driver supported by your Django version. Add database credentials through environment variables and configure Django's DATABASES setting to read them.

Do not commit real database passwords or production connection strings to Git.
Environment variables
Keep secrets in local environment files that are excluded from version control. The following is an example of the kinds of settings a deployment may need; it is not a claim that all these variables are already implemented.

Backend .env.example:
DJANGO_SECRET_KEY=replace-with-a-long-random-secret
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=127.0.0.1,localhost

# Optional: configure only if the project uses PostgreSQL
DB_NAME=
DB_USER=
DB_PASSWORD=
DB_HOST=127.0.0.1
DB_PORT=5432

# Optional: configure only when integrating a provider
WEATHER_API_KEY=
MAPS_API_KEY=
ROUTING_API_KEY=
Frontend .env.example for Vite:
VITE_API_BASE_URL=http://127.0.0.1:8000/api
Important:
- Add .env, .env.local, and other secret-bearing files to .gitignore.
- Keep secret weather, maps, and routing keys on the backend whenever possible.
- Only expose public client-side keys when the provider explicitly supports browser use and the key is restricted appropriately.
- Never put passwords or secret API keys in frontend source code.
API overview
The endpoint paths below are suggested API design examples. They are not confirmed existing endpoints. Implement them in Django before using them in the frontend.
Method	Suggested endpoint	Purpose
GET	/api/health/	Check whether the API is responding
GET	/api/routes/	List saved route records
POST	/api/routes/plan/	Request route alternatives for trip inputs
GET	/api/routes/<id>/	Retrieve a saved route
GET	/api/weather/forecast/	Retrieve forecast information for a location/corridor
GET	/api/dashboard/summary/	Retrieve dashboard summary metrics


For each implemented endpoint, document:
- Authentication requirements
- Required query parameters or request body
- Successful response schema
- Validation errors
- Provider/API errors
- Rate limits, if applicable
Core data models
The following are suggested entities to consider when implementing the backend. They are not confirmed existing Django models.
Trip
Possible fields:
- Origin
- Destination
- Departure date and time
- Load weight
- Created by
- Created timestamp
Route option
Possible fields:
- Associated trip
- Route name
- Distance
- Estimated travel time
- Estimated arrival
- Route geometry or encoded polyline
- Severe-weather exposure
- High-risk exposure
- Average risk score
Weather observation or forecast
Possible fields:
- Location or coordinates
- Observation/forecast timestamp
- Temperature
- Wind speed
- Precipitation
- Weather condition
- Provider/source
Fleet vehicle
Possible fields:
- Vehicle identifier
- Vehicle type
- Capacity
- Status
- Assigned driver (if applicable)
Choose field types, validation, indexes, and relationships based on actual product requirements. Avoid storing sensitive driver information unless it is necessary and appropriately protected.
Weather, maps, and routing integrations
To provide real weather-aware route planning, the backend needs data providers or services for:
1. Geocoding — convert entered place names into coordinates.
2. Routing — calculate route alternatives and route geometry.
3. Weather — retrieve current conditions and forecasts.
4. Route-weather matching — sample weather conditions along route segments and times.
5. Risk calculation — document how weather and road exposure contribute to a risk score.
The exact providers have not been selected or verified in the information available for this README. Select providers based on coverage, licensing, pricing, rate limits, and terms of use.

The UI should show the data source and the time it was last updated. If a provider is unavailable or data is stale, show an explicit unavailable/stale state rather than presenting sample values as live conditions.
Run the complete application
Open two VS Code terminals.

Terminal 1 — Backend
cd backend
.\.venv\Scripts\Activate.ps1
python manage.py runserver
Terminal 2 — Frontend
cd frontend
npm run dev
Open the frontend URL printed by the development server. Keep both terminals running while using the application.

If your actual repository has a different folder structure, adjust the cd commands accordingly.
Testing and troubleshooting
Backend checks
python manage.py check
python manage.py test
Frontend checks
Run the scripts defined in package.json. Common examples include:
npm run lint
npm run build
These commands work only if the corresponding scripts exist.
Common problems
Problem	What to check
Frontend cannot reach backend	Confirm Django is running and the API base URL is correct
CORS error	Allow the exact local frontend origin in Django CORS settings
ModuleNotFoundError	Activate the virtual environment and install backend requirements
npm command not found	Install Node.js and reopen the VS Code terminal
Database table missing	Run python manage.py migrate
Environment variable is undefined	Check the file name, variable prefix, and restart the dev server
Map is blank	Verify the map provider, key restrictions, tile access, and browser console
Weather data is missing	Verify backend provider configuration, API key, quota, and server logs
Wrong port is in use	Use the actual URL printed by the development server


Security notes
- Never commit .env files, passwords, tokens, or private keys.
- Use DEBUG=False in production.
- Configure ALLOWED_HOSTS, HTTPS, secure cookies, and CSRF settings for production.
- Restrict CORS to trusted origins.
- Validate and sanitize all API inputs on the backend.
- Apply authentication and authorization to private fleet and trip data.
- Use rate limiting and sensible timeouts for external APIs.
- Log errors without logging secrets or unnecessary personal data.
- Back up production databases and test restoration procedures.
Future enhancements
Potential improvements include:
- Driver and vehicle management
- User roles and permissions
- Saved trips and route history
- Live vehicle tracking
- Push or email weather alerts
- Severe-weather corridor notifications
- More detailed route-risk explanations
- Exportable trip reports
- Automated dispatch recommendations
- Audit logs and operational analytics
- Mobile-friendly driver experience
These are possible future features, not statements that they are already implemented.
Contributing
Contributions are welcome.
1. Create a branch for your change.
2. Keep changes focused and follow the existing project conventions.
3. Add or update tests where appropriate.
4. Run the relevant backend and frontend checks.
5. Open a pull request with a clear description, screenshots for UI changes, and any configuration changes.
License
No license has been specified for this project yet. Until the project owner chooses and adds a license, do not assume that the code is available for reuse, redistribution, or modification under an open-source license.
