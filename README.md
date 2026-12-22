# Non-Transitive RPS

Single-player non-transitive rock-paper-scissors with odd move counts (3–51), drag-and-drop move ordering, HMAC-SHA256 pre-round commitment verification, and an optional Gemini rules assistant.

## Stack

- ASP.NET Core (.NET 11)
- Vanilla HTML, CSS, and JavaScript (Web Crypto API)
- Gemini Interactions API (`gemini-3.5-flash-lite` by default)

## Local Run

Optional assistant configuration:

```bash
export GEMINI_API_KEY=your_api_key_here
# optional override: export GEMINI_MODEL=gemini-3.5-flash-lite
```

PowerShell:

```powershell
$env:GEMINI_API_KEY="your_api_key_here"
```

Run:

```bash
dotnet run
```

## Docker / Render

```bash
docker build -t non-transitive-game .
docker run -p 8080:8080 -e GEMINI_API_KEY=your_api_key_here non-transitive-game
```

On Render, deploy via Docker and set `GEMINI_API_KEY` in the dashboard environment variables.
