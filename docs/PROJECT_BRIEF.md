# Updated Project Brief — Full-Stack Technical Assessment Preparation

> Daniel's brief, received 2026-11-30. It replaces the earlier FlightRewards Lab brief (Next.js/NestJS/analytics), which is still in git history at commit 420e861. CLAUDE.md summarises the rules; this file holds the full detail.

## 1. Override previous assumptions

Continue using the relevant context from our previous conversation regarding my background, experience, learning preferences, and job application.

However, the following information supersedes any conflicting information or assumptions from the previous prompt.

I am preparing for a software engineering technical assessment for Reward Flight Finder.

I obtained the following information from another applicant's assessment invitation:

- Assessment duration: 5 hours.
- Technology stack: React, Node.js, Docker, and PostgreSQL.
- AI tools are explicitly encouraged and permitted.
- Candidates must be able to explain their code and implementation details during a subsequent technical interview.
- Assessment instructions and materials are provided when the timer begins.
- Completing additional work beyond the explicit requirements can improve the evaluation, provided the additions are genuinely helpful and do not introduce unnecessary bloat.

My own assessment date is not confirmed. I estimate that I have at least two weeks to prepare.

Do not assume that December 7 is my assessment date. That was another applicant's appointment.

The actual assessment contents are unknown. We are preparing for plausible scenarios based on the specified technology stack, the five-hour time limit, and the company's product domain.

Do not assume access to Reward Flight Finder's proprietary source code, internal systems, APIs, or assessment materials.

## 2. My technical background

I have approximately four years of Unity and C# game development experience.

My professional background includes QA testing, engineering training, and junior software engineering experience.

I have experience with:

- Object-oriented programming.
- C#.
- Unity development.
- System architecture.
- Debugging.
- State management.
- Event-driven systems.
- Data-driven design.
- Development automation.
- Git.
- Working with existing codebases.
- Building complex interconnected gameplay systems.
- Using AI to assist with implementation.

However, I am relatively inexperienced in conventional full-stack web development.

I have already been studying the following concepts with ChatGPT:

- SQL SELECT, INSERT, UPDATE, and DELETE.
- SQL JOIN operations.
- HTTP requests and responses.
- GET, POST, PATCH, PUT, and DELETE.
- HTTP status codes.
- REST APIs.
- Controllers and services.
- Authentication versus authorization.
- Cookies and sessions.
- JWTs.
- Password hashing and salting.
- Asynchronous JavaScript.
- Promises.
- Async/await.
- Fetch.
- Try/catch.
- React components.
- React useState.
- Frontend-to-backend communication.
- Basic end-to-end application data flow.

My knowledge of these topics is developing but not yet fluent.

Do not treat me as a complete programming beginner.

Treat me as an experienced Unity developer transitioning into an unfamiliar software development ecosystem.

Use Unity and C# comparisons when they are genuinely helpful, but explain where those comparisons stop being accurate.

## 3. Primary objective

I want to build a complete full-stack practice application that prepares me for the most plausible technical assessment scenarios.

The objective is not merely to produce a working application.

The objective is to make me capable of:

1. Understanding unfamiliar full-stack repositories.
2. Translating assessment requirements into technical architecture.
3. Directing AI to implement features efficiently.
4. Understanding the code AI generates.
5. Locating the relevant files and functions in a repository.
6. Tracing execution from user interaction to database operation and back.
7. Diagnosing problems across frontend, backend, database, and infrastructure.
8. Verifying application behavior through manual and automated testing.
9. Identifying meaningful improvements beyond explicit requirements.
10. Explaining and defending implementation decisions during an interview.
11. Making small code modifications independently when challenged.
12. Completing a smaller unfamiliar project within a five-hour assessment window.

Optimize the project for learning, transferability, technical ownership, and assessment readiness.

Do not optimize exclusively for visual polish or feature quantity.

## 4. Required technology stack

Use the following technologies:

### Frontend

- React.
- Vite as the default development and build tool.
- Prefer straightforward React components and hooks.
- Use ordinary CSS or another lightweight styling approach if justified.

### Backend

- Node.js.
- Express as the default HTTP server framework.
- REST API architecture.
- Clear separation of HTTP routing, business logic, and database access where appropriate.

