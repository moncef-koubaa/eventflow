# EventFlow

**INSAT · Enterprise architecture and information systems integration**

EventFlow is a fictional Tunisian event organizer. Today, Sales waits for an email from Finance before issuing a ticket. This project explores how the two departments can automate ticket purchases and refunds while keeping their existing applications.

**Status** — Five local HTTP services and six ArchiMate views. Both [Mule buses](integration/README.md) are running in local tests. [Camunda purchase and refund workflows](workflows/README.md) passed eight scenarios with both buses. Kong and Docker Compose are pending.

## Run the demo on Ubuntu x86-64

From the repository root, run `bash demo.sh`. You need curl, Python 3, unzip, xz-utils and util-linux. Allow about 1.5 GB of downloads and 5 GB of free disk space on first use. Node, two JDKs, Mule and Camunda are cached locally in `.eventflow/` and `.mule/`. The launcher runs npm ci to install the locked dependencies.

Wait for **Ready!** and keep the terminal open. Sign in to [Tasklist](http://localhost:8080/tasklist) with username `demo` and password `demo`. Each launch creates a simulated €600 purchase and requests its refund. Select the matching ticket, claim the task and submit your decision. Follow the purchase and refund in [Operate](http://localhost:8080/operate).

Press Ctrl+C in the terminal to stop. Local demo data persists between runs. Startup logs are in `.eventflow/logs/`.

## Start here

1. [Company background and problem statement](docs/report/01-introduction.md) explains where tickets and refunds get delayed.
2. [Architecture principles and vision](docs/report/02-architecture-vision.md) connects those problems to requirements and proposed tests.
3. [Business architecture](docs/report/03-business-architecture.md) compares the current and proposed processes. The [ArchiMate exchange file](architecture/archimate/eventflow.xml) contains all six views.
4. [Information systems](docs/report/04-information-systems.md) maps each service to the records it owns and follows one payment across both departments.
5. [Technology architecture](docs/report/05-technology-architecture.md) describes the deployment on one Ubuntu laptop.
6. [Project checklist](docs/progress.md) tracks the remaining work against the [INSAT assignment](https://insatunisia.github.io/TP-Urbanisation/projet/).

## Planned demonstration

| Scenario | What the audience should see |
| --- | --- |
| Ticket purchase | A confirmed payment produces a ticket. A declined payment cancels the reservation. |
| Cancellation and refund | An eligible ticket is suspended during the refund. It becomes unusable after success and returns to valid status after a confirmed rejection. |

The proof of concept will simulate payments. It will cover five services across Sales and Finance, two departmental enterprise service buses (ESBs), an API gateway and a workflow engine.

## Repository guide

| Directory | Purpose |
| --- | --- |
| [docs](docs/) | English report, progress checklist, illustrations and presentation |
| [architecture](architecture/) | ArchiMate source model, exchange XML and exported diagrams of the current and proposed systems |
| [services](services/) | Customer, reservation and ticket services for Sales, plus payment and refund services for Finance |
| [integration](integration/) | Sales and Finance ESBs for routing and data conversion |
| [workflows](workflows/) | Executable purchase and refund process models in BPMN |
| [gateway](gateway/) | External API entry point |
| [tests](tests/) | Repeatable demonstration requests and expected results |

## Run the five services

Use Node.js 24.14 or newer in the 24.x series. From the repository root run

```sh
npm ci
npm run check
npm test
npm start
```

The local launcher starts five Express listeners on 127.0.0.1 in one process. Each uses its own SQLite file under data/. Stop the launcher with Ctrl+C. To run a single service in its own process use, for example, `SERVICE=tickets npm start`. The other service names are customers, reservations, payments and refunds.

In another terminal try

```sh
curl http://127.0.0.1:3101/customers/C-1
curl -H 'Content-Type: application/json' http://127.0.0.1:3102/reservations \
  -d '{"reservationId":"R-123","customerId":"C-1","eventId":"standard"}'
```

| Port | Operations |
| --- | --- |
| 3101 | GET /customers/C-1 retrieves the sample customer. |
| 3102 | POST /reservations, GET /reservations/:id and PATCH /reservations/:id/confirm or /cancel. |
| 3103 | POST /tickets, GET /tickets/:id and PATCH /tickets/:id/{use,suspend,reactivate,refund}. |
| 3104 | POST /payments and GET /payments/by-reservation/:reference. |
| 3105 | POST /refunds with a stable refundId for each attempt. Reuse it after a lost response. |

All services expose GET /health. Event codes standard, premium and vip cost €150, €500 and €600. The late sample starts in 24 hours. Other samples start in 96 hours. Use a new reservation ID for a new purchase.

### What the tests cover

[HTTP examples and assertions](tests/services.test.ts) exercise the services against temporary databases. The service tests supply their own data conversions and decisions. The separate [Mule test](tests/mule.mjs) uses real integration flows and supplies the call order for isolated bus testing. They cover duplicate ticket issuance, a refund retry after restart, the €500 approval boundary and recovery, payment decline, a late refund and simultaneous admission and suspension.

These unauthenticated demo endpoints trust caller-supplied payment, ticket and manager status. Keep them local and use synthetic data only. The integration layer must fetch authoritative records and match amounts before allowing a real workflow to act.
