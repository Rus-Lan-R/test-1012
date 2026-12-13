# Decisions

These notes explain the choices in the current code

## Money type

Chosen: `NUMERIC(18, 2)` in PostgreSQL, `Prisma.Decimal` for calculations and strings in GraphQL

I do not want rounding errors when working with money. I keep the amount as
Decimal during calculations and return a string with two decimal places.
With Float, even `0.1 + 0.2` can give extra digits. The README could look the
same after rounding the output, but this would not fix the calculations inside

## Primary keys and seed data

Chosen: Keep `SERIAL` IDs and update the sequences after the seed.

The seed inserts records with fixed IDs. The counters did not move together
with these IDs, so the first new insert could use an ID that already exists.
I added a migration with `setval` for users, accounts and transactions. After
this, each counter continues after the highest existing ID

## Balance and available

Chosen: Completed operations change the balance. Outgoing holds reduce available funds.

For balance, I add completed incoming amounts and subtract completed outgoing
amounts. Held and failed operations do not change this balance

Available is the balance minus the remaining outgoing holds. I use `parent_id`
to find completed or failed parts of a hold. For example, a hold of 80.00 with
a completed child of 64.50 leaves 15.50 reserved. I keep this remainder reserved
until it is completed or released. Incoming holds do not give money to spend

## Monthly stats

Chosen: UTC months and separate totals for each currency.

I count completed incoming and outgoing operations. Transfers between the
same user's accounts are excluded because they only move the user's own money.
A completed incoming refund counts as income in its month. A completed outgoing
chargeback counts as expense. I use the direction of the operation and do not
change the previous month's totals

USD and EUR have separate rows. I do not add different currencies together.
The count is the number of completed external operations in that row. Months
without such operations are not returned

## Mutations and concurrency

Chosen: PostgreSQL transactions and account row locks.

I lock the account before checking available funds. Another request for the
same account waits. After it gets the lock, it reads the new available amount
inside the same transaction. I use Read Committed for this

For a transfer, I lock both accounts in ascending ID order. Opposite transfers
then take the locks in the same order. The locks are in PostgreSQL, so the
check also works when requests go to different application replicas

## Nested data in GraphQL

Chosen: Field resolvers and SQL calculations

The first query loads only the user ID and name. Accounts and monthly stats
are loaded when these fields are requested. For the README query without
transactions, there are three database queries: user, account totals and
monthly totals

Transaction history has a separate query for each requested account. The
history is paginated, with 50 records by default and 100 maximum. A cursor
also needs a lookup to check that it belongs to the account. PostgreSQL
calculates balances, so Node does not load all transactions just to sum them

## Database initialization

Chosen: A separate migration service in Docker Compose.

PostgreSQL starts first. The migrate service runs `prisma migrate deploy`.
Both application replicas wait until this service finishes successfully.
They do not run migrations themselves when they start

Prisma stores applied migrations in the database. The migration command can
run again on the next start, but already applied migrations are not repeated

## Dockerfile

Chosen: A multi-stage build with a separate migration image.

The build stage installs dependencies, generates the Prisma client and
compiles TypeScript. The final application image has Node, production
dependencies and compiled code. It runs as the `node` user. The Prisma CLI
stays in the migration image

The final image is about 92 MiB on Linux/arm64. In one local check, the
application was ready in about one second after its container started.
The full stack also needs time for PostgreSQL, migrations and healthchecks

## Template conventions

Chosen: Keep the original skills files unchanged and use the current wallet implementation.

I kept NestJS, TypeScript, Prisma, GraphQL and SQL migrations. I used Decimal
instead of Float, database locks instead of locks in one process, and SQL
calculations with field resolvers. I kept one NestJS application

## What I delegated

Chosen: AI helped with SQL queries, regular expressions, Docker