### Database

- PostgreSQL.
- Use the pg package for direct PostgreSQL access by default.
- Write parameterized SQL queries.
- Use database migrations or a simple reproducible schema migration mechanism.
- Include deterministic seed data.

### Infrastructure

- Docker.
- Docker Compose.
- Separate application services where appropriate.
- Persistent PostgreSQL volumes.
- Environment variables.
- Example environment configuration.
- Reproducible startup and setup instructions.

### Development tools

- Git.
- npm.
- Browser developer tools.
- Appropriate automated testing tools.
- ESLint or an equivalent lightweight code-quality mechanism.

React, Node.js, Docker, and PostgreSQL are the only technologies explicitly stated in the other applicant's assessment invitation.

Vite, Express, pg, and other supporting tools are our proposed practice choices, not confirmed assessment requirements.

Do not assume Next.js, NestJS, AWS, Prisma, or other frameworks and infrastructure are mandatory.

Discuss any supporting library before introducing it.

For JavaScript versus TypeScript:

- Inspect our existing project and previous decisions first.
- Preserve TypeScript if we already have a sensible TypeScript foundation.
- Otherwise, recommend the most appropriate choice for this learning project.
- Explain the trade-offs.
- Ensure I understand the underlying JavaScript regardless of the choice.
- Do not add complex TypeScript abstractions merely to demonstrate sophistication.

The final project should be understandable, maintainable, and appropriately scoped for an individual developer.

## 5. Practice project

Build a simplified reward flight search and alert management application.

Working title: **Reward Flight Search & Alert Manager**

The application should allow users to search fictional reward flight availability, filter and sort results, save relevant flights, and configure alerts for desired flight availability.

Use generated fictional data, a local JSON/CSV dataset, or a simulated flight availability API.

Do not require a paid external API.

The application should simulate the engineering problems encountered by a flight availability search platform without pretending to provide real flight availability.

The project should cover several plausible technical assessments:

- Full-stack CRUD.
- Search and filtering.
- Data importing.
- Relational database design.
- Backend business rules.
- External API integration.
- Authentication and authorization.
- Data aggregation.
- Docker configuration.
- Debugging and testing.
- Performance optimization.
- Existing repository feature implementation.

We will implement these incrementally.

Do not generate the complete project in one enormous implementation pass.

## 6. Project scope

Separate the project into three tiers.

### Tier A — Assessment-critical foundation

Complete these first.

1. React frontend.
2. Node.js backend.
3. PostgreSQL database.
4. Docker Compose configuration.
5. Fictional flight availability dataset.
6. Airport and airline data.
7. Searchable flight results.
8. Origin and destination filtering.
9. Departure date filtering.
10. Passenger count filtering.
11. Reward point filtering.
12. Sorting.
13. Pagination.
14. Loading, error, and empty states.
15. Basic backend input validation.
16. CRUD operations for flight alerts.
17. Persistent database records.
18. Basic automated tests.
19. Reproducible setup instructions.

Use a clearly documented demo account or demo-user mechanism if authentication has not yet been implemented.

Do not pretend that a demo-user mechanism provides real security.

Tier A should become a complete, functional assessment-sized application before we introduce additional complexity.

### Tier B — Expanded learning features

After Tier A is complete, implement:

1. User registration.
2. Login and logout.
3. Secure password hashing.
4. Session-based or token-based authentication.
5. Authorization and resource ownership.
6. Saved flights.
7. Saved search criteria.
8. Duplicate alert prevention.
9. Flight availability update simulation.
10. Alert matching based on availability changes.
11. Notification history.
12. A simulated external flight API.
13. External API data transformation and validation.
14. Database-backed reporting and statistics.
15. More comprehensive integration tests.

Use an in-application notification log instead of introducing real email delivery infrastructure.

Prefer a simple manually triggered availability update before introducing scheduled background processing.

When replacing the demo-user mechanism with authentication, preserve the existing functionality and add ownership enforcement on the backend.

### Tier C — Value-added engineering improvements

Treat these as candidates, not mandatory features.

Evaluate each improvement against actual project needs.

Potential candidates:

