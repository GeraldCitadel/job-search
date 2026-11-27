import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  // Public routes
  index("routes/home.tsx"),
  route("login", "routes/login.tsx"),
  route("register", "routes/register.tsx"),

  // Protected Dashboard Shell & Nested Sub-routes
  layout("routes/_dashboard.tsx", [
    route("jobs", "routes/_dashboard.jobs.tsx", [
      route(":jobId", "routes/_dashboard.jobs.$jobId.tsx"),
    ]),
    route("settings", "routes/_dashboard.settings.tsx"),
  ]),

  // API Endpoints & Actions
  route("api/auth/google", "routes/api.auth.google.ts"),
  route("api/parse-cv", "routes/api.parse-cv.ts"),
  route("api/cron/jobs", "routes/api.cron.jobs.ts"),
  route("api/tailor/:jobId", "routes/api.tailor.$jobId.ts"),
] satisfies RouteConfig;