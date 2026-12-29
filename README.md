# EventFlow

**INSAT · Enterprise architecture and information systems integration**

EventFlow is a fictional Tunisian event organizer. Today, Sales waits for an email from Finance before issuing a ticket. This project explores how the two departments can automate ticket purchases and refunds while keeping their existing applications.

**Status** — Architecture planning. The first five report chapters are available for review. The services and workflows are not runnable yet.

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

Empty directories reserve space for upcoming milestones. Docker Compose instructions and example environment settings will be added alongside the first runnable components.