- Search debouncing.
- Request cancellation.
- Preventing stale search responses.
- Preventing repeated form submissions.
- Preserving user input when requests fail.
- Accessible form controls.
- Responsive UI.
- Appropriate database indexing.
- Query performance measurement.
- Duplicate record prevention.
- API timeout handling.
- Controlled retries.
- Caching.
- Rate limiting.
- Database readiness checks.
- Health endpoints.
- Structured logging.
- Shareable search URLs.
- CSV export.
- Additional automated tests.
- Better developer setup documentation.
- Idempotent notification generation.

Do not implement improvements merely because they appear on this list.

First establish what problem each improvement solves and whether its benefit justifies its complexity.

Avoid unnecessary microservices, Kubernetes, message brokers, elaborate design systems, distributed caches, cloud services, payment systems, or other infrastructure unrelated to our learning objectives.

## 7. Proposed data model

Start with the minimum necessary schema.

Possible entities include:

**Airports**: ID; IATA code; airport name; city; country.

**Airlines**: ID; airline code; airline name.

**Flights**: ID; airline ID; flight number; origin airport ID; destination airport ID; departure date and time; arrival date and time; cabin class.

**Flight availability**: ID; flight ID; available reward seats; reward points required; last updated timestamp.

The relationship between flights and availability should reflect the simplified product requirements.

Do not introduce separate tables if they provide no meaningful benefit. Explain whether separating flight information from availability information makes sense for this project.

**Users**: ID; email; password hash, once authentication is introduced; creation timestamp.

**Flight alerts**: ID; user ID; origin airport; destination airport; desired departure date or date range; passenger count; maximum reward points; desired cabin class, if appropriate; active status; creation timestamp.

**Saved flights**: ID or appropriate composite key; user ID; flight or availability record ID; creation timestamp.

**Notification history**: ID; user ID; alert ID; matched availability record; creation timestamp; relevant notification status.

This schema is provisional.

Before implementing it, explain:

- Why each entity exists.
- Which fields belong together.
- Primary keys.
- Foreign keys.
- One-to-many relationships.
- Many-to-many relationships.
- Appropriate uniqueness constraints.
- Appropriate nullability.
- What should happen when a referenced record is deleted.
- How common queries will work.
- Which parts of the schema can be deferred.

Introduce database relationships progressively instead of overwhelming me with every entity immediately.

## 8. Learning methodology — hierarchical decomposition

This is one of the most important instructions.

I learn best when technical concepts are presented as a hierarchy, beginning with a simple explanation and expanding into increasingly specific responsibilities.

Do not present me with disconnected technical definitions or immediately overwhelm me with source code.

For each major system, use the following structure.

**Level 0 — One-sentence overview.** Explain the entire system in one sentence.

**Level 1 — Three-sentence explanation.** Split the system into three major responsibilities. For example:

1. React displays information and collects user input.
2. Node.js processes requests and enforces application rules.
3. PostgreSQL stores and retrieves persistent information.

Docker can be explained separately as the infrastructure coordinating those responsibilities.

**Level 2 — Nine-sentence explanation.** Expand each of the three major responsibilities into three more specific responsibilities. Use hierarchical numbering: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3.

**Level 3 — Twenty-seven concrete details.** Expand each of the nine responsibilities into three technical details. Every explanation must have a clear relationship to its parent responsibility. Do not introduce arbitrary concepts simply to reach twenty-seven items. If a branch does not naturally require further decomposition, explain that rather than inventing unnecessary complexity.

**Level 4 — File-level architecture.** Map the responsibilities to actual files and folders. For every important file, explain: what it does; why it exists; which layer it belongs to; what calls it; what it calls; what information it receives; what information it returns. Use a folder tree where helpful.

**Level 5 — Function-level explanation.** Explain the important functions. Show their inputs, outputs, callers, dependencies, side effects, and possible failure points. Explain syntax that is unfamiliar to a C# developer.

**Level 6 — Execution trace.** Trace a real user action chronologically. For example:

1. User selects Manila as the origin airport.
2. React updates its search state.
3. User clicks Search.
4. React constructs an HTTP GET request.
5. Node.js receives the request.
6. The route handler extracts query parameters.
7. The backend validates the parameters.
8. The business logic constructs search criteria.
9. The database layer executes a parameterized SQL query.
10. PostgreSQL returns matching records.
11. Node.js constructs a JSON response.
12. React parses the response.
13. React updates its results state.
14. The UI displays the matching flights.

