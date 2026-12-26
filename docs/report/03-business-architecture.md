# 3. Business architecture

TOGAF Phase B examines who does the work and how responsibility passes between teams. The two examples below follow a €150 purchase and an approved €600 refund requested three days before the event. Each diagram shows the successful path. The tables explain what happens when a step fails.

## 3.1 Current operations (AS-IS)

![Current purchase and refund procedures with manual email handoffs](../../architecture/diagrams/as-is/business.svg)

**Purchase.** Finance sees the €150 payment before Sales knows about it. Until a sales employee reads the confirmation email and issues the ticket, the customer has paid but cannot use the ticket.

**Refund.** Finance returns €600 and emails Sales. The ticket remains valid until Sales acts on that email. A customer could enter the event during this interval.

## 3.2 Proposed operations (TO-BE)

![Proposed purchase and refund procedures with ticket suspension before payment reversal](../../architecture/diagrams/to-be/business.svg)

**Purchase.** Sales sends the reservation reference and amount to Finance. A confirmed payment triggers ticket issuance. A definitive decline cancels the reservation. An unanswered request stays pending until Finance establishes the outcome.

**Refund.** Sales checks that the ticket exists, is valid and unused, and that the event starts in at least 48 hours. A finance manager reviews the €600 request because it exceeds €500. Eligible amounts up to and including €500 skip that step.

After approval, Sales checks and suspends the ticket in one operation. This matters if someone uses the ticket while the manager is reviewing the request. Finance can send money only after Sales confirms suspension.

| Event | Action | Ticket state |
| --- | --- | --- |
| Manager rejects the request | Stop before suspension | Unchanged |
| Ticket was used during review | Refuse suspension and stop before payment | Used |
| Finance confirms success | Mark the ticket refunded and cancel the reservation | Refunded |
| Finance confirms failure | Restore the ticket and keep the reservation | Valid |
| Finance gives no definitive answer | Check the original refund reference before retrying | Suspended until resolved |

## 3.3 Gap analysis

| Current gap | Proposed change | How to check it |
| --- | --- | --- |
| Sales waits for an email after payment | Send the result directly to the matching reservation | Run a purchase with a confirmed payment and another with a decline (R01–R02). |
| Staff must decide which refunds need review | Apply the eligibility and approval rules consistently | Compare a used ticket, a late request and the €500 boundary (R03–R04). |
| A refunded ticket can remain usable | Suspend the ticket before transferring funds | Attempt entry while a refund is pending, then verify success and failure outcomes (R05–R07). |

These are design expectations. The [verification plan](02-architecture-vision.md#verification-plan) defines the tests to run once the services are available.

## Reading the ArchiMate model

Download [eventflow.xml](../../architecture/archimate/eventflow.xml) and use **File → Import → Open Exchange XML Model** in Archi. Open **Views** and select **02 - Current business processes** or **03 - Target business processes**.

The upper row represents a purchase and the lower row a refund. Each vertical assignment connects a business role to a step it owns. Horizontal triggering arrows show which step starts the next. Sales and Finance appear several times because the model reuses the same two roles. An assigned role remains accountable even when software performs the work.

[Previous chapter — Architecture vision](02-architecture-vision.md) · [Project checklist](../progress.md)
