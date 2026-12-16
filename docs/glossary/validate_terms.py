#!/usr/bin/env python3
"""Validate the static CyberPath glossary JSON without third-party packages."""
from collections import Counter
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data' / 'terms.json'
REQUIRED = {'id', 'term_ar', 'term_en', 'definition_ar', 'category', 'tags', 'references', 'source', 'review'}

def fail(message):
    print(f'ERROR: {message}', file=sys.stderr)
    return False

def main():
    try:
        payload = json.loads(DATA.read_text(encoding='utf-8'))
    except Exception as exc:
        fail(f'cannot read valid JSON at {DATA}: {exc}')
        return 1

    terms = payload.get('terms')
    if not isinstance(terms, list):
        fail('terms must be an array')
        return 1
    if payload.get('dataset', {}).get('terms_count') != len(terms):
        fail('dataset.terms_count does not match the terms array')
        return 1

    category_ids = {item.get('id') for item in payload.get('dataset', {}).get('categories', [])}
    ids = []
    errors = []
    for index, term in enumerate(terms, 1):
        missing = REQUIRED - term.keys()
        if missing:
            errors.append(f'terms[{index}] missing keys: {sorted(missing)}')
            continue
        ids.append(term['id'])
        for key in ('term_ar', 'term_en', 'definition_ar'):
            if not isinstance(term.get(key), str) or not term[key].strip():
                errors.append(f'terms[{index}].{key} must be a non-empty string')
        if term.get('category', {}).get('id') not in category_ids:
            errors.append(f'terms[{index}] uses an unknown category id')
        if not isinstance(term.get('tags'), list) or not isinstance(term.get('references'), list):
            errors.append(f'terms[{index}] tags and references must be arrays')
        if not isinstance(term.get('source'), dict) or not isinstance(term.get('review'), dict):
            errors.append(f'terms[{index}] source and review must be objects')

    duplicates = [term_id for term_id, count in Counter(ids).items() if count > 1]
    if duplicates:
        errors.append(f'duplicate IDs: {duplicates}')
    if errors:
        for error in errors:
            fail(error)
        return 1

    machine = sum(t['review']['english_name'].get('status') == 'machine_suggested_review_required' for t in terms)
    repeated = Counter(t.get('duplicate_group') for t in terms if t.get('duplicate_group'))
    print(f'OK: {len(terms)} terms; all bilingual fields and schema checks passed.')
    print(f'Human review needed for machine-suggested English names: {machine}.')
    print(f'Possible duplicate review groups: {len(repeated)}.')
    return 0

if __name__ == '__main__':
    raise SystemExit(main())