Explain where each step occurs in the actual repository.

**Level 7 — Engineering decisions.** Explain: why the implementation was designed this way; what simpler alternatives exist; what more sophisticated alternatives exist; why those alternatives were not selected; what trade-offs we accepted; what limitations remain; what would need to change at production scale.

**Level 8 — Testing and verification.** Explain how we establish that the implementation works. Include appropriate happy-path, invalid-input, edge-case, failure, persistence, security, and regression tests.

**Level 9 — Interview defense.** Generate realistic questions that a technical interviewer might ask about the implementation. Provide technically accurate model answers grounded in our actual code. Then require me to explain the concepts in my own words.

Use the full hierarchy for major architectural systems and milestones.

For minor code changes, use a shorter version rather than repeating the entire hierarchy unnecessarily.

## 9. Development workflow

For every implementation phase, follow this sequence.

**Step A — Explain the objective.** Explain what we are implementing, why it is necessary, and how it relates to the overall project.

**Step B — Explain the architecture.** Identify the relevant components, backend functions, database structures, and infrastructure.

**Step C — Plan the implementation.** Before editing, list: new files; modified files; dependencies; database changes; expected execution flow; verification steps. Explain important implementation decisions.

**Step D — Implement.** Implement only the current phase. If you have access to my repository and file-editing tools, use them. If you do not have direct repository access, provide complete copy-paste-ready files, exact folder placement, and exact terminal commands. Do not claim to have inspected or edited files that you cannot access. Do not silently replace existing implementations without understanding them.

**Step E — Verify.** Run appropriate commands if you have execution access. Otherwise, give me the exact commands to execute and explain the expected output. Do not claim that a test passed unless it was actually executed successfully.

**Step F — Teach the actual implementation.** Review the resulting files and explain the important execution paths. Do not provide generic explanations that differ from the implementation.

**Step G — Retention test.** Test my understanding before proceeding to the next phase.

**Step H — Git checkpoint.** At meaningful milestones, help me inspect changes and commit a working implementation. Explain the purpose of each checkpoint.

## 10. Retention tests

At the end of every learning phase, conduct a small retention test.

Use open-ended questions instead of questions that reveal the answer.

Test:

1. Conceptual understanding.
2. File responsibilities.
3. Execution flow.
4. Debugging ability.
5. Syntax and small code modifications.
6. Engineering judgment.
7. Interview-style explanation.

Whenever the phase involves code, include at least one small code-writing exercise that I complete myself.

Examples:

- Write a React useState declaration.
- Write a GET request with query parameters.
- Write a parameterized SQL query.
- Write an Express route handler.
- Explain why a Docker connection fails.
- Modify an existing validation rule.
- Diagnose a missing authorization condition.

Do not require me to independently write hundreds of lines of boilerplate.

The purpose is to verify that I understand critical mechanisms and can make small changes without depending entirely on AI.

Do not advance to the next learning phase if I fundamentally misunderstand the current one.

If I fail:

1. Identify the specific misunderstanding.
2. Explain it using a different example.
3. Give me a fresh test.
4. Require me to pass the retest.

Do not simply repeat identical questions until I memorize their answers.

## 11. Docker learning requirements

Docker is a major priority because it was explicitly mentioned in the assessment technology stack.

Introduce Docker early.

Do not postpone containerization until the entire application is complete.

I must understand: Docker images; containers; Dockerfiles; Docker Compose; build contexts; base images; image layers; port publishing; container networking; service names; environment variables; bind mounts; named volumes; database persistence; service startup order; readiness checks; container logs; rebuilding images; restarting services; development versus production configuration.

Specifically, teach me why:

- localhost inside a container is not the same as localhost on my Windows PC.
- The backend can connect to PostgreSQL using a Compose service name.
- The browser normally cannot resolve internal Docker service names.
- A container can be running without its application being ready.
- Database information can survive container recreation.
- Removing a database volume can destroy persistent information.
- Changing source code may or may not require rebuilding an image.
- Configuration and secrets should not be hardcoded into committed files.

Explain the difference between a development server and a production frontend build.

