"""Sends the same requests to both servers and compares status and body."""
import json, sys, urllib.request, urllib.error
def call(base, method, path, body):
    data = None if body is None else (body if isinstance(body, str) else json.dumps(body)).encode()
    req = urllib.request.Request(base + path, data, {"Content-Type": "application/json"} if data else {}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=5) as r: status, raw = r.status, r.read().decode()
    except urllib.error.HTTPError as e: status, raw = e.code, None
    try: return status, json.loads(raw) if raw else raw
    except ValueError: return status, raw
line = lambda i, c: {"customer": "Ada \u00e9", "lines": [{"item": i, "count": c}, {"item": 2, "count": 1}]}
cases = [("GET", "/health", None)] + [("GET", f"/items{q}", None) for q in ("", "?page=1", "?page=5", "?page=0", "?page=6", "?page=x")] \
    + [("GET", f"/items/{i}", None) for i in (1, 57, 100, 101, 0, 9999)] \
    + [("POST", "/orders", b) for b in (line(1, 1), line(99, 99), line(1, 100), line(1, 0), line(500, 1), {"customer": "x", "lines": []}, {"customer": "x"}, "{bad", {"customer": 5, "lines": []})] \
    + [("GET", "/none", None), ("DELETE", "/items/1", None)]
same = 0
for c in cases:
    a, b = call(sys.argv[1], *c), call(sys.argv[2], *c)
    ok = a == b
    same += ok
    if not ok: print("DIFF", c, "\n  fastapi", str(a)[:150], "\n  artery ", str(b)[:150])
print(f"{same}/{len(cases)} same")
