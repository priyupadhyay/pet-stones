#!/usr/bin/env python3
"""Pet Stones: shows your AI agents as a small 3D world. Serves the page and the data behind it. Python 3.9+, no packages.

  python3 petstones.py              open http://localhost:8788 on this computer
  python3 petstones.py --lan        also let other devices on your Wi-Fi open it, with a private link
  python3 petstones.py --print      print the data and stop
  python3 petstones.py --statusline use as the Claude Code status line; saves your weekly limit

It reads session names, project folder names, states, tool names and token counts. It never sends prompts or code."""
import hmac, json, os, pathlib, re, secrets, socket, sqlite3, subprocess, sys, threading, time
from datetime import date, datetime, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

HOME, HERE, PORT = pathlib.Path.home(), pathlib.Path(__file__).resolve().parent, 8788
SAVED = HOME / ".claude/pet-stones-limits.json"
DOING = {"Read": "Reading", "Grep": "Reading", "Glob": "Reading", "Edit": "Editing", "Write": "Editing", "NotebookEdit": "Editing",
         "Bash": "Running commands", "Monitor": "Running commands", "WebSearch": "Searching the web", "WebFetch": "Searching the web",
         "Agent": "Directing helpers", "Task": "Directing helpers", "Workflow": "Directing helpers", "SendMessage": "Sending a message"}
WAITING = {"permission prompt": "Wants permission"}


def read(path):
    try:
        return json.loads(path.read_text())
    except (OSError, ValueError):
        return {}


def safe(fn, fallback):
    """One broken source must not blank the screen."""
    try:
        return fn()
    except Exception as e:
        print(f"{getattr(fn, '__name__', 'source')}: {type(e).__name__}: {e}", file=sys.stderr)
        return fallback


# ---- Claude Code. These files are not a documented format, so an update can change them.
cache = {}


def tokens(path):
    """{message id: (day, output tokens)} for one session log. A reply is logged several times; the last copy counts."""
    info = path.stat()
    key = (info.st_mtime_ns, info.st_size)
    if cache.get(path, (None,))[0] != key:
        rows = {}
        with path.open(errors="ignore") as f:
            for line in f:
                if '"usage"' not in line:
                    continue
                try:
                    r = json.loads(line)
                    used = r["message"]["usage"].get("output_tokens") or 0
                    when = datetime.fromisoformat(r["timestamp"].replace("Z", "+00:00")).astimezone().date()
                    rows[r["message"].get("id") or r["uuid"]] = (when, used)
                except (ValueError, KeyError, TypeError, AttributeError):
                    continue
        cache[path] = (key, rows)
    return cache[path][1]


def output():
    """Output tokens for the last 7 days, and today's per project folder."""
    today, week, work = date.today(), {}, {}
    for path in (HOME / ".claude/projects").glob("**/*.jsonl"):
        try:
            if path.stat().st_mtime < time.time() - 8 * 86400:
                continue
            rows = tokens(path)
        except OSError:
            continue
        folder = path.relative_to(HOME / ".claude/projects").parts[0]
        for when, used in rows.values():
            week[when] = week.get(when, 0) + used
            if when == today:
                work[folder] = work.get(folder, 0) + used
    days = [week.get(today - timedelta(days=i), 0) for i in range(7)]
    return {"today": days[0] / max(1, *days), "best": days[0] > 1 and days[0] >= max(days), "work": work}


def last_tool(path):
    """The name of the latest tool in a session log. Its input is never read out."""
    for size in (400_000, 8_000_000):  # a large image can fill the end of the log
        with path.open("rb") as f:
            f.seek(max(0, path.stat().st_size - size))
            lines = f.read().decode(errors="ignore").splitlines()
        for line in reversed(lines):
            try:
                r = json.loads(line)
            except ValueError:
                continue
            content = (r.get("message") or {}).get("content") if isinstance(r, dict) and r.get("type") == "assistant" else None
            if isinstance(content, list) and content:
                names = [b.get("name") or "" for b in content if isinstance(b, dict) and b.get("type") == "tool_use"]
                return DOING.get(names[-1], "Using a tool") if names else "Thinking"
    return None