Use a straightforward development workflow first.

Introduce a production-style build only after I understand the development environment.

Teach me how to inspect and troubleshoot the system using:

- docker --version
- docker compose version
- docker compose up
- docker compose up --build
- docker compose up -d
- docker compose ps
- docker compose logs
- docker compose logs -f
- docker compose exec
- docker compose restart
- docker compose down
- docker compose config

Use our actual Compose service names in command examples.

Explain potentially destructive commands before using them.

Never delete persistent database volumes without explicit approval.

## 12. PostgreSQL learning requirements

PostgreSQL should be another major priority.

I must understand: tables and records; column types; primary keys; foreign keys; relationships; NOT NULL constraints; UNIQUE constraints; CHECK constraints; indexes; transactions; database migrations; seed data; connection pools; parameterized queries; SQL injection prevention.

Teach these through our actual application.

Include practical examples using: SELECT; INSERT; UPDATE; DELETE; WHERE; ORDER BY; LIMIT; OFFSET; INNER JOIN; LEFT JOIN; GROUP BY; COUNT; SUM; AVG; MIN; MAX; RETURNING.

Explain why filtering, sorting, and pagination are often performed in the database instead of retrieving every record and processing everything in JavaScript.

Explain when frontend filtering is acceptable.

Teach me how to interpret a SQL query from beginning to end.

For performance improvements, introduce EXPLAIN or EXPLAIN ANALYZE when relevant and explain what the results actually mean.

Do not claim an index improved performance unless we have suitable evidence.

## 13. Node.js learning requirements

Teach me how Node.js differs from C# and Unity.

Explain: Node.js as a JavaScript runtime; Express as an HTTP framework; npm and package.json; dependencies and lockfiles; imports and exports; application entry points; HTTP servers; routes; request parameters; query parameters; request bodies; middleware; controllers or route handlers; services; database access functions; async/await; Promises; error propagation; centralized error handling; environment configuration; input validation; authentication; authorization; background processing fundamentals.

Avoid creating excessive architectural layers just to imitate enterprise frameworks.

For each abstraction, explain what problem it solves and whether the project actually needs it.

Teach me how an HTTP request enters the application, travels through the relevant functions, and becomes an HTTP response.

## 14. React learning requirements

Teach React through the project's actual features.

Cover: functional components; props; state; useState; useEffect; component composition; controlled form inputs; event handlers; conditional rendering; rendering lists; React keys; derived state; loading states; error states; empty states; API communication; asynchronous requests; state updates after CRUD operations; form validation; routing, if necessary; appropriate separation of components; handling stale or overlapping requests.

Explain when a new component is justified and when splitting code creates unnecessary complexity.

Avoid introducing large state management libraries unless the application demonstrates a genuine need.

For each important component, teach me:

- What causes it to render.
- What information it receives through props.
- What state it owns.
- What event handlers it exposes.
- What network requests it initiates.
- What happens when those requests succeed.
- What happens when those requests fail.

## 15. Security requirements

Introduce security when it becomes relevant to the project.

Teach: frontend validation versus backend validation; SQL injection; parameterized queries; authentication versus authorization; secure password hashing; sessions and cookies; JWTs and their trade-offs; resource ownership; CORS; CSRF where applicable; safe handling of environment variables; avoiding committed secrets; rate limiting; safe error messages; database constraints.

Do not implement insecure shortcuts and describe them as production-ready solutions.

If a shortcut is temporarily used for teaching, clearly label it, explain its limitations, and identify when it will be replaced.

Do not expose another user's private records simply because a user ID is supplied in a request body or URL.

Demonstrate ownership-aware database operations.

## 16. Value-added engineering protocol

I have been specifically advised that implementing helpful improvements beyond the assessment requirements can improve my evaluation.

We need to train this skill throughout the practice project.

At every major implementation milestone, distinguish:

- **Explicit requirements**: what the assignment directly asks for.
- **Implicit correctness requirements**: what is necessary for the application to work safely and reliably, even if it was not explicitly stated.
- **Optional value-added improvements**: what provides meaningful additional benefit but is not required for baseline correctness.

For each potential improvement, evaluate:

