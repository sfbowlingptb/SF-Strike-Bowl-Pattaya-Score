import json

with open('parsed_shared_chat.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

texts = []
def extract_strings(obj):
    if isinstance(obj, str):
        if len(obj) > 1000 and '<!DOCTYPE html>' in obj:
            texts.append(obj)
    elif isinstance(obj, list):
        for item in obj:
            extract_strings(item)
    elif isinstance(obj, dict):
        for k, v in obj.items():
            extract_strings(v)

extract_strings(data)
print('Found full HTML count:', len(texts))
if texts:
    code = texts[0]
    if code.startswith('```html'):
        code = code[7:]
    elif code.startswith('```'):
        code = code[3:]
    if code.endswith('```'):
        code = code[:-3]
    code = code.strip()
    with open('source_gemini_app.html', 'w', encoding='utf-8') as f:
        f.write(code)
    print('Wrote source_gemini_app.html, size:', len(code))
