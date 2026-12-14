import urllib.request
import urllib.parse
import json

# Share ID: f0d4648a4c9c
# Let's try various formats of argument for ujx1Bf
# Usually [ "f0d4648a4c9c" ] or [ "f0d4648a4c9c", 10 ] or similar
rpc_id = "ujx1Bf"
share_id = "f0d4648a4c9c"

tests = [
    [share_id],
    [share_id, 10],
    [share_id, None, 10],
    ["c_" + share_id],
    [None, share_id]
]

url = "https://gemini.google.com/_/BardChatUi/data/batchexecute?rpcids=ujx1Bf&source-path=%2Fshare%2F" + share_id + "&bl=boq_gemini-web-uiserver_20261028.12_p0&rt=c"

for idx, arg in enumerate(tests):
    req_body = json.dumps([[[rpc_id, json.dumps(arg), None, "generic"]]])
    post_data = urllib.parse.urlencode({
        "f.req": req_body
    }).encode("utf-8")

    req = urllib.request.Request(url, data=post_data, headers={
        "Content-Type": "application/x-www-form-urlencoded;charset=utf-8",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Referer": "https://gemini.google.com/share/" + share_id
    })

    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            content = resp.read().decode("utf-8", errors="ignore")
            print(f"Test {idx} ({arg}): status {resp.status}, response length {len(content)}")
            if len(content) > 100:
                print("First 300 chars:", content[:300])
                # Write to file
                with open(f"response_{idx}.txt", "w", encoding="utf-8") as f:
                    f.write(content)
    except Exception as e:
        print(f"Test {idx} failed:", e)
