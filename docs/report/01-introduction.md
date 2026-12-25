# 1. Company background and problem statement

## 1.1 Company overview

EventFlow is a fictional Tunisian company founded in 2015. Its 50 employees organize festivals, concerts and conferences. This study focuses on the two departments that handle ticket sales and refunds.

| Department | Responsibilities | Existing tools |
| --- | --- | --- |
| Sales | Register customers, reserve places and issue tickets | Customer spreadsheet, reservation application and ticket application |
| Finance | Verify payments and process refunds | Accounting software and refund application |

Each department selected its own tools as the company grew. A reservation number identifies a sale in the booking application, while Finance records a payment reference. Employees have to match these records before issuing a ticket or approving a refund.

## 1.2 Current operations

### Ticket purchase

A sales employee records a customer's details, creates a reservation and emails the reservation number and amount to Finance. A finance employee checks the payment and replies by email. Sales then generates and sends the ticket. A customer who has already paid can still be waiting for a ticket until someone reads the confirmation.

### Cancellation and refund

Sales checks the ticket and forwards the request to Finance. Finance locates the original payment, processes the refund and informs Sales. Sales then invalidates the ticket and cancels the reservation. If that message is delayed, the customer may still hold a usable ticket after receiving a refund.

## 1.3 Problem statement

Both processes depend on employees copying information and following up across several applications. The company faces three recurring risks.

- Employees can introduce errors when they enter the same details more than once.
- Sales and Finance can disagree about whether a transaction is complete.
- Staff have to search multiple systems and email threads to explain a delay to a customer.

## 1.4 Project objective and scope

The project will connect the existing applications so that Sales can act on a confirmed payment and Finance can process a refund without leaving a usable ticket in circulation. Finance staff will retain responsibility for exceptional approvals.

The study follows the TOGAF Architecture Development Method. ArchiMate views will describe the existing and proposed systems. A proof of concept will simulate five business services and two workflows. Live banking, event scheduling and changes to unrelated departments are outside the scope of this demonstration.

[Project overview](../../README.md) · [Next chapter — Architecture principles and vision](02-architecture-vision.md)
