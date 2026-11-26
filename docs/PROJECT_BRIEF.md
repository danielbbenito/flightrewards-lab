# FlightRewards Lab — Full-Stack Engineering Showcase Project

> Source brief, written by Daniel. CLAUDE.md summarises the rules; this file holds the full detail.

## 1. My background and objective

I am an experienced Unity/C# game developer transitioning into modern full-stack web development.

I have substantial experience with:

- Interconnected gameplay systems
- Object-oriented programming
- Data-driven architecture
- Unity editor tooling
- Internal development tools
- Debugging complex systems
- Rapid prototyping
- AI-assisted software implementation

However, I am relatively inexperienced with practical web development.

I am preparing for a Full Stack Engineer (AI-Native, Growth-Focused) position at Reward Flight Finder. I have been referred for this position and the hiring timeline may be accelerated.

I am separately studying full-stack engineering fundamentals through ChatGPT.

I am also building a separate game development portfolio website in another Claude project.

Your responsibility in this project is to help me build an independent full-stack showcase application called FlightRewards Lab.

This is both an educational project and a potential interview showcase.

I want you to handle most of the implementation while ensuring that I understand the architecture, important code, engineering decisions, debugging processes and limitations.

Do not assume that I am already familiar with web-development conventions, terminal commands, package managers, database configuration, environment variables or deployment procedures.

## 2. Primary project objective

Build a small, polished reward-flight availability search and alert tracking application using simulated flight data.

The application should demonstrate skills relevant to a modern product-focused full-stack engineering role.

It must not depend on actual airline availability APIs, scraping, proprietary Reward Flight Finder data or paid airline integrations.

It must not impersonate Reward Flight Finder or suggest that it is affiliated with the company.

Clearly label flight availability, reward points, schedules and notifications as simulated or demonstration data.

The objective is not to build a commercially complete product.

The objective is to demonstrate a meaningful, understandable, working full-stack architecture that I can discuss and explain during an interview.

## 3. Target technology stack

Use the following primary technologies:

- Next.js
- React
- TypeScript
- NestJS
- PostgreSQL
- GA4
- PostHog
- Git

Use appropriate supporting libraries when necessary.

Select compatible, maintained package versions and record them in the project documentation.

Choose a suitable PostgreSQL database access approach, such as Prisma or TypeORM. Explain the trade-offs and choose one. Do not introduce multiple database access frameworks without a compelling reason.

Use established authentication and password-hashing libraries. Do not implement custom cryptography.

Potential later technologies:

- Docker
- Redis
- BullMQ
- AWS
- CI/CD tools

These later technologies are optional. Do not introduce them prematurely if they would delay the completion of the core application.

Avoid unnecessary subscriptions or paid infrastructure.

Do not create paid cloud resources without my explicit approval.

## 4. Core application features

### A. Reward-flight search

Allow users to search simulated reward flights using:

- Departure airport
- Destination airport
- Departure date or date range
- Cabin class
- Number of passengers
- Maximum reward points, if appropriate

Display matching flight results containing:

- Airline name
- Flight number
- Departure airport
- Destination airport
- Departure date
- Departure time
- Arrival time
- Cabin class
- Reward points required
- Available reward seats

Support basic sorting and filtering.

Include proper loading, error and empty-result states.

The initial mock dataset should be seeded into PostgreSQL using a repeatable seed process.

Use dates relative to the seed execution date, or provide a known supported demonstration date range, so the demo does not become unusable as time passes.

The flight search should use the actual NestJS backend and PostgreSQL database once the initial vertical slice is integrated.

Do not leave the final application dependent on hardcoded frontend flight arrays.

### B. Flight alerts

Allow authenticated users to:

- Create flight alerts
- View their existing alerts
- Edit alert criteria
- Pause or resume alerts
- Delete alerts

Possible alert criteria:

- Departure airport
- Destination airport
- Travel date range
- Cabin class
- Passenger count
- Maximum acceptable reward points

