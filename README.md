Wallet
======

## Getting started

```sh
make up     # docker compose up (database + app replicas behind nginx)
make down   # stop and remove containers and volumes
```

Or:

```sh
docker compose up --build
```

- Use `make up background=yes` to run in the background. Add `log=yes` to follow all logs.
- Both replicas reload changes in `src/`. Run `make logs` to follow them.
- See `prisma/schema.prisma` for the models and `prisma/migrations/` for the data.
- For local editor types, optionally run `npm ci` with Node.js 24.
- Run `make down` to stop the services. The database is preserved.



## What was done

### Added
- `user(name)` GraphQL query that returns accounts with `balance` and `available`.
- `account` module with a resolver, a service, and request/response types.
- One SQL query for all of a user's accounts. A single statement reads one
  consistent snapshot, and no transaction history is loaded into the app.


### Fixed
- **`transactions.amount` was a floating-point type.** Changed to
  `DECIMAL(18,2)`, because floats can't store most cents exactly.
- **`users.name` wasn't unique.** Added a unique constraint, because the API
  finds users by name and duplicates would be ambiguous.
- **Foreign keys had no indexes.** Added them on `accounts.user_id` and on
  `transactions.account_from`, `account_to` and `parent_id`, because PostgreSQL
  doesn't create them automatically and the balance query needs them.
- **The README contradicted itself about `make down`.** It stops the services
  and keeps the database volume.

## Suggestions for the next steps

Not implemented, because the task only needs a read query.

- **Idempotency key on every money mutation.** The client sends a unique key,
  stored under a unique constraint. A retry or double click returns the first
  result instead of moving money twice, even if it reaches the other replica.
- **One database transaction per transfer.** The idempotency key, the
  transaction row and any stored balance are saved together or not at all.
- **Row locks on the accounts involved.** Taken in ID order to avoid deadlocks,
  so parallel transfers can't spend the same money.
- **Append-only transactions.** Refunds and corrections are new rows linked by
  `parent_id`; existing rows aren't edited.
- **Expiry for old holds.** A worker releases them, using `SKIP LOCKED` so
  replicas don't process the same row.
- **Stored balances once summing gets slow.** Checked regularly against the
  transactions.
- **Outbox table if other services need these events.** Saved in the same
  database transaction and published by a worker.

## Assumptions

- `balance` = completed incoming - completed outgoing.
- `available` = `balance` - open outgoing holds. A hold is open while it is
  `HELD` with no `COMPLETED` or `FAILED` child transaction.
- A hold completed for a smaller amount releases the rest.
- Names match exactly, including case. An unknown user returns `null`.
- Amounts are strings, so clients don't lose precision.

## Results

`query { user(name: "Alice") { name accounts { id currency balance available } } }`

### Alice

```json
{
    "data": {
        "user": {
            "name": "Alice",
            "accounts": [
                {
                    "id": "101",
                    "currency": "USD",
                    "balance": "5723.68",
                    "available": "5423.68"
                },
                {
                    "id": "102",
                    "currency": "USD",
                    "balance": "501.23",
                    "available": "301.23"
                },
                {
                    "id": "103",
                    "currency": "EUR",
                    "balance": "972.62",
                    "available": "972.62"
                },
                {
                    "id": "104",
                    "currency": "GBP",
                    "balance": "0.00",
                    "available": "0.00"
                }
            ]
        }
    }
}
```

### Bob

```json
{
    "data": {
        "user": {
            "name": "Bob",
            "accounts": [
                {
                    "id": "201",
                    "currency": "USD",
                    "balance": "620.57",
                    "available": "560.57"
                },
                {
                    "id": "202",
                    "currency": "EUR",
                    "balance": "309.40",
                    "available": "309.40"
                },
                {
                    "id": "203",
                    "currency": "EUR",
                    "balance": "150.00",
                    "available": "116.67"
                }
            ]
        }
    }
}
```

### Charlie

```json
{
    "data": {
        "user": {
            "name": "Charlie",
            "accounts": [
                {
                    "id": "301",
                    "currency": "USD",
                    "balance": "1047.23",
                    "available": "1047.23"
                },
                {
                    "id": "302",
                    "currency": "GBP",
                    "balance": "0.00",
                    "available": "0.00"
                }
            ]
        }
    }
}
```
