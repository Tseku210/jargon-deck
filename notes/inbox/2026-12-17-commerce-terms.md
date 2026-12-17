# Commerce backend terms (pasted 2026-12-17)

Source material for term files. Each entry: the term, the names it has in my project, a source, and an agent prompt.

1. Available-to-promise (ATP). The quantity that you can still promise to a new order: on-hand stock, minus the stock that is already committed.
   * Names: your Available stock (Stock minus Holds).
   * Source: [Wikipedia: Available-to-promise](https://en.wikipedia.org/wiki/Available-to-promise) and [Oracle JD Edwards: ATP calculation](https://docs.oracle.com/en/applications/jd-edwards/supply-chain-manufacturing/9.2/eoarp/available-promise-calculation.html).
   * Ask an agent: "Put ATP in one pure function per Product. Make the cart, Order intake and the shop rule call only that function."
2. Stock reservation with expiry, and order expiration. Checkout keeps units for a set time. When the time passes, the units become available again, and the unpaid order becomes "expired".
   * Names: Hold, `holdUntil` and the `expired` State.
   * Source: Saleor has both, as two separate settings: [stock reservation](https://docs.saleor.io/developer/stock/stock-reservation) and [order expiration](https://docs.saleor.io/developer/order/order-expiration).
   * Ask an agent: "Compare our Hold with Saleor's two settings. Do we need a hold on the cart before the Order exists?"
3. Perpetual inventory and the physical-count adjustment (shrinkage). The records follow each sale, and a periodic count corrects them. The difference between the two is shrinkage: units that were lost, broken or stolen.
   * Names: Stock and Stock count. Today a count replaces the starting number, and nobody sees the difference.
   * Source: [Lumen: inventory counts as an internal control under a perpetual system](https://content.one.lumenlearning.com/financialaccounting/chapter/internal-controls-over-inventory/).
   * Ask an agent: "At each Stock count, record the expected Stock beside the counted Stock, and show the variance in Stock history."
4. Snapshot (from event sourcing). You keep a saved state and replay only the events that came after it. You do not replay the full history.
   * Names: a Stock count with `soldBefore`, plus the Sales after it (ADR 0008).
   * Source: [Azure Architecture Center: Event Sourcing](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
   * Ask an agent: "Treat the Stock count as a snapshot. Prove that every Sale path is an event after it."
5. Saga and compensating transaction. You do a series of local steps. When a step fails, you undo the earlier steps with written "undo" steps, not with a rollback.
   * Names: Order intake (the "compensating cancel"), and Refund followed by Receipt return.
   * Source: [microservices.io: Saga](https://microservices.io/patterns/data/saga).
   * Ask an agent: "Make a table of each step of Order intake and Refund, with its compensation and what happens when the compensation fails."
6. Idempotency key. Each request has a unique key, so a retry cannot do the same work a second time.
   * Names: "Settlement can run two times", and "a second press changes nothing" on Transfer received.
   * Source: [Stripe: Idempotent requests](https://docs.stripe.com/api/idempotent_requests).
   * Ask an agent: "List each external call (create the QPay invoice, issue the Ebarimt, refund) and the key that stops a duplicate."
7. Transactional outbox. You write the message to send in the same write as the change of state. A separate process sends it later.
   * Names: the Receipt retry state on the Order. It also names a gap: a Status email that fails is only logged, so it is lost.
   * Source: [microservices.io: Transactional outbox](https://microservices.io/patterns/data/transactional-outbox).
   * Ask an agent: "Write the Status email to send in the same write as the Order's move, and let the cron send it."
8. Exponential backoff with jitter, capped. Each retry waits about two times longer than the one before, up to a limit. Jitter adds a random part to each wait.
   * Names: the Receipt retry (5 minutes, then double, at most 6 hours).
   * Source: [AWS: Exponential Backoff and Jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/).
   * Ask an agent: probably nothing. With your few Orders, jitter changes little. The term is useful when you read about retries.
9. Number series, and whether gaps are allowed. In an ERP, this is a setting for each document type.
   * Names: `nextNumber`, the `<n>/<year>` numbers of the Sales invoice and the Issue receipt.
   * Source: [Business Central: Create number series](https://learn.microsoft.com/en-us/dynamics365/business-central/ui-create-number-series). Business Central blocks gaps by default, because the law requires an audit history of financial documents, and it tells you to ask your auditor.
   * Ask an agent: "Define for each series whether gaps are allowed and whether staff can edit the number. Stop the edits that break the rule."
10. Fiscalization. The law requires each sale to be registered with the tax authority when the receipt is issued, or soon after, and it does not let the record change later.
    * Names: Ebarimt, the Receipt return and the hand-issued Ebarimt reference.
    * Source: [Wikipedia: Fiscalization](https://en.wikipedia.org/wiki/Fiscalization).
    * Ask an agent: "Model Ebarimt as one fiscalization adapter with three operations: issue, return and reconcile by hand."
11. Serial-number tracking. Each physical unit has its own record of where it came in, to whom it was sold and where it went.
    * Names: Registration, and the serial numbers on the Issue receipt.
    * Source: [Odoo: Use serial numbers to track products](https://www.odoo.com/documentation/user/14.0/inventory/management/lots_serial_numbers/serial_numbers.html).
    * Ask an agent: "Before an Issue receipt is printed, make sure each tracked unit on it has a Registration."
