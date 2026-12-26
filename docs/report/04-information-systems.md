# 4. Information systems architecture

A customer buys two tickets in separate transactions for €150 each. Finance confirms one payment. Which reservation should Sales turn into a ticket? Neither the customer's name nor the amount distinguishes the two purchases. Sales and Finance need a shared reservation reference.

## 4.1 Current applications

![Sales and Finance tools and their records](../../architecture/diagrams/as-is/applications.png)

In view 04, Sales uses three tools and Finance uses two. Staff copy references between them by email. If a message omits the reservation number, Finance must ask Sales to identify the booking. The missing link is an automatic exchange of references and payment decisions.

## 4.2 Target applications

![Five services, their records, the two departmental buses, workflow engine and gateway](../../architecture/diagrams/to-be/applications.png)

In view 05, each blue component represents software. The five business components simulate the functions of EventFlow’s existing tools. In a deployment, adapters could expose these functions while employees continue to use their tools.

Read the solid arrows from provider to consumer. For example, the Payment Service serves the Finance integration bus (ESB). A request to process a payment travels in the opposite direction. The dashed double-ended arrows indicate read and write access to data. The workflow engine coordinates the work and each department’s bus handles routing and format conversions.

## 4.3 Who owns each record?

The owning service decides whether a change is valid. Other services refer to the record by its identifier and request changes through the owner.

| Department | Owner | Record identifier | References and responsibility |
| --- | --- | --- | --- |
| Sales | Customer Service | customerId | Maintains the customer profile. |
| Sales | Reservation Service | reservationId | Links customerId and eventId to the reserved place and agreed price. |
| Sales | Ticket Service | ticketId | Links to reservationId. Controls admission, suspension and invalidation. |
| Finance | Payment Service | paymentId | Records reservationId, amount, currency and payment outcome. |
| Finance | Refund Service | refundId | Links paymentId to a refund decision. Reuses refundId on retries. |

The event identifier refers to a sample event with a fixed start time. Event scheduling lies outside this proof of concept.

## 4.4 Following a €150 purchase

1. Sales reserves a place under `R-123`. A second, unrelated purchase has reference `R-124`.
2. The Sales ESB converts €150 to 15,000 euro cents. Both buses use the following shared payment request.

```json
{
  "reservationId": "R-123",
  "amountInCents": 15000,
  "currency": "EUR"
}
```

3. The Finance ESB maps the fields to the local payment interface. Finance returns the reservation reference, payment identifier and status.
4. The workflow checks the reference, amount, currency and confirmed status before requesting a ticket for `R-123`. The second reservation stays pending. A repeated confirmation must return the existing ticket for that reservation.

Only the reference and payment details cross departments in this example. Finance does not need the customer's full profile. For the demonstration, all prices are in EUR.

## 4.5 Applying the same rule to refunds

For a refund, the workflow follows the ticket’s reservation reference to the original payment. Sales must confirm suspension before Finance pays. A lost response leaves the ticket suspended while the workflow checks the same refund identifier. A new identifier could cause a second payment.

[Previous chapter](03-business-architecture.md) · [Verification plan](02-architecture-vision.md#verification-plan) · [Project checklist](../progress.md)
