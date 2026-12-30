# Two Mule 4 integration buses

Sales listens on 127.0.0.1:8081 and Finance on 127.0.0.1:8082. Both run on Mule Kernel 4.9.0 with JDK 17. Keep this teaching environment local. The services trust the caller to supply workflow decisions and use simulated payments.

## Run on Ubuntu

Install JDK 17, Python 3, curl and unzip. Use Node.js 24.14 or later in the 24.x series. Run commands from the repository root. Make sure JAVA_HOME points to the Java 17 installation in each Mule terminal. On Ubuntu x86-64 with OpenJDK 17 the usual path is /usr/lib/jvm/java-17-openjdk-amd64.

1. Prepare the two runtimes and install the Node dependencies.

   ```sh
   npm ci
   python3 integration/setup.py
   ```

2. Run each line below in **a separate terminal**. If the services are already running, skip the first line.

   ```sh
   npm start
   bash integration/run.sh sales
   bash integration/run.sh finance
   ```

3. Wait for both application names to show DEPLOYED. The default domain can deploy before the application. In a fourth terminal run

   ```sh
   node tests/mule.mjs
   ```

4. Stop each foreground process with Ctrl+C. After editing a flow, stop both Mule processes and run the setup script again before restarting. Logs are under .mule/sales/logs and .mule/finance/logs.

The Python helper downloads pinned artifacts from MuleSoft's public repository, checks their SHA-256 values and builds two local application archives. It packages the XML together with the HTTP and Sockets connectors and their classloader metadata. It uses the libraries in the pinned runtime and limits each Java heap to 512 MB. Total memory use is higher than the heaps alone. The ignored .mule directory contains the downloads, runtimes and generated archives.

The project folders include Maven descriptors for working with Anypoint Studio. The local demo uses the Python helper. Changing connector versions also requires updating the helper's matching artifacts and dependency metadata.

## Follow one transaction

| Request from the test client | Mule transformation | Backend |
| --- | --- | --- |
| POST :8081/reservations | Convert the reservation price from euros to cents on the response | :3102 |
| POST :8082/payments | Map reservationId to reference, amountInCents to amount and currency to currencyCode | :3104 |
| POST :8081/tickets | Forward the ticket request after payment confirmation | :3103 |
| PATCH :8081/tickets/{id}/suspend | Forward the refund identifier and block admission | :3103 |
| POST :8082/refunds | Map amount and currency fields, retaining the same refundId for retries | :3105 |

[Sales flows](sales-esb/src/main/mule/sales.xml) also provide customer lookup, reservation updates and ticket retrieval and updates. [Finance flows](finance-esb/src/main/mule/finance.xml) also retrieve payment by reservation. The listener preserves backend HTTP errors such as 404 and 409. A connector or mapping failure returns 502.

The [integration test](../tests/mule.mjs) acts as the coordinator until the BPMN workflows are deployed. It reads the payment service directly once to verify Finance received the expected local fields. It leaves synthetic rows with a unique reference in the running demo databases. The test checks a €150 sale, blocked admission during suspension, a full refund, a duplicate refund attempt and cancellation. It does not establish that a manager approved a real refund.
