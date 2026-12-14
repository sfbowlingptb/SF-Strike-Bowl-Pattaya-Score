import re

with open('gemini_share_content.html', 'r', encoding='utf-8') as f:
    text = f.read()

# Look for ds: or AF_initDataCallback
print("HTML length:", len(text))

# Let's search for "AF_initDataCallback"
for m in re.finditer(r'AF_initDataCallback\((.*?)\);', text, re.DOTALL):
    chunk = m.group(1)
    print("Found AF_initDataCallback length:", len(chunk))
    # Let's save chunks
    # Search for any Thai characters inside after unescaping \u0e...
    # Replace \uXXXX
    def unescape(match):
        try:
            return chr(int(match.group(1), 16))
        except:
            return match.group(0)
            
    decoded_chunk = re.sub(r'\\u([0-9a-fA-F]{4})', unescape, chunk)
    thai_words = re.findall(r'[\u0e00-\u0e7f]{3,}', decoded_chunk)
    if thai_words:
        print("Found thai words in callback:", len(thai_words), thai_words[:10])
        with open('extracted_chat_callback.txt', 'w', encoding='utf-8') as out:
            out.write(decoded_chunk)

# Also search the entire text for \u0e
def unescape_all(match):
    try:
        return chr(int(match.group(1), 16))
    except:
        return match.group(0)

decoded_full = re.sub(r'\\u([0-9a-fA-F]{4})', unescape_all, text)
with open('gemini_share_decoded.html', 'w', encoding='utf-8') as out:
    out.write(decoded_full)

print("Saved decoded html, searching for Thai in full:")
thai_all = re.findall(r'[\u0e00-\u0e7f]{3,}', decoded_full)
print("Total Thai tokens in full decoded:", len(thai_all))
if thai_all:
    print("Tokens sample:", thai_all[:30])
