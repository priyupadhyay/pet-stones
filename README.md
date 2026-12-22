# Pet Stones

![A phone on a wooden stand beside a laptop. Its screen shows an agent with a red flag that needs you.](docs/dock.jpg)

Remember pet rocks? These ones watch your AI coding agents. Put an old phone on your desk, and a small 3D world on its screen shows who is working, who is done, and who needs you. It also runs in any modern browser.

- Each **character** is one agent session. What it holds is the last tool it used: a keyboard, a pencil, a book, a globe.
- Each **red rock** is a project. It grows with the tokens written there today.
- The **stone in the clock** is today against your best day this week.
- **Crates** are things waiting for you, such as pull requests or to-dos.
- A **red flag** means an agent needs you. The camera goes there at once.
- The light follows the real time of day.

No AI model runs behind it. It reads files that are already on your computer.

## Try it

You need Node 20 or later, and Python 3.9 or later.

```
npm install && npm run build
```

Open `dist/index.html`. It shows made-up agents. Drag up or down to run the day forwards and back.

## Show your own agents

```
python3 petstones.py
```

Open http://localhost:8788. Claude Code sessions on that computer appear by themselves.

| Tool | What you get |
|---|---|
| Claude Code | Name, project, state, last tool, helpers, tokens |
| Antigravity CLI | Project, working or idle |
| Codex, Pi | One character each. "Working" means its log changed in the last 30 seconds |

This works on macOS and Linux, not on Windows. It shows up to seven projects at once; agents that need you or are working come first. The tools don't document these files, so an update can break it. `python3 petstones.py --print` shows what it found.

## Add your calls and to-dos

Copy `config.example.json` to `config.json`. `lead` is the name of the session that stands in front. Each of the two crate piles takes a list, a Markdown file with `- [ ]` items, or a command that prints one item per line. `calls` works the same way, with lines like `09:30 Standup`.

A list you type in is not live. If a call moves, the screen won't know, so use a command where you can.

The commands in `config.json` run on your computer every minute. Only put in commands you trust.

## Put it on an old phone

```
python3 petstones.py --lan
```

1. Open the link it prints on the phone, on the same Wi-Fi.
2. Stand the phone sideways on your desk and plug it in.
3. On Android, turn on "Stay awake" in developer options, so the screen stays on while it charges.
4. Tap the screen once for full screen. Tap again to leave. On an iPhone, use "Add to Home Screen" instead (not tested yet).

Leave the script running on your computer. If the computer sleeps, the phone keeps the last picture and says "Computer offline".

Check the battery first. An old battery that is always plugged in can swell. If the phone has a charge limit, turn it on, and stop using the phone if the back lifts or it gets hot.

Anyone on your network who has the link can see your session names, project names, calls and crate items. The link is not encrypted, so use it only on a network you trust. Prompts and code are never sent.

## Show the weekly limit

Claude Code gives plan limits to its status line. Add this to `~/.claude/settings.json`, with your own path. It replaces the status line you have now.

```json
{"statusLine": {"type": "command", "command": "python3 /path/to/pet-stones/petstones.py --statusline"}}
```

## Make it yours

- `src/world.js` holds the characters (`KIND`), what they do (`ACT`), the camera shots (`scene`) and the light (`keys`).
- To add another tool, return its agents from `state()` in `petstones.py` with their own `tool` name. They get a plain character until you add one to `KIND`.
- `src/demo.js` shows the data the page expects. Any program that returns that shape from `/api/state` can drive it.
- `src/film.js` is the shot list for the film. `node tools/film.mjs film.mp4` renders it, using Chrome and ffmpeg.

One rule kept this useful: nothing goes on screen unless it stands for something real.

## Credits

MIT licence, see `LICENSE`. Built with three.js (MIT). The typefaces Anton and Figtree use the SIL Open Font License. Their licence texts are in `THIRD-PARTY.txt`. This is an unofficial project. Claude, Antigravity and Codex belong to their owners, who have not endorsed it.
