# Integration Plan

## Project

- Frontend: `services/web` (React, TypeScript, Vite, MSAL Browser)
- API: `services/api` (Azure Functions v4, Node.js/TypeScript)
- Identity: Entra External ID external tenant; provider setup is performed in the tenant, outside this repository.
- Progress store: Azure Table Storage
- Local frontend: `npm --prefix services/web run dev`
- Local API: `npm --prefix services/api start` (Azure Functions Core Tools v4)
- Frontend build: `npm --prefix services/web run build`
- API validation: `npm --prefix services/api test`

## Frontend Integration

- Course access requires sign-in. Only mount the course after the API returns the curriculum. Signed-in progress uses an account-specific cache and an offline operation queue.
- MSAL requests the API's delegated `progress.manage` scope. The API URL, tenant authority, client ID, and scope are configured in `services/web/.env.local`, based on `.env.example`.
- The site supports the providers configured in Entra External ID: Google, Apple, and personal Microsoft accounts. The personal Microsoft custom OIDC federation must be tested in the actual tenant before production use.
- Configure the API CORS origin to exactly match the web app origin.
- No exercise answers, guided-study notes, or grading requests are sent to the API.

## API Routes

- `GET /api/course` — fetch the authenticated curriculum; never publish it in the frontend bundle.
- `GET /api/progress` — fetch the authenticated account's progress.
- `POST /api/progress/lesson` — update an authenticated account's lesson completion.
- `POST /api/progress/import` — import guest completion state for a newly linked account.
- `DELETE /api/progress` — clear the authenticated account's completion state.

Every route requires a bearer token accepted for the configured Entra tenant, issuer, API audience, SPA client, and delegated scope. Account identity is derived from the verified token, not request-supplied user data. Progress updates are validated against the lesson ID and completion-state contract; storage uses a hashed account key and concurrency-safe table updates.

## Local Data and Validation

- Copy `services/api/local.settings.example.json` to `local.settings.json` and populate the Entra values.
- For local storage, run Azurite and keep the `UseDevelopmentStorage=true` connection strings. A development Azure Storage account can be used instead.
- The API creates/uses its configured table; no seed data is required.
- Run `npm --prefix services/api test` for TypeScript compilation and the progress validation tests.
- Run `npm --prefix services/web run build` and `npm --prefix services/web run lint` for the frontend.
- Manual sign-in and provider federation checks require a configured Entra External ID tenant and provider credentials; they are not represented by the local unit tests.

## Azure Services

- `services/api/infra/main.bicep` provisions the Functions app, host storage, a separate progress Table Storage account, Application Insights, and a managed-identity table data role assignment.
- The Bicep template does not configure Entra app registrations/providers or deploy the frontend. Configure those separately, and host the built static frontend on an HTTPS static host.
- No Azure resources are deployed as part of local integration or test runs.