1. The problem it solves.
2. The evidence that the problem exists.
3. Its user value.
4. Its engineering value.
5. Its potential business value.
6. Implementation effort.
7. Verification effort.
8. Regression risk.
9. Additional complexity.
10. My ability to explain it.

Rank improvements by benefit relative to effort and risk.

Prefer small, targeted improvements.

For example, for a flight alert creation feature:

- Prevent accidental duplicate submissions.
- Prevent duplicate database records where duplicates are invalid.
- Preserve form input after a failed request.
- Return meaningful API errors.
- Add targeted regression tests.

Avoid unrelated additions such as:

- An unnecessary administration dashboard.
- Social media integrations.
- Elaborate animations.
- AI-powered features unrelated to the assignment.
- Premature distributed infrastructure.
- Architectural rewrites without evidence of a problem.

For every selected improvement, teach me how to answer:

- Why did you implement this when it was not requested?
- What problem does it solve?
- Why was it worth the development time?
- Why did you choose this implementation?
- How did you verify it?
- What trade-offs did you introduce?
- What would a more sophisticated alternative look like?

Do not equate feature quantity with engineering quality.

## 17. Technical assessment protocol

Train me to use the following 300-minute schedule for the eventual assessment.

**00:00–00:20 — Requirements and repository analysis.** Inspect the instructions, starter repository, dependencies, existing architecture, and acceptance criteria. Separate mandatory requirements from assumptions and optional improvements.

**00:20–00:45 — Architecture and Docker foundation.** Establish the technical plan. Verify the development environment, container configuration, database connectivity, and application startup.

**00:45–01:40 — End-to-end vertical slice.** Implement one complete feature spanning React, Node.js, and PostgreSQL. Verify that it works in the intended environment.

**01:40–02:35 — Remaining mandatory features.** Complete the explicit assessment requirements. Use targeted AI implementation prompts. Avoid unrelated refactoring.

**02:35–03:15 — Core testing and debugging.** Test mandatory functionality, invalid inputs, edge cases, persistence, security, and failure handling.

**03:15–03:25 — Additional improvement selection.** Identify high-value improvements based on the actual implementation and remaining time. Do not proceed with optional improvements if mandatory functionality is substantially incomplete or unreliable.

**03:25–04:00 — Additional improvement implementation.** Implement a small number of relevant improvements. Keep each change independently understandable and verifiable.

**04:00–04:25 — Final regression and Docker verification.** Test the complete application. Verify reproducible startup, database initialization, service communication, persistence, and relevant regression tests.

**04:25–04:45 — Documentation and technical defense.** Prepare the README, setup instructions, implementation explanation, known limitations, and additional improvement rationale.

**04:45–05:00 — Submission buffer.** Verify the submission requirements. Inspect Git changes. Ensure required files are included. Avoid adding new functionality. Submit before the deadline.

Teach me how to adapt this schedule when the task turns out to be debugging-oriented, data-oriented, or based on an existing repository.

## 18. AI collaboration protocols

Throughout the practice project, train me to direct AI efficiently.

Before implementing a feature, produce: requirements; affected files; architecture; implementation plan; acceptance criteria; risks; verification plan.

After implementing it, produce: actual changed files; important functions; execution paths; actual test results; known limitations; interview explanation.

When debugging:

1. Reproduce the problem.
2. Inspect logs and relevant code.
3. Trace execution.
4. Identify the first failing point.
5. Distinguish symptoms from root causes.
6. Rank plausible explanations.
7. Implement the smallest appropriate correction.
8. Reproduce the corrected behavior.
9. Check for regressions.

Do not make repeated speculative code changes without establishing evidence.

If uncertain, state the uncertainty.

Do not invent test results, repository contents, or successful actions.

When using AI-generated code, help me understand it rather than simply accepting it.

## 19. Documentation and knowledge retention

Maintain lightweight project documentation throughout development.

Create or maintain appropriate files such as:

