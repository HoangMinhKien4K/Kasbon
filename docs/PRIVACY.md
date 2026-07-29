# Privacy notes

Use synthetic names and identifiers in the public demo. A production wage product should minimize
worker data, define retention periods, and restrict employer access by role.

Do not place names, email addresses, payroll details, or internal worker IDs in Stellar memos. The
ledger is public and permanent. Prefer an application-side opaque reference that cannot identify a
person without separately protected records.

Logs should retain only the fields needed for reconciliation and incident response. Wallet public
keys are public ledger identifiers, but their association with a worker is still sensitive
application data.
