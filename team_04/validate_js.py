#!/usr/bin/env python3

import re

app_js_path = r"d:\3rd sem\STUDIO\AIA26_Studio - new version\team_04\PY\frontend\app.js"

with open(app_js_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Check for unclosed braces, brackets, parentheses, and quotes
brace_count = 0
bracket_count = 0
paren_count = 0
template_count = 0
single_quote_count = 0
double_quote_count = 0

errors = []

for i, char in enumerate(content):
    if char == '{':
        brace_count += 1
    elif char == '}':
        brace_count -= 1
        if brace_count < 0:
            errors.append(f"Unmatched }} at position {i}, line {content[:i].count(chr(10)) + 1}")
    elif char == '[':
        bracket_count += 1
    elif char == ']':
        bracket_count -= 1
        if bracket_count < 0:
            errors.append(f"Unmatched ] at position {i}, line {content[:i].count(chr(10)) + 1}")
    elif char == '(':
        paren_count += 1
    elif char == ')':
        paren_count -= 1
        if paren_count < 0:
            errors.append(f"Unmatched ) at position {i}, line {content[:i].count(chr(10)) + 1}")
    elif char == '`':
        template_count += 1
    elif char == "'":
        single_quote_count += 1
    elif char == '"':
        double_quote_count += 1

if errors:
    print("Errors found:")
    for error in errors:
        print(f"  {error}")

print(f"Brace count: {brace_count} (should be 0)")
print(f"Bracket count: {bracket_count} (should be 0)")
print(f"Paren count: {paren_count} (should be 0)")
print(f"Template count: {template_count} (should be even)")
print(f"Single quote count: {single_quote_count} (should be even)")
print(f"Double quote count: {double_quote_count} (should be even)")

if brace_count == 0 and bracket_count == 0 and paren_count == 0 and template_count % 2 == 0 and single_quote_count % 2 == 0 and double_quote_count % 2 == 0:
    print("\nNo syntax errors found!")
else:
    print("\nSyntax errors detected!")