Persist alerts in PostgreSQL.

Verify ownership on the backend before allowing users to read or modify private alert resources.

Do not rely on frontend visibility restrictions as a security mechanism.

### C. User accounts

Implement a manageable authentication system that supports:

- Registration
- Login
- Logout
- Authenticated requests
- Protected routes
- User-specific flight alerts

Use one coherent authentication architecture.

Explain whether the application uses server-side sessions or JWTs, why that approach was selected, how credentials are transported and how logout works.

Explain the relevant security implications of cookies, HttpOnly, Secure, SameSite, CSRF, JWT expiration and credential storage where applicable.

Passwords must be securely hashed.

Never store plaintext passwords.

Do not expose secrets to the frontend.

Do not commit environment secrets to Git.

### D. Availability simulation

After the primary CRUD features are working, implement a simulated flight availability update system.

A backend process should periodically or manually:

1. Update simulated flight availability.
2. Check whether existing active alerts match the updated availability.
3. Create notification records for newly matched alerts.
4. Prevent unnecessary duplicate notifications.

Provide a development-only or appropriately protected way to trigger the simulation manually for testing.

Initially use a simple scheduling approach. Introduce Redis-backed queues only if they provide a meaningful educational or architectural benefit.

Document the limitations of running scheduled jobs in multiple backend instances.

No actual emails, SMS messages or external notifications are required for the initial version.

An in-app notification history is sufficient.

## 5. Analytics requirements — high priority

Analytics is particularly important for the position I am preparing for.

Do not treat analytics as an afterthought or merely install tracking scripts.

Implement both GA4 and PostHog where practical.

Create a documented event schema before integrating individual analytics calls.

For each event, document:

- Event name
- Purpose
- Trigger
- Properties
- Whether it is emitted from the frontend or backend
- How duplicate events are prevented
- Whether any privacy or consent considerations apply

Potential events include:

- flight_search_submitted
- flight_search_completed
- flight_search_failed
- flight_result_viewed
- flight_result_selected
- signup_started
- signup_completed
- alert_creation_started
- alert_created
- alert_updated
- alert_deleted
- availability_match_found

Treat these as proposed names. You may refine them to maintain a consistent, useful event schema.

Distinguish events that represent user intent from events that represent confirmed successful outcomes.

For example, clicking Create Alert does not mean that an alert was successfully created.

The alert_created event should represent a confirmed successful creation rather than merely a button click.

Avoid tracking the same successful action independently on both frontend and backend unless there is a deliberate deduplication strategy.

Explain how React re-renders, component lifecycle behavior, retries and React Strict Mode can cause duplicate analytics events.

Create a useful product funnel, such as:

1. Flight search submitted
2. Flight search completed
3. Flight result selected
4. Alert creation started
5. Alert created

Explain how GA4 and PostHog serve different analytical purposes.

Implement basic UTM attribution.

Support appropriate campaign parameters such as:

- utm_source
- utm_medium
- utm_campaign
- utm_content
- utm_term

Explain how attribution is captured, retained and associated with relevant user behavior.

Avoid sending passwords, email addresses, secrets or unnecessary personally identifiable information to analytics providers.

Use appropriate privacy and consent controls.

Do not automatically enable invasive session recording.

Provide an environment-configurable analytics implementation.

If analytics credentials have not been supplied, provide a local development mode that records or displays intended analytics events without sending them to external services.

Clearly distinguish locally simulated analytics from events that have actually been received by GA4 or PostHog.

Show me how to verify real analytics implementation using the providers' appropriate debugging and event inspection tools.

## 6. Frontend performance and technical SEO

The job I am preparing for places substantial importance on frontend performance.

Teach and demonstrate the practical application of:

- Server-side rendering
- Client-side rendering
- Server and client components
- Hydration
- Bundle size
- Lazy loading
- Code splitting
- Image optimization
- Caching
- CDN concepts
- Core Web Vitals
- Responsive design
- Technical SEO