def alive(pid):
    try:
        os.kill(int(pid), 0)
        return True
    except PermissionError:
        return True
    except (OSError, TypeError, ValueError):
        return False


def claude(work):
    out = []
    for path in (HOME / ".claude/sessions").glob("*.json"):
        d = read(path)
        if not d.get("sessionId") or not alive(d.get("pid")):
            continue
        folder = re.sub(r"[^A-Za-z0-9]", "-", d.get("cwd") or "")
        log = HOME / ".claude/projects" / folder / f"{d['sessionId']}.jsonl"
        status = d.get("status") if d.get("status") in ("busy", "waiting") else "idle"
        helpers = sum(time.time() - p.stat().st_mtime < 60 for p in log.with_suffix("").glob("subagents/**/*.jsonl"))
        out.append({"id": d["sessionId"][:8], "name": d.get("name") or "Claude", "tool": "Claude Code", "status": status,
                    "project": os.path.basename(d.get("cwd") or "") or "home", "reason": WAITING.get(d.get("waitingFor"), "Waiting for you"),
                    "doing": safe(lambda: last_tool(log), None) if status == "busy" and log.exists() else None,
                    "helpers": helpers if status == "busy" else 0, "work": work.get(folder, 0),
                    "since": (d.get("statusUpdatedAt") or d.get("startedAt") or 0) / 1000})
    return out


# ---- other tools. Only Antigravity records a state; for Codex and Pi, a log written in the last 30 seconds counts as working.
def logs(tool, root):
    found = [p.stat().st_mtime for p in (HOME / root).glob("**/*.jsonl")]
    last = max(found, default=0)
    if last < time.time() - 86400:
        return []
    return [{"id": tool, "name": tool, "tool": tool, "project": tool.lower(), "since": last,
             "status": "busy" if time.time() - last < 30 else "idle"}]


def antigravity():
    db = HOME / ".gemini/antigravity-cli/conversation_summaries.db"
    if not db.exists():
        return []
    con = sqlite3.connect(f"file:{db}?mode=ro", uri=True, timeout=2)
    try:
        rows = con.execute("select last_modified_time, status, workspace_uris from conversation_summaries where nesting_depth = 0").fetchall()
    finally:
        con.close()
    latest = {}
    for when, status, where in rows:
        at = datetime.fromisoformat(when[:19] + "+00:00").timestamp()
        found = re.search(r'file://([^"\],\s]+)', where or "")
        project = os.path.basename(found[1].rstrip("/")) if found else "antigravity"
        if at > time.time() - 86400 and at > latest.get(project, {"since": 0})["since"]:
            latest[project] = {"id": "agy-" + project, "name": "Antigravity", "tool": "Antigravity", "project": project, "since": at,
                               "status": "busy" if status == "CASCADE_RUN_STATUS_RUNNING" else "idle"}
    return list(latest.values())


# ---- yours: config.json
def lines(source):
    """A list, or {"command": "..."} that prints one item per line, or {"file": "todo.md"} with open "- [ ]" items."""
    if isinstance(source, list):
        return [str(x) for x in source]
    if "file" in source:
        return re.findall(r"^\s*[-*] \[ \] (.+)$", pathlib.Path(source["file"]).expanduser().read_text(), re.M)
    done = subprocess.run(source["command"], shell=True, capture_output=True, text=True, timeout=20, stdin=subprocess.DEVNULL)
    if done.returncode:
        raise RuntimeError(done.stderr.strip()[-200:] or "command failed")
    return [x.strip() for x in done.stdout.splitlines() if x.strip()]


