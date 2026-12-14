import json
import re

with open('shared_page.html', 'r', encoding='utf-8') as f:
    text = f.read()

# Look for patterns
print("Total length:", len(text))
matches = re.findall(r'key:\s*[\'"]([^\'"]+)[\'"]', text)
print("Keys:", matches)

# Find all script blocks
scripts = re.findall(r'<script\b[^>]*>(.*?)</script>', text, re.DOTALL)
print("Number of script tags:", len(scripts))

for i, s in enumerate(scripts):
    if 'AF_initDataCallback' in s:
        print(f"Script {i} has AF_initDataCallback, length: {len(s)}")
        # Look for data parameter
        # Print first 200 chars and last 200 chars
        print(s[:300])
        print("...")
