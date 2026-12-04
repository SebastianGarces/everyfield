# Current specification and bounded reading

Everyfield is an operational workspace for church planting, with native work and the Evry assistant sharing domain operations. The SME church-planting Playbook and Plant Intelligence rubric are authoritative product foundations. Meetings, ministries, commitments, interviews, 4Cs and phases follow them. Software design may change without changing their methodology. The separate Network Intelligence rubric describes organization-level shared evidence; it does not rewrite the Plant rubric.

Requirement JSON in `docs/catalog/requirements/` is the behavior authority. Product chapters are readable summaries; when a summary differs, the requirement wins and the summary must be corrected. Code structure, file names, function names, signatures and internal types are the builder's choice, proven by tests and cross-model review. The schema is a reviewed starting design; change it through a reviewed migration when the code shows a better shape. Screens follow the design prototype for look, layout and components; behavior comes from the requirements.

`~/dev/everyfield_v2` is an optional reference. Builders may read how v2 did something and what went wrong; they do not copy its structure.

## Reading an assigned package

Generate the assigned packet with `docs/package-context.py`. It selects concrete requirements, cases, operations, schema and direct-prerequisite interfaces from the verified context manifest. Do not load all upstream packets or the entire repository. Read original reference passages and relevant approved design sections on demand. Context budgets never justify dropping requirements.

[The glossary](product/glossary.md) explains receipt, projection, witness, subject, Unknown and revision terms.

Current domain chapters:

- [Identity and access](product/identity-access.md), [People](product/people.md), [teams and training](product/teams-training.md)
- [Meetings and follow-up](product/meetings-follow-up.md), [tasks](product/tasks.md)
- [Communications and notifications](product/communications-notifications.md), [knowledge and documents](product/knowledge-documents.md)
- [Methodology and intelligence](product/methodology-intelligence.md), [Launch](product/launch.md)
- [Evry](product/evry.md), [operations](product/operations.md)

Documentation status grants no code, database, credential, provider, spending, repository or deployment approval.
