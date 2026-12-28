"""Reads runs.jsonl and tests the claim "artery serves at least 10 times the requests of FastAPI".

Per route: the paired log ratio of each block, a 99% t interval, and an exact sign test of H0: median ratio <= 10,
with Holm's correction over the shop routes. Then the cost model: S(w) = (f + w) / (a + w)."""
import collections, json, math, statistics as st, sys
runs = [json.loads(l) for l in open(sys.argv[1])]
T995 = {29: 2.756, 19: 2.861, 9: 3.250}
by = collections.defaultdict(dict)
for r in runs: by[r["app"], r["route"], r["block"]][r["server"]] = r
routes = list(dict.fromkeys((r["app"], r["route"]) for r in runs))
def sign_p(k, n): return sum(math.comb(n, i) for i in range(k, n + 1)) / 2**n
out = {"runs": len(runs), "bad": sum(r["bad"] for r in runs), "requests": sum(r["requests"] for r in runs), "routes": {}}
def interval(xs):
    m, h = st.mean(xs), T995[len(xs) - 1] * st.stdev(xs) / math.sqrt(len(xs)); return m, m - h, m + h
for app, route in sorted(routes):
    pairs = [v for (a, r, _), v in sorted(by.items(), key=lambda x: x[0][2]) if (a, r) == (app, route)]
    ratio = lambda key, inv=False: [math.log(p["fastapi"][key] / p["artery"][key] if inv else p["artery"][key] / p["fastapi"][key]) for p in pairs]
    med = lambda s, k: st.median(p[s][k] for p in pairs)
    m, lo, hi = map(math.exp, interval(ratio("rps")))
    c, clo, chi = map(math.exp, interval(ratio("cpu_us", True)))
    wins = sum(x > math.log(10) for x in ratio("rps"))
    out["routes"][route] = {"app": app, "n": len(pairs), "fastapi_rps": round(med("fastapi", "rps")), "artery_rps": round(med("artery", "rps")), "ratio": m, "lo": lo, "hi": hi,
        "min": math.exp(min(ratio("rps"))), "wins10": wins, "p10": sign_p(wins, len(pairs)), "cpu_ratio": c, "cpu_lo": clo, "cpu_hi": chi,
        "fastapi_cpu": med("fastapi", "cpu_us"), "artery_cpu": med("artery", "cpu_us"),
        "fastapi_p50": med("fastapi", "p50_us"), "artery_p50": med("artery", "p50_us"), "fastapi_p99": med("fastapi", "p99_us"), "artery_p99": med("artery", "p99_us")}
shop = sorted((k for k, v in out["routes"].items() if v["app"] == "shop"), key=lambda k: out["routes"][k]["p10"])
worst = 0
for i, k in enumerate(shop): worst = max(worst, min(1, out["routes"][k]["p10"] * (len(shop) - i))); out["routes"][k]["p_holm"] = worst
# Model: seconds of core per request = fixed cost + work. Fixed costs come from w = 0 alone; the other points test the model.
R = out["routes"]; f, a = 1e6 / R["work0"]["fastapi_rps"], 1e6 / R["work0"]["artery_rps"]
out["model"] = {"f": f, "a": a, "w10": (f - 10 * a) / 9, "limit0": f / a, "check": {w: {"predicted": (f + w) / (a + w), "measured": R[f"work{w}"]["ratio"], "lo": R[f"work{w}"]["lo"], "hi": R[f"work{w}"]["hi"]} for w in (5, 20, 100, 1000)}}
json.dump(out, open(sys.argv[2], "w"), indent=1)
for k, v in R.items(): print(f"{k:9} n{v['n']} {v['fastapi_rps']:>6} -> {v['artery_rps']:>6} rps  x{v['ratio']:.2f} [{v['lo']:.2f}, {v['hi']:.2f}] min x{v['min']:.2f}  >10 in {v['wins10']}/{v['n']} p={v['p10']:.2g}  cpu x{v['cpu_ratio']:.2f}  p99 {v['fastapi_p99']/1e3:.0f} -> {v['artery_p99']/1e3:.1f} ms")
print(json.dumps(out["model"], indent=1), "\nbad", out["bad"], "requests", out["requests"])
