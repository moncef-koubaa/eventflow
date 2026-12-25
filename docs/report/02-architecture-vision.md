# 2. Architecture principles and vision

## 2.1 Preliminary phase

The following principles guide decisions about how EventFlow connects its existing applications.

| Principle | Design consequence |
| --- | --- |
| Reuse existing applications | Adapt each application's existing interface wherever possible. |
| Preserve familiar work | Keep exceptional refund decisions with the finance manager. |
| Agree on business terms | Define shared identifiers, payment states, currencies and amount units. |
| Assign ownership | Sales controls ticket validity. Finance confirms whether money has moved. |
| Limit dependencies | Keep department-specific formats inside the corresponding integration layer. |
| Keep the demonstration small | Simulate financial operations and use the same five services across both workflows. |

## 2.2 Phase A — Architecture vision

EventFlow aims to issue tickets as soon as Finance confirms payment and to prevent customers from using tickets during a refund. Employees should be able to locate a transaction by its reference and see what action is pending.

| Stakeholder | Concern | Expected benefit |
| --- | --- | --- |
| Management | Delays and repeated work | Fewer routine handoffs between teams |
| Sales staff | Unclear payment and ticket status | A clear decision about when to issue or suspend a ticket |
| Finance staff | Manual reconciliation and loss of approval controls | A link to the original payment and a review step for large refunds |
| Customers | Uncertainty after paying or requesting a refund | A clear outcome or pending status |
| IT team | Changes to one application affecting others | Localized changes to data conversions |

## 2.3 Proposed business rules

For this fictional case, each reservation covers one ticket and eligible refunds return the full purchase amount. The thresholds below are assumptions for the demonstration.

- Issue a ticket only after payment confirmation. Cancel the reservation after a definitive decline.
- Accept a refund request only for an existing, valid, unused ticket at least 48 hours before the event.
- Require a finance manager's approval for amounts above €500. Exactly €500 follows the automatic path.
- Once approved, suspend the ticket before requesting the refund. If the ticket can no longer be suspended, stop before sending money.
- After a successful refund, mark the ticket as refunded and cancel the reservation. After a definitive failure, restore the ticket to valid status. If the result is unknown, keep it suspended until Finance confirms the outcome.

## Verification plan

These scenarios define expected behavior. Execution results will be recorded after implementation.

| ID | Scenario | Expected result |
| --- | --- | --- |
| R01 | Purchase a €150 ticket | Finance receives 15,000 cents in EUR with the reservation reference. Confirmation produces one ticket. |
| R02 | Decline the payment | The reservation is cancelled and no ticket is issued. |
| R03 | Request a refund for a used ticket or 47 hours before the event | The system rejects the request without calling the refund service. |
| R04 | Compare eligible €500 and €501 refunds exactly 48 hours before the event | Only the €501 case waits for approval. Manager rejection leaves the ticket valid. |
| R05 | Complete an approved refund | The suspended ticket becomes refunded and the reservation is cancelled. |
| R06 | Reject a refund after suspension | The ticket becomes valid again and the reservation remains active. |
| R07 | Lose the refund response and retry with the same request identifier | The ticket remains suspended until the outcome is known. The customer receives at most one refund. |

[Previous chapter — Company background](01-introduction.md) · [Project checklist](../progress.md)
