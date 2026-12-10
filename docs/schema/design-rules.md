## Design rules used
1. Use third normal form for current domain data. Keep immutable evidence separately when the capability requires it.
2. Every UUID relation is a real FK. Cross-domain targets go through the stable `record` identity and typed subtype FKs.
3. Keep one current row plus event history for mutable facts. Published versions are immutable; current state is derived, never a mutable pointer.
4. JSONB holds only whole opaque snapshots, provider payloads, presentation content and audit diffs. Selections, standings and permission gates get typed columns or links.
5. Derive counts, averages, urgency, readiness and current publication choices instead of storing them.
6. Keep timestamps only for real occurrences, deadlines, leases and publication. Concurrency uses row revisions; there is no blanket `updated_at`.
7. Every consolidation states its cost. Sparse typed unions count every physical column.