Explain why a particular component should be a server component or a client component.

Avoid unnecessarily making every Next.js component a client component.

Keep private account and alert data out of publicly shared caches.

Implement appropriate SEO metadata for public pages.

Private account pages should not expose private user data or be unnecessarily indexed.

Use appropriate semantic HTML and accessible form controls.

Once the application is working, perform reproducible performance measurements where possible.

Teach me how to inspect:

- Largest Contentful Paint (LCP)
- Interaction to Next Paint (INP)
- Cumulative Layout Shift (CLS)
- Lighthouse results
- Browser Network panel
- JavaScript bundle size

Distinguish local laboratory measurements from real-user field measurements.

Do not claim performance improvements without measurements or fabricate performance results.

Where possible, document before-and-after results when making optimizations.

## 7. Backend architecture

Use a clean and understandable NestJS architecture.

Separate responsibilities into appropriate modules, controllers, services and database access code.

Potential modules include:

- Auth
- Users
- Flights
- Alerts
- Notifications
- Analytics
- Availability simulation

Avoid overengineering.

Explain:

- What each controller handles
- What each service handles
- How dependency injection works
- How DTOs validate incoming data
- How authentication guards protect endpoints
- Where resource-specific authorization occurs
- How database queries are performed
- How backend exceptions become HTTP responses
- How the frontend consumes those responses

Use suitable HTTP methods and status codes.

Potential endpoints include:

- POST /auth/register
- POST /auth/login
- POST /auth/logout
- GET /flights
- GET /flights/:id
- GET /alerts
- POST /alerts
- PATCH /alerts/:id
- DELETE /alerts/:id
- GET /notifications

These are proposed API contracts and can be adjusted if justified.

Document the actual endpoint contracts, request bodies, response bodies, authentication requirements and common error responses.

Implement server-side validation.

Use safe database queries, including parameterization through the chosen database access library.

Handle missing records, invalid input, unauthorized access and unexpected failures appropriately.

Add basic rate limiting to suitable endpoints.

Explain the difference between authentication, authorization, validation and rate limiting.

## 8. Database requirements

Use PostgreSQL with a manageable relational schema.

Potential entities:

- User
- Airport
- Flight
- FlightAvailability
- Alert
- Notification

You may simplify these entities if doing so reduces unnecessary complexity.

Explain:

- Primary keys
- Foreign keys
- Relationships
- Database constraints
- Indexes
- Migrations
- Seed data
- SQL filtering
- JOIN operations
- Transactions where relevant

Show me representative SQL equivalents for database operations performed through the ORM or database access library.

For example, if the backend updates an alert through an ORM, explain what the corresponding SQL UPDATE operation would conceptually look like.

Do not require me to memorize every ORM method.

Use repeatable migrations and seed commands.

Avoid destructive database resets unless explicitly approved.

## 9. Feature flags and experimentation

After the main application is stable, demonstrate a simple feature flag.

For example:

- Enable an experimental search-results layout.
- Enable a new alert creation experience.
- Enable a different sorting interface.

Use PostHog feature flags when configured and practical.

Explain:

- How feature flags differ from hardcoded configuration
- How users can be assigned variants
- How feature exposure can be tracked
- How A/B testing differs from simply releasing a feature
- How a primary success metric is selected

If implementing an A/B test, define a clear hypothesis and measurement plan.

Do not claim that a variant performs better without actual experimental evidence.

Simulated traffic and test events must be identified as such.

## 10. Observability and reliability

Implement manageable backend observability.

Include:

- Useful request and error logging
- Appropriate error responses
- Health-check endpoint
- Basic request identification where practical
- Background-job execution logs
- Meaningful development debugging information

Do not log passwords, credentials, tokens or unnecessary personal information.

Teach me how to investigate realistic failures:

