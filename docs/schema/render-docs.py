#!/usr/bin/env python3
"""Generate the schema README from the single authority."""
import argparse
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent


def render(root):
    here = root / 'docs/schema'
    schema = json.loads((here / 'target.json').read_text())
    tables = schema['tables']
    readme = ['# Adopted target schema', '',
              '[target.json](target.json) is generated from the Drizzle declarations in [tables.ts](../../packages/db/src/schema/tables.ts). Those declarations own modeled structure; reviewed custom migrations and supplemental catalog expectations own triggers, functions and privileges. Applied SQL remains immutable. `python3 docs/check-all.py` runs the schema checks.', '',
              '`schema-diagram.html` is an offline ERD generated on demand with `python3 docs/schema/render-diagram.py`; it is not committed. Capability inventories are under `capabilities/`.', '',
              '## Accepted rulings', '',
              '| ID | Ruling |', '|---|---|',
              '| SCHEMA-ADOPT-1 | Adopt the seven v2 recruitment sources plus the v3 meeting guest value as the literal Person source CHECK and `ApprovedRecruitmentSource` enum. Sebastian may change this reviewed starting list through review. |',
              '| SCHEMA-ADOPT-2 | Adopt `record` with the actual subtype PK and owner. Trusted insert/deferred triggers validate exact subtype kind, owner and uniqueness. Retained body-free identities confer no access. |',
              '| SCHEMA-ADOPT-3 | Adopt `mail_request` and ordered `mail_request_member`; keep exact request replay, membership, provider key and original clock relational. |',
              '| SCHEMA-ADOPT-4 | Derive current assessment publication from the latest still-authorized complete result, ordered by durable availability and ID. No mutable publication pointer. |',
              '| SCHEMA-ADOPT-5 | Canonical reference definitions remain packaged reviewed release artifacts. Customer editing would require a separate reviewed product change and typed owned rows. |', '',
              (here / 'design-rules.md').read_text().strip(), '',
              '## Named scope exceptions', '']
    for table in tables:
        for fk in table['foreign_keys']:
            if fk.get('scope_exception'):
                name = (table['name'] + '(' + ', '.join(fk['columns']) + ') -> '
                        + fk['references']['table'] + '(' + ', '.join(fk['references']['columns']) + ')')
                readme.append('- `' + name + '`: ' + fk['scope_exception'])
    readme.append('')
    return {'README.md': '\n'.join(readme)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=HERE.parent.parent)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for name, content in render(args.root).items():
        path = args.root / 'docs/schema' / name
        if args.check:
            if path.read_text() != content:
                print(f'FAIL: {path} differs from authority; rerun render-docs.py')
                return 1
        else:
            path.write_text(content)
    print('PASS: schema documentation matches authority' if args.check else 'Wrote schema README')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