def yours():
    c = json.loads((HERE / "config.json").read_text()) if (HERE / "config.json").exists() else {}
    old = {p["label"]: p["items"] for p in slow["yours"].get("piles", [])}
    calls = [x.split(None, 1) for x in safe(lambda: lines(c.get("calls", [])), [])]
    return {"lead": c.get("lead"), "calls": [{"at": x[0], "title": x[1]} for x in calls if len(x) == 2 and re.fullmatch(r"\d\d:\d\d", x[0])],
            "piles": [{"label": p["label"], "items": safe(lambda: lines(p["items"]), old.get(p["label"], []))} for p in c.get("piles", [])[:2]]}


slow = {"output": {"today": 0, "best": False, "work": {}}, "yours": {}}


def refresh():
    while True:
        slow["output"] = safe(output, slow["output"])
        slow["yours"] = safe(yours, slow["yours"])
        time.sleep(60)


def state():
    o, mine = slow["output"], slow["yours"]
    agents = safe(lambda: claude(o["work"]), []) + safe(antigravity, []) + safe(lambda: logs("Codex", ".codex/sessions"), []) + safe(lambda: logs("Pi", ".pi/agent/sessions"), [])
    first = next((a for a in agents if a["name"] == mine.get("lead")), None)
    if first:
        first["lead"] = True
    week = read(SAVED)
    return {"agents": agents, "today": o["today"], "best": o["best"], "calls": mine.get("calls", []), "piles": mine.get("piles", []),
            "week": 1 - week["used"] / 100 if week.get("resets", 0) > time.time() else None}


def statusline():
    week = (json.load(sys.stdin).get("rate_limits") or {}).get("seven_day") or {}
    if week.get("used_percentage") is not None:
        SAVED.parent.mkdir(exist_ok=True)
        SAVED.write_text(json.dumps({"used": week["used_percentage"], "resets": week.get("resets_at") or 0}))
        print(f"Weekly {week['used_percentage']:.0f}%")


class Handler(BaseHTTPRequestHandler):
    key = None

    def do_GET(self):
        url = urlparse(self.path)
        host = (self.headers.get("Host") or "").rsplit(":", 1)[0]
        here = self.client_address[0] == "127.0.0.1" and host in ("localhost", "127.0.0.1")
        given = parse_qs(url.query).get("key", [""])[0]
        if not here and not (self.key and hmac.compare_digest(given.encode(), self.key.encode())):
            return self.send_error(403)
        if url.path == "/":
            body, kind = (HERE / "dist/index.html").read_bytes(), "text/html; charset=utf-8"
        elif url.path == "/api/state":
            body, kind = json.dumps(state()).encode(), "application/json"
        else:
            return self.send_error(404)
        self.send_response(200)
        for name, value in (("Content-Type", kind), ("Content-Length", str(len(body))), ("Cache-Control", "no-store"), ("Referrer-Policy", "no-referrer")):
            self.send_header(name, value)
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass


def lan_key():
    """The same link keeps working after a restart. Delete the file to make a new one."""
    path = HOME / ".config/pet-stones-key"
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as f:
            f.write(secrets.token_urlsafe(16))
    return path.read_text().strip()


def address():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        s.connect(("192.0.2.1", 9))  # sends nothing; only asks which address this computer uses
        return s.getsockname()[0]


if __name__ == "__main__":
    if sys.platform == "win32":
        sys.exit("Pet Stones runs on macOS and Linux. On Windows, only the page with made-up agents works.")
    if "--statusline" in sys.argv:
        statusline()
    elif "--print" in sys.argv:
        slow["output"], slow["yours"] = safe(output, slow["output"]), safe(yours, {})
        print(json.dumps(state(), indent=1))
    else:
        lan = "--lan" in sys.argv
        threading.Thread(target=refresh, daemon=True).start()
        print(f"This computer: http://localhost:{PORT}", flush=True)
        if lan:
            Handler.key = lan_key()
            print(f"Other devices: http://{address()}:{PORT}/?key={Handler.key}\nAnyone with that link on your network can see your session and project names.", flush=True)
        ThreadingHTTPServer(("0.0.0.0" if lan else "127.0.0.1", PORT), Handler).serve_forever()