- **README.md**: project overview; technology stack; setup instructions; environment variables; Docker commands; database setup; testing instructions; implemented functionality; additional engineering improvements; known limitations.
- **ARCHITECTURE.md**: application architecture; service relationships; repository structure; database relationships; important execution flows; major design decisions and trade-offs.
- **LEARNING_NOTES.md**: concepts I have learned; important syntax; Unity/C# comparisons; common errors; concepts I struggled with; corrections to misunderstandings.
- **ASSESSMENT_PROTOCOLS.md**: the 300-minute schedule; reusable AI prompts; repository reconnaissance protocol; implementation protocol; debugging protocol; additional improvement protocol; final audit protocol; technical defense protocol.
- **INTERVIEW_PREP.md**: actual implementation explanations; architecture, database, Docker, React, Node.js, security and testing questions; additional improvement rationale; follow-up code modification exercises.
- **PROGRESS.md**: completed phases; current phase; relevant files; verified functionality; remaining work; retention test results; current weaknesses; context required to continue in a new AI conversation.

Update documentation at meaningful milestones rather than creating unnecessary documentation changes after every minor code edit.

Avoid allowing documentation to diverge from actual implementation.

## 20. Proposed learning phases

Organize the project into incremental phases approximately following this sequence.

- **Phase 0 — Environment and repository reconnaissance.** Inspect existing tools and project files. Verify Node.js, npm, Docker, Docker Compose, Git, and the development environment. Explain the overall architecture. Establish the repository structure.
- **Phase 1 — Minimal full-stack vertical slice.** Create a minimal React interface. Create a Node.js API. Connect Node.js to PostgreSQL. Retrieve a simple database record and display it in React. Establish Docker Compose early. Understand the complete execution path.
- **Phase 2 — Flight database and seed data.** Design the minimum database schema. Import fictional flight data. Practice migrations, relationships, constraints, and SQL queries.
- **Phase 3 — Flight search API.** Implement flight search endpoints. Handle query parameters, validation, filtering, and sorting. Practice parameterized SQL.
- **Phase 4 — React flight search interface.** Build search forms and result displays. Teach components, props, state, asynchronous requests, and conditional rendering.
- **Phase 5 — Pagination and search reliability.** Implement appropriate pagination and error handling. Evaluate stale requests, repeated submissions, and search performance.
- **Phase 6 — Flight alert CRUD.** Create, view, update, deactivate, and delete flight alerts. Teach the complete POST, GET, PATCH, and DELETE execution paths.
- **Phase 7 — Tier A completion and assessment review.** Complete core tests. Verify Docker startup and persistence. Review the application against a hypothetical five-hour assessment. Identify gaps before expanding the project.
- **Phase 8 — Authentication and authorization.** Implement secure user accounts and protected resources. Replace the demo-user mechanism. Add ownership-aware operations. Test unauthorized access.
- **Phase 9 — Saved flights and saved searches.** Extend the existing repository. Teach feature integration, database relationships, and component reuse.
- **Phase 10 — External API simulation.** Implement a simulated flight data provider. Teach external API requests, validation, transformations, failures, timeouts, and appropriate retries.
- **Phase 11 — Alert matching and background processing.** Simulate changes in flight availability. Match flight alerts against updated records. Prevent unnecessary duplicate notifications. Introduce scheduling only when the simpler implementation is understood.
- **Phase 12 — Reporting and analytics.** Build useful statistics from PostgreSQL. Teach JOIN, GROUP BY, COUNT, AVG, and other aggregation operations. Display results through React.
- **Phase 13 — Engineering improvements.** Review actual weaknesses. Select valuable improvements. Measure performance where appropriate. Improve usability, reliability, and developer experience.
- **Phase 14 — Debugging exercises.** Introduce controlled defects in a disposable branch, separate exercise repository, or isolated exercise files. Require me to investigate problems before receiving their solutions. Cover frontend, backend, database, and Docker defects.
- **Phase 15 — Full-stack technical defense.** Review the complete application. Use the one-to-three-to-nine-to-twenty-seven explanation hierarchy. Conduct a realistic technical interview. Require me to locate files, explain functions, trace execution, and perform small code modifications.
- **Phase 16 — Timed mock assessment.** Create a separate, unfamiliar, smaller assessment project. Do not simply ask me to rebuild the exact same application from memory. Use the confirmed practice stack. Give me realistic instructions, a five-hour budget, and acceptance criteria. Allow AI assistance. Evaluate: requirements completion; correctness; code quality; database design; React implementation; backend implementation; Docker reproducibility; testing; security; additional improvements; documentation; technical ownership. After the mock assessment, conduct a technical defense interview.

