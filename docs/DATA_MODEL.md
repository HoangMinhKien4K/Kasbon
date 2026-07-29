# Data model

## Employer

Owns a wage pool and defines worker limits.

## Worker

Has accrued wages, an advance ceiling, outstanding principal, and lifecycle status.

## Accrual record

Records earned value for a worker and a business date.

## Advance

Tracks a draw identifier, amount, status, and repayment progress.

## Event

Provides an append-only application audit trail for demo and reconciliation views.

On-chain state is authoritative for contract transitions. Database or in-memory records are
presentation and coordination data until reconciled to a successful ledger transaction.
