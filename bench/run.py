"""Paired, randomised load runs. Both servers get the same one CPU core; the load comes from others.

Each block runs both servers once per route, in random order, so drift on the host hits both.
Writes one JSON line per run: rate, latency and the CPU time the server used per request."""
import json, random, re, subprocess, sys, time
BLOCKS, SECS, CONNS = int(sys.argv[1]), int(sys.argv[2]), 64
out = open(sys.argv[3], "w")
SHOP = {"health": "/health", "item": "/items/57", "list": "/items?page=3", "order": "POST /orders"}
BOUND = {f"work{d}": f"/work/{d}" for d in (0, 5, 20, 100, 1000)}
SERVERS = {("shop", "fastapi"): "bf", ("shop", "artery"): "ba", ("bound", "fastapi"): "xf", ("bound", "artery"): "xa"}
sh = lambda *a: subprocess.run(a, check=True, capture_output=True, text=True).stdout
ids = {c: sh("docker", "inspect", "-f", "{{.Id}}", c).strip() for c in SERVERS.values()}
def cpu_us(c):
    with open(f"/sys/fs/cgroup/system.slice/docker-{ids[c]}.scope/cpu.stat") as f: return int(f.readline().split()[1])
UNIT = {"us": 1, "ms": 1e3, "s": 1e6}
def lat(text, p):
    v, u = re.search(rf"\b{p}%\s+([\d.]+)(us|ms|s)", text).groups(); return float(v) * UNIT[u]
def load(c, target, secs):
    extra = []
    if target.startswith("POST "): target, extra = target[5:], ["-s", "/work/bench/post.lua"]
    a = cpu_us(c)
    text = sh("docker", "exec", "artery-dev", "taskset", "-c", "2-5", "wrk", "-t4", f"-c{CONNS}", f"-d{secs}s", "--latency", *extra, f"http://{c}:8000{target}")
    used = cpu_us(c) - a
    n = int(re.search(r"(\d+) requests in", text)[1])
    bad = sum(map(int, re.findall(r"Non-2xx or 3xx responses: (\d+)", text))) + sum(map(int, re.findall(r"(?:connect|read|write|timeout) (\d+)", text)))
    return {"rps": float(re.search(r"Requests/sec:\s+([\d.]+)", text)[1]), "p50_us": lat(text, 50), "p99_us": lat(text, 99), "cpu_us": used / n, "requests": n, "bad": bad}
jobs = [("shop", k, v) for k, v in SHOP.items()] + [("bound", k, v) for k, v in BOUND.items()]
for app, name, target in jobs:
    for s in ("fastapi", "artery"): load(SERVERS[app, s], target, 2)
rng = random.Random(20261227)
for block in range(BLOCKS):
    for app, name, target in rng.sample(jobs, len(jobs)):
        for s in rng.sample(["fastapi", "artery"], 2):
            out.write(json.dumps({"block": block, "app": app, "route": name, "server": s, **load(SERVERS[app, s], target, SECS)}) + "\n"); out.flush()