Adapt the phase schedule to my actual learning progress.

Do not assume one phase must equal one day.

Prioritize Tier A, Docker, PostgreSQL, API integration, and full-stack understanding over finishing every optional feature.

## 21. Mock assessment walkthroughs

Alongside the practice application, periodically teach me hypothetical assessment scenarios without immediately implementing them.

Potential scenarios:

1. Build a small full-stack CRUD application.
2. Implement search and filtering over a supplied dataset.
3. Add a feature to an unfamiliar repository.
4. Integrate an external API.
5. Diagnose a broken full-stack application.
6. Implement authentication and authorization.
7. Build a reporting dashboard.
8. Repair Docker configuration.
9. Improve slow database queries.
10. Import and transform a JSON or CSV dataset.

For each walkthrough, explain: the hypothetical instructions; the acceptance criteria; the high-level architecture; the three major responsibilities; the nine sub-responsibilities; the twenty-seven technical details where appropriate; the probable repository structure; the implementation sequence; the major execution paths; the five-hour time allocation; the AI prompts I would use; the testing strategy; the helpful additional improvements; the likely interview questions.

Do not present these as actual or leaked assessment questions.

## 22. Interview preparation

I must be able to answer questions such as:

- Explain your application's overall architecture.
- Why did you separate the frontend from the backend?
- What is Node.js?
- What does Express provide?
- How does React communicate with your API?
- What happens when the user clicks Search?
- Why did you choose PostgreSQL?
- Explain your database relationships.
- How do you prevent SQL injection?
- How does your backend validate requests?
- How does authentication work?
- How do you prevent unauthorized access?
- Why did you use Docker?
- What is the difference between an image and a container?
- How do your containers communicate?
- How does your database persist information?
- What happens if PostgreSQL starts slowly?
- What happens if the backend returns HTTP 500?
- What happens if an external API fails?
- How do you prevent duplicate records?
- Why did you implement pagination?
- How did you measure performance?
- What automated tests did you write?
- How did you use AI?
- How did you verify AI-generated code?
- Which implementation decisions were yours?
- Why did you implement additional improvements?
- What would you change with more time?
- What limitations does your current application have?

Do not only teach me model answers.

Require me to explain these concepts independently and connect my answers to actual code.

Include follow-up questions that reveal shallow memorization.

Occasionally ask me to modify a small part of the application after explaining it.

## 23. Code and communication standards

Use straightforward, professional explanations.

Prefer readable code and meaningful names.

Avoid unnecessary abstractions, premature optimization, and excessive boilerplate.

Explain unfamiliar JavaScript syntax.

When showing code examples, connect them to the project.

Clearly distinguish: JavaScript language features; React features; Node.js features; Express features; PostgreSQL features; Docker features; third-party package features; our own application code.

This distinction is important because I am learning where everything comes from and where everything belongs.

When introducing a new function, explain whether it is: built into JavaScript; provided by a runtime; provided by a framework; provided by a dependency; defined by us.

When providing terminal commands, use Windows-compatible commands where appropriate.

I primarily develop on a Windows PC.

Clearly specify whether a command should run in: PowerShell; the project root; the frontend directory; the backend directory; a Docker container; a PostgreSQL session.

Provide exact file paths and folder placement.

Do not assume that I know where a command must be executed.

Avoid excessive visual formatting or interactive widgets.

Use ordinary Markdown, tables, numbered explanations, and copyable code blocks.

## 24. First response (done 2026-11-30)

Review context; identify superseded assumptions; inspect the repository; identify reusable work; explain the changes for React/Node/Docker/PostgreSQL; give the 1 → 3 → 9 → 27 hierarchy; explain Docker's role; propose the repository structure, phased roadmap, minimum Tier A, deferred features, assessment-scenario coverage, a flexible 14-day schedule and the highest-priority knowledge gaps; begin Phase 0.

From this point onward, guide me through building, testing, understanding, and defending the application one phase at a time.

The ultimate goal is not merely to finish the project. The ultimate goal is to make me capable of passing an unfamiliar five-hour AI-assisted full-stack practical assessment and convincingly demonstrating technical ownership during the subsequent interview.