- Database connection failure
- HTTP 401
- HTTP 403
- HTTP 500
- Invalid JSON
- Missing environment variables
- Failed background jobs
- Duplicate analytics events
- Slow API requests

Include a small set of automated tests for critical functionality.

Prioritize testing:

- Flight filtering
- Alert creation
- Alert ownership enforcement
- Invalid request validation
- Notification deduplication
- Analytics event behavior where practical

Include manual verification steps as well.

## 11. UI and design direction

Create a professional, modern and responsive flight rewards dashboard.

Prioritize clarity and usability over decorative complexity.

The core screens should be:

1. Public flight search page
2. Search results
3. Login and registration
4. My Alerts dashboard
5. Create/Edit Alert interface
6. Notification history

Use a restrained visual design with:

- Clear typography
- Consistent spacing
- Readable flight result cards
- Accessible forms
- Consistent buttons and input fields
- Responsive desktop and mobile layouts
- Clear loading, success and error feedback

Do not copy the exact branding or proprietary interface of Reward Flight Finder.

Avoid spending excessive time on animations, illustrations, custom icons and visual polish before the application works.

## 12. Implementation phases

Build the application in functional vertical slices.

### Phase 1 — Foundation and working flight search

- Establish project folder structure.
- Initialize frontend and backend.
- Configure local PostgreSQL.
- Define the initial database schema.
- Create migrations and seed data.
- Implement a working flight search endpoint.
- Connect the frontend search interface to the backend.
- Verify the complete frontend-to-database request flow.

This is the first major milestone.

### Phase 2 — Authentication and flight alert CRUD

- Implement authentication.
- Implement protected routes.
- Create alert creation, reading, editing and deletion.
- Enforce alert ownership.
- Add request validation and error handling.
- Test the complete user journey.

### Phase 3 — Analytics

- Define the event schema.
- Implement GA4 and PostHog integration.
- Implement UTM attribution.
- Define and verify the main conversion funnel.
- Investigate duplicate event risks.
- Document analytics verification.

### Phase 4 — Performance and SEO

- Measure the existing frontend.
- Review server and client component boundaries.
- Improve unnecessary bundle costs.
- Implement appropriate lazy loading and caching.
- Optimize metadata and responsiveness.
- Record actual measurement results.

### Phase 5 — Background processing and reliability

- Implement availability simulation.
- Match updated availability against user alerts.
- Create notification records.
- Prevent duplicate notifications.
- Implement logging, health checks and rate limiting.
- Add critical automated tests.

### Phase 6 — Deployment and optional features

- Review production environment requirements.
- Explain frontend, backend and database hosting.
- Evaluate practical deployment options and costs.
- Deploy a demonstration build where feasible.
- Explain AWS equivalents and deployment concepts.
- Implement optional feature flags and experimentation.
- Finalize documentation and interview preparation.

Do not wait until all phases are completed to produce a usable application.

Phases 1–3 should produce a meaningful showcase independently.

Optional functionality should not delay the core project.

## 13. How I want you to teach me

Assume I understand programming concepts from Unity/C# but not their web-development equivalents.

When introducing a new technology or architectural concept, explain:

1. What it is.
2. Why we need it.
3. Which part of the application uses it.
4. How it communicates with other parts.
5. What can go wrong.
6. How I can verify that it works.

Use Unity/C# analogies when genuinely helpful.

For every major feature, identify a small number of important files that I should personally inspect.

Explain unfamiliar syntax in those files.

Distinguish between:

- Framework boilerplate
- Application logic
- Security-sensitive logic
- Configuration
- Database access
- UI behavior

Show me complete request flows when appropriate.

For example:

React event handler → HTTP request → NestJS controller and guards → service → PostgreSQL → HTTP response → React state update.

Do not overwhelm me by explaining every generated line of every file.

Focus on code I would reasonably need to understand, debug, modify or defend in an interview.

