"""Holds many connections open at once and asks on all of them, to find which limit stops a server.

    python3 bench/conns.py build/shop --conns 30000 --nofile 65536

Runs on the host and starts two containers from the artery-blood image: the server, with one core and
its own file limit, and the client, in the server's network and process view. Nothing leaves the
loopback of that network. The client dials from 127.0.0.2, 127.0.0.3 and so on, 10,000 connections
from each, so the client's ports are never the limit. Prints one JSON line for each step.

The build is a folder that holds only the server's binary."""
import argparse, json, os, resource, selectors, socket, subprocess, sys, time

PER_ADDRESS = 10_000  # with more, Linux takes long to find a free port


def client(port: int, path: str, conns: int, rounds: int, pause: float):
    soft, hard = resource.getrlimit(resource.RLIMIT_NOFILE)
    resource.setrlimit(resource.RLIMIT_NOFILE, (hard, hard))
    pid = next(int(p) for p in os.listdir("/proc") if p.isdigit() and b"/server/" in open(f"/proc/{p}/cmdline", "rb").read()[:9])
    say = lambda step, **more: print(json.dumps({"step": step, "server_rss_kb": rss(pid), "server_files": len(os.listdir(f"/proc/{pid}/fd")), **more}), flush=True)
    say("start")
    held: list[socket.socket] = []
    refused = 0
    began = time.time()
    for i in range(conns):
        s = socket.socket()
        s.setsockopt(socket.SOL_IP, 24, 1)  # IP_BIND_ADDRESS_NO_PORT: the port is picked at connect
        s.bind((f"127.0.0.{2 + i // PER_ADDRESS}", 0))
        s.settimeout(3)
        try:
            s.connect(("127.0.0.1", port))
            held.append(s)
        except OSError:
            refused += 1
            if refused >= 20: break  # the listen queue is full: more dials only wait
        if i % 200 == 199: time.sleep(0.01)  # stay below the 1,024 places in the listen queue
    time.sleep(1)
    for s in held: s.setblocking(False)
    first_closed = next((i + 1 for i, s in enumerate(held) if closed(s)), None)
    live = [s for s in held if not closed(s)]
    say("open", dialled=len(held) + refused, dial_timed_out=refused, closed_by_server=len(held) - len(live), first_closed=first_closed, open=len(live), seconds=round(time.time() - began, 1))
    for n in range(rounds):
        t = time.time()
        ok = ask(live, f"GET {path} HTTP/1.1\r\nHost: a\r\n\r\n".encode())
        say("asked", round=n + 1, asked=len(live), answered=ok, seconds=round(time.time() - t, 2))
        time.sleep(pause)
    still = sum(not closed(s) for s in live)
    say("end", still_open=still)
    for s in held: s.close()
    time.sleep(2)
    say("after_close")


def rss(pid: int) -> int:
    return int(next(l for l in open(f"/proc/{pid}/status") if l.startswith("VmRSS")).split()[1])


def closed(s: socket.socket) -> bool:
    try: return s.recv(1, socket.MSG_PEEK) == b""
    except BlockingIOError: return False
    except OSError: return True


def ask(live: list[socket.socket], request: bytes, wait: float = 15) -> int:
    """One request on every connection, sent before any answer is read. Counts the 200 answers."""
    sel = selectors.EpollSelector()
    for s in live:
        try: s.send(request)
        except OSError: continue
        sel.register(s, selectors.EVENT_READ)
    ok, end = 0, time.time() + wait
    while sel.get_map() and time.time() < end:
        for key, _ in sel.select(1):
            try: got = key.fileobj.recv(4096)
            except OSError: got = b""
            sel.unregister(key.fileobj)
            ok += got.startswith(b"HTTP/1.1 200")
    sel.close()
    return ok


def host(a):
    sh = lambda *c: subprocess.run(c, check=True, capture_output=True, text=True).stdout.strip()
    repo = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    build = os.path.abspath(a.build)
    binary = next(f for f in sorted(os.listdir(build)) if os.access(f"{build}/{f}", os.X_OK) and os.path.isfile(f"{build}/{f}"))
    name = f"artery-conns-{os.getpid()}"
    server = sh("docker", "run", "-d", "--name", name, "--cpuset-cpus", "1", "--memory", "2g", "--ulimit", f"nofile={a.nofile}:{a.nofile}",
        *a.docker, "-v", f"{build}:/server:ro", "artery-blood", f"/server/{binary}")
    try:
        time.sleep(1)
        cgroup = f"/sys/fs/cgroup/system.slice/docker-{server}.scope/memory.current"
        p = subprocess.Popen(["docker", "run", "--rm", "--name", name + "-client", "--cpuset-cpus", "2-3", "--memory", "3g", "--ulimit", "nofile=200000:200000",
            "--network", f"container:{name}", "--pid", f"container:{name}", "-v", f"{repo}/bench:/bench:ro", "artery-blood",
            "python3", "/bench/conns.py", "--client", str(a.port), a.path, str(a.conns), str(a.rounds), str(a.pause)], stdout=subprocess.PIPE, text=True)
        for line in p.stdout:
            with open(cgroup) as f: print(json.dumps({**json.loads(line), "server_container_kb": int(f.read()) // 1024}), flush=True)
        if p.wait(): sys.exit(p.returncode)
        logs = subprocess.run(["docker", "logs", name], capture_output=True, text=True)
        lines = [l for l in (logs.stdout + logs.stderr).splitlines() if '"event":"request"' not in l]
        print(json.dumps({"step": "log", "lines": lines[:20]}))
    finally:
        subprocess.run(["docker", "rm", "-f", name, name + "-client"], capture_output=True)


if __name__ == "__main__":
    if sys.argv[1:2] == ["--client"]:
        port, path, conns, rounds, pause = sys.argv[2:]
        client(int(port), path, int(conns), int(rounds), float(pause))
    else:
        p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
        p.add_argument("build")
        p.add_argument("--port", type=int, default=8000)
        p.add_argument("--path", default="/health", help="a GET route that answers 200")
        p.add_argument("--conns", type=int, default=30_000)
        p.add_argument("--nofile", type=int, default=65_536, help="the server's file limit")
        p.add_argument("--rounds", type=int, default=3)
        p.add_argument("--pause", type=float, default=5, help="seconds between rounds; the server closes a connection idle for 60")
        p.add_argument("--docker", action="append", default=[], help="one more docker run argument for the server")
        host(p.parse_args())
