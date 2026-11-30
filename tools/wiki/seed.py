import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import sys
from datetime import datetime, timezone


def digest(data):
    return hashlib.sha256(data).hexdigest()


def record(row):
    return digest(json.dumps(row, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode())


def formatted(value):
    return (json.dumps(value, sort_keys=True, indent=2, ensure_ascii=True) + "\n").encode()


def load(directory):
    payload_path = directory / "seed.json"
    manifest_path = directory / "manifest.json"
    return payload_path, manifest_path, json.loads(payload_path.read_bytes()), json.loads(manifest_path.read_bytes())


def collisions(payload):
    sections = {r["id"]: r["slug"] for r in payload["sections"]}
    groups = {}
    for article in payload["articles"]:
        if article.get("status") == "published":
            groups.setdefault((sections.get(article["section_id"], article["section_id"]), article["sort_order"]), []).append(article["slug"])
    return [
        f"sort_order collision in {section} at {number}: {', '.join(sorted(slugs))}"
        for (section, number), slugs in sorted(groups.items(), key=lambda item: (str(item[0][0]), str(item[0][1])))
        if len(slugs) > 1
    ]


def check(directory, playbook, bootstrap, allow_collisions=False):
    pp, mp, payload, manifest = load(directory)
    errors = []
    original_hash = "7933b93d693b73b3d8768aa2f7e2ad91fa665b6ec23127cb8b4856466d936f59"
    if digest(bootstrap.read_bytes()) != original_hash:
        errors.append("Original bootstrap payload SHA-256 mismatch")
    if manifest.get("derivedFrom") != {"path": "docs/reference/bootstrap/global-seed-payload.json", "sha256": original_hash}:
        errors.append("derivedFrom bootstrap provenance mismatch")
    if digest(pp.read_bytes()) != manifest["seedPayloadSHA256"]:
        errors.append("seedPayloadSHA256 mismatch")
    if digest(playbook.read_bytes()) != manifest["playbookSHA256"]:
        errors.append("playbookSHA256 mismatch")
    for group, key in [("articles", "id"), ("sections", "id"), ("templates", "name")]:
        entries = manifest[group]
        items = payload[group]
        for label, values in [("payload", items), ("manifest", entries)]:
            if len({r[key] for r in values}) != len(values):
                errors.append(f"duplicate {group} {key} in {label}")
            if group != "templates" and len({r["slug"] for r in values}) != len(values):
                errors.append(f"duplicate {group} slug in {label}")
        index = {r[key]: r for r in entries}
        if set(index) != {r[key] for r in items}:
            errors.append(f"{group} manifest membership mismatch")
        for row in items:
            entry = index.get(row[key])
            if entry is None:
                continue
            if group == "templates":
                order = ["name", "invitesMeetingType", "description", "category", "channel", "subject", "body", "mergeFields"]
                source = {k: row[k] for k in order if k in row}
                actual = digest(json.dumps(source, ensure_ascii=False, separators=(",", ":")).encode())
                if actual != entry["sha256"] or row["churchId"] is not None or row["isSystem"] is not True or row["sourceTemplateId"] is not None:
                    errors.append(f"template hash/scope mismatch: {row[key]}")
                if set(row) - set(order) - {"churchId", "isSystem", "sourceTemplateId"}:
                    errors.append(f"unknown template fields: {row[key]}")
            else:
                if record(row) != entry["recordSHA256"] or row["slug"] != entry["slug"]:
                    errors.append(f"{group} record/slug mismatch: {row[key]}")
                if group == "articles":
                    if digest(row["content"].encode()) != entry["contentSHA256"] or row["section_id"] != entry["sectionId"]:
                        errors.append(f"article content/section mismatch: {row[key]}")
                    if row["church_id"] is not None or row["status"] != "published":
                        errors.append(f"article scope mismatch: {row[key]}")
                elif row["parent_section_id"] != entry["parent"]:
                    errors.append(f"section parent mismatch: {row[key]}")
    sections = {r["id"]: r for r in payload["sections"]}
    for section in sections.values():
        parent = section["parent_section_id"]
        if parent is not None and (parent not in sections or not section["slug"].startswith(sections[parent]["slug"] + "/")):
            errors.append(f"section ancestry mismatch: {section['slug']}")
    for article in payload["articles"]:
        section = sections.get(article["section_id"])
        if not section or not article["slug"].startswith(section["slug"] + "/"):
            errors.append(f"article section path mismatch: {article['slug']}")
    remaining = collisions(payload)
    if not allow_collisions:
        errors.extend(remaining)
    if errors:
        raise ValueError("\n".join(errors))
    return len(payload["articles"]), remaining


def write_pair(pp, mp, payload, manifest):
    payload_bytes = formatted(payload)
    manifest["seedPayloadSHA256"] = digest(payload_bytes)
    staged = []
    try:
        for target, data in [(pp, payload_bytes), (mp, formatted(manifest))]:
            temp = target.with_name(target.name + ".wiki-tmp")
            with temp.open("xb") as out:
                out.write(data)
                out.flush()
                os.fsync(out.fileno())
            staged.append((temp, target))
        for temp, target in staged:
            os.replace(temp, target)
    finally:
        for temp, _ in staged:
            temp.unlink(missing_ok=True)


def sort_order(args):
    directory = Path(args.seed_dir)
    check(directory, Path(args.playbook), Path(args.bootstrap), allow_collisions=True)
    pp, mp, payload, manifest = load(directory)
    if not re.fullmatch(r"[0-9]+", args.sort_order or ""):
        raise ValueError(f"sort_order must be a nonnegative integer, not {args.sort_order!r}; nothing written")
    number = int(args.sort_order)
    row = next((a for a in payload["articles"] if a["slug"] == args.slug), None)
    if row is None:
        raise ValueError(f"Unknown published article {args.slug}; nothing written")
    taken = [a["slug"] for a in payload["articles"] if a["section_id"] == row["section_id"] and a["status"] == "published" and a["sort_order"] == number]
    if taken:
        raise ValueError(f"sort_order {number} is already used in this section by {', '.join(taken)}; nothing written")
    previous = row["sort_order"]
    row["sort_order"] = number
    entry = next(a for a in manifest["articles"] if a["id"] == row["id"])
    entry["recordSHA256"] = record(row)
    write_pair(pp, mp, payload, manifest)
    _, remaining = check(directory, Path(args.playbook), Path(args.bootstrap), allow_collisions=True)
    print(f"Moved {row['slug']} from sort_order {previous} to {number}")
    for line in remaining:
        print(f"Still to fix: {line}")


def promote(args):
    directory = Path(args.seed_dir)
    check(directory, Path(args.playbook), Path(args.bootstrap))
    pp, mp, payload, manifest = load(directory)
    path = Path(args.draft)
    draft_bytes = path.read_bytes()
    if digest(draft_bytes) != args.draft_sha256:
        raise ValueError("Draft changed since lint/review comparison; nothing written")
    row = json.loads(draft_bytes)
    metadata = row.pop("draft")
    previous = next((a for a in payload["articles"] if a["id"] == row["id"]), None)
    if metadata["replaces_id"] is not None:
        if metadata["replaces_id"] != row["id"] or previous is None:
            raise ValueError("Replacement must retain an existing id")
    elif previous is not None:
        raise ValueError("New article id already exists")
    if any(a["slug"] == row["slug"] and a["id"] != row["id"] for a in payload["articles"]):
        raise ValueError("Article slug already exists")
    now = datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
    row.update(status="published", published_at=now, updated_at=now)
    if previous is None:
        payload["articles"].append(row)
    else:
        payload["articles"][payload["articles"].index(previous)] = row
    entry = {"id": row["id"], "slug": row["slug"], "sectionId": row["section_id"], "contentSHA256": digest(row["content"].encode()), "recordSHA256": record(row)}
    old_entry = next((a for a in manifest["articles"] if a["id"] == row["id"]), None)
    if old_entry is None:
        manifest["articles"].append(entry)
    else:
        manifest["articles"][manifest["articles"].index(old_entry)] = entry
    manifest.setdefault("releases", []).append({"id": row["id"], "slug": row["slug"], "previousRecordSHA256": record(previous) if previous else None, "recordSHA256": record(row), "approvedBy": args.approved_by, "pr": args.pr, "date": now})
    write_pair(pp, mp, payload, manifest)
    check(directory, Path(args.playbook), Path(args.bootstrap))
    path.unlink()
    print(f"Promoted {row['slug']}; recorded approval by {args.approved_by}, PR #{args.pr}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=["check", "promote", "roundtrip", "sort-order"])
    parser.add_argument("--seed-dir", required=True)
    parser.add_argument("--playbook", required=True)
    parser.add_argument("--bootstrap", required=True)
    parser.add_argument("--draft")
    parser.add_argument("--draft-sha256")
    parser.add_argument("--approved-by")
    parser.add_argument("--pr", type=int)
    parser.add_argument("--slug")
    parser.add_argument("--sort-order")
    args = parser.parse_args()
    if args.command == "promote":
        promote(args)
    elif args.command == "sort-order":
        sort_order(args)
    elif args.command == "roundtrip":
        pp, _, payload, _ = load(Path(args.seed_dir))
        before = pp.read_bytes()
        if formatted(payload) != before:
            raise ValueError("Payload round trip changed bytes")
        print(f"PASS byte-identical round trip: {len(before)} bytes, SHA-256 {digest(before)}")
    else:
        count, _ = check(Path(args.seed_dir), Path(args.playbook), Path(args.bootstrap))
        print(f"PASS check-seed: {count} articles; article, section, template, Playbook and payload hashes match; no two published articles in a section share a sort_order")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, KeyError, OSError, TypeError) as error:
        print(f"wiki: {error}", file=sys.stderr)
        sys.exit(1)