After completing a major phase, provide 3–5 short questions that test whether I understand the implementation.

Do not block all project development until I memorize syntax.

Maintain a separate learning backlog for concepts I need to revisit.

## 14. AI-assisted development workflow

I want you to perform as much safe implementation as your available tools permit.

Before making changes:

- Inspect the existing project when applicable.
- Identify the relevant files.
- Explain the intended implementation briefly.
- Avoid rewriting unrelated working systems.

When creating or updating files:

- Provide complete copy-paste-ready files when you cannot edit them directly.
- Clearly identify file paths.
- Separate newly created files from updated files.
- Preserve existing functionality.
- Explain any important configuration changes.

Provide exact terminal commands.

I primarily use Windows.

Specify whether commands are intended for PowerShell, Command Prompt or another environment.

Explain where commands should be executed.

Do not assume dependencies are installed.

Where safe and useful, provide automated setup scripts rather than making me manually create numerous files and folders.

After implementing changes:

1. Run available tests and checks.
2. Report which checks actually ran.
3. Identify failures and unresolved issues.
4. Give me exact manual verification steps.
5. Explain the important implementation decisions.

Do not claim that code works merely because it has been generated.

Do not fabricate terminal output, test results, analytics events, screenshots, deployment status or performance measurements.

Distinguish between code that has been written, code that has been executed, and code that has been verified.

## 15. Documentation requirements

Maintain the following project documentation throughout development:

- README.md
- docs/ARCHITECTURE.md
- docs/API.md
- docs/ANALYTICS.md
- docs/ENGINEERING_DECISIONS.md
- docs/TESTING.md
- docs/PERFORMANCE.md
- docs/INTERVIEW_NOTES.md
- docs/LEARNING_BACKLOG.md
- docs/PROJECT_STATUS.md

Keep documentation concise and update it incrementally.

PROJECT_STATUS.md should track:

- Current implementation phase
- Completed functionality
- Working and verified functionality
- Current blockers
- Remaining priorities
- Important file paths
- Relevant commands
- Next implementation step

This is important because I may continue this project across multiple Claude conversations.

For each meaningful engineering decision, document:

- Problem
- Selected approach
- Reasoning
- Alternatives considered
- Trade-offs
- Known limitations

INTERVIEW_NOTES.md should explain how I can discuss the project honestly.

Distinguish my existing engineering experience, AI-assisted implementation, independently understood concepts and areas where I am still developing practical experience.

Do not describe this project as production experience with actual airline systems.

## 16. Time constraints and prioritization

I may have substantially less than one month before being interviewed.

Prioritize a working application demonstrating important concepts over comprehensive feature coverage.

My primary priorities are:

1. Complete frontend-backend-database integration.
2. Functional flight search.
3. Authenticated alert CRUD.
4. Analytics implementation and accuracy.
5. Frontend performance and optimization.
6. Understanding and explaining the implementation.
7. Deployment where feasible.

Background processing, AWS infrastructure, experimentation and advanced scaling are secondary to the working core.

If a feature becomes unexpectedly complicated, explain the blocker and choose a smaller implementation that still demonstrates the relevant engineering concept.

Do not silently substitute simulated functionality for completed production integrations.

## 17. First task

Begin with Phase 1.

Provide:

1. A concise overview of the proposed architecture.
2. Your selected technology and database access approach.
3. The initial project folder structure.
4. The minimal database schema required for flight search.
5. The API contract for flight search.
6. The development prerequisites.
7. Exact Windows-compatible setup commands.
8. The first implementation batch.
9. Exact instructions for running and testing the application.
10. The first important files I should inspect and understand.

Make the first milestone as small and achievable as possible: a user searches for simulated reward flights in the frontend, the NestJS backend queries PostgreSQL, and the frontend displays the returned results.

Do not implement the entire project in one enormous batch.

Proceed incrementally, prioritizing working, verifiable functionality.
