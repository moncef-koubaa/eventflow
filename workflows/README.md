# EventFlow in Camunda 8

The two executable BPMN models call Mule through Camunda's REST connector. [Purchase](ticket-purchase.bpmn) verifies the customer, creates a reservation, matches the payment and issues a ticket. [Refund](ticket-refund.bpmn) checks eligibility and the original payment, requests approval when needed, then suspends the ticket before sending money. The manager's [decision form](approval.form) deploys with the models.

## Run locally on Ubuntu x86-64

This integration milestone uses Camunda 8 Run directly on the host, with its bundled Connectors and H2 storage. The models use loopback addresses for both Mule listeners. The later Docker deployment must adapt these addresses. Keep this demo on a private machine with simulated data. The development REST API permits unauthenticated calls.

1. Start the [Node services and both Mule runtimes](../integration/README.md). Keep JDK 17 for Mule.
2. Install OpenJDK 21 for Camunda if needed. In a separate terminal, use a new empty directory and run the following commands.

```bash
curl -fL https://github.com/camunda/camunda/releases/download/8.9.33/camunda8-run-8.9.33-linux-x86_64.tar.gz -o c8.tgz
echo '5d5f32d7f4be71d3f0c3edc098e80b50a317dcfc9997556beb99b2e28d734635  c8.tgz' | sha256sum -c - && tar xzf c8.tgz
cd c8run-8.9.33
export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64
export JAVA_TOOL_OPTIONS="-XX:ActiveProcessorCount=3 -Xmx1300m"
export SERVER_ADDRESS=127.0.0.1
./c8run start
```

3. Wait for healthy services. From the EventFlow repository root deploy both models and the form together.

```bash
bash workflows/deploy.sh
node workflows/demo.mjs
```

4. Open [Tasklist](http://localhost:8080/tasklist) with the local demo credentials (username and password are both demo). Select **Review refund** for the ticket printed by the script, assign it to yourself if prompted, choose a decision and complete the task.
5. Open [Operate](http://localhost:8080/operate) and find the refund process instance using the printed key. Run the curl command printed by the demo to inspect the ticket. Approval should produce REFUNDED. Rejection should leave it VALID.
6. Run `node tests/camunda.mjs` to repeat the automated scenarios below. The test completes only the review tasks it creates. It writes synthetic demo records with unique identifiers.
7. From the Camunda installation directory use `./c8run stop`. Stop the two Mule consoles and Node with Ctrl+C.

## Observed results

Both runs used Camunda 8 Run 8.9.33, its REST connector, two Mule 4.9.0 runtimes and the five local services. The test checks the end event and the business state. It submits manager decisions using the user task API. Browser interaction with the form remains a rehearsal step.

| Scenario | Observed result |
| --- | --- |
| €150 declined | Reservation cancelled, no ticket issued |
| €500 refund | Completed without review, repeat rejected |
| €600 approved | Review created, ticket refunded and reservation cancelled |
| €600 rejected | Ticket valid, reservation confirmed |
| Simulated refund failure | Ticket restored to valid |
| Event in 24 hours | Ineligible, ticket unchanged |
| Ticket scanned during review | Suspension rejected, ticket remains used |
| Missing ticket | Missing-ticket end event |

A definitive failure is different from a timeout. A failed refund result triggers reactivation. A transport failure retries with the same refund identifier. If retries run out, check the incident in Operate and reconcile with Finance before intervening. The test suite does not inject a network failure.

[Camunda 8 Run installation guide](https://docs.camunda.io/docs/8.9/self-managed/quickstart/developer-quickstart/c8run/install-start/)
