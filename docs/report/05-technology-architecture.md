# 5. Technology architecture

## 5.1 Deployment on one Ubuntu laptop

![Archi view 06 showing the gateway, workflow engine, connectors, two Mule runtimes and five Node services](../../architecture/diagrams/to-be/technology.png)

The green nodes in view 06 represent the proposed deployment. Arrows show who initiates communication. The REST connector runtime requests work from Camunda, calls the appropriate Mule endpoint and reports the result. This explains the upward arrow between Connectors and Camunda.

| Component | Location | Responsibility |
| --- | --- | --- |
| Kong Gateway | Docker, port 8000 | Expose the workflow entry point through a declarative configuration without a gateway database. |
| Camunda 8 and Connectors | Docker, Camunda UI on 8080 | Coordinate BPMN processes, pause for approval in Tasklist and show progress in Operate. |
| Sales Mule 4 | Local runtime on 8081 | Route customer, booking and ticket requests. Convert prices in euros to integer cents. |
| Finance Mule 4 | Local runtime on 8082 | Translate the shared payment request into the accounting application's field names. |
| Five Express services | Docker, ports 3101–3105 | Simulate existing applications using TypeScript and one persistent SQLite file per service. |

## 5.2 Deployment decisions

Two independent Mule runtimes keep departmental configuration separate and match the integration approach taught in the labs. Each needs its own installation directory and listener port. Anypoint Studio is a development tool. The demonstration should run without the editor open.

The lightweight Camunda configuration uses H2 for secondary storage. SQLite serves a different purpose. Each business service owns its own records and can restart without losing them. Running one process per service avoids concurrent writers from multiple replicas.

The first implementation milestone runs the five business services directly with Node.js. For the planned container deployment, publish the business ports on the host loopback interface for Mule. The connector container will need a reachable host address for Mule on Linux. Its own localhost points back to the container. Test both directions before the live demonstration.

## 5.3 Acceptance criteria

Verify that Sales converts €150 into 15,000 cents and Finance preserves the reservation reference. Then exercise a €600 refund, checking both manager approval and ticket suspension before money moves. Record observed memory use under load. A single laptop provides no redundancy, so this design is limited to a local demonstration with simulated financial operations.

References: [Mule runtime installation](https://docs.mulesoft.com/on-premises/4.11/runtime-installation-task), [Camunda lightweight setup](https://docs.camunda.io/docs/8.9/self-managed/quickstart/developer-quickstart/docker-compose/), [Kong deployment options](https://developer.konghq.com/gateway/deployment-topologies/).
