# artery

Typed HTTP APIs with a docs page, in the shape of FastAPI, written in [Blood](https://github.com/anomalyco/blood) 0.0.25.

![The docs page](docs/img/docs-page.png)

```blood
namespace hello

@derive(std.Json, std.JsonSchema) struct Item { id: u64, name: str }

@derive(artery.Api)
service Shop {
    /// Read one item
    @http.get(path: "/items/{id}")
    fn item(id: u64) -> Item { Item { id, name: "item $id" } }
}
layer Shop.Live: Shop {}

pub fn main() fails { std.sys.IoError, http.RouteConflict } {
    let api = Shop.api("Shop")
    provide { std.sys.Host, Shop.Live, Shop.Http.App, artery.App(api) } { artery.serve(8000)? }
}
```

`/docs` has the page and `/openapi.json` has the OpenAPI 3.1 document.

## Speed

One processor core for each server, 64 connections, 30 paired runs of each route in random order. FastAPI 0.169.1 runs on uvicorn 0.58.0 with uvloop and httptools.

| Route | FastAPI, requests/s | artery, requests/s | Gain | 99% interval | Runs above 10x |
|---|---|---|---|---|---|
| Health check | 4,241 | 54,535 | 13.3x | 12.5 to 14.0 | 30 of 30 |
| Read one item | 3,575 | 51,370 | 14.4x | 13.7 to 15.0 | 30 of 30 |
| List 20 items | 3,012 | 39,062 | 13.0x | 12.4 to 13.6 | 30 of 30 |
| Post an order | 2,869 | 47,981 | 16.5x | 15.7 to 17.3 | 30 of 30 |

Both apps have 37 code lines and give the same answers. The artery app has more characters: 1,645 against 1,040.

**The gain is in the framework, not in your code.** It falls when a route does its own work:

| Work in each request | none | 5 µs | 20 µs | 100 µs | 1 ms |
|---|---|---|---|---|---|
| Gain | 14.7x | 10.8x | 6.5x | 2.8x | 1.3x |

A route that waits for a database gets almost no gain. The theorem, the proof and the tests are in [docs/proof.html](docs/proof.html). Raw data: [bench/results/runs.jsonl](bench/results/runs.jsonl).

## FastAPI to artery

| FastAPI | artery |
|---|---|
| `@app.get("/items/{id}")` | `@http.get(path: "/items/{id}")` on a service method |
| Path, query and body by signature | Same rule: name in the path, struct on POST, PUT or PATCH, else query |
| `Query(ge=1, le=5)` | `@derive(artery.Param) @artery.Param(min: 1, max: 5) struct Page { value: u64 }` |
| `Field(gt=0, le=99)` | `type Count = u64 where self > 0 && self <= 99` |
| Headers, cookies, forms | `@http.headers`, `@http.cookies`, `@http.form` |
| `UploadFile` | `artery.parts(req)?` |
| `HTTPException(404)` | `fail std.NotFound {}`, or your own error with `impl http.Status` |
| `Depends` | A service method with no route; a layer gives it, and a test can give another |
| `HTTPBearer`, `APIKeyHeader` | `auth: .Bearer { token }`, `.ApiKey { header, key }`, and `public: true` on a route |
| `CORSMiddleware` | `cors: http.CorsConfig { ... }` |
| Middleware | A layer that wraps `http.App` |
| `include_router`, `mount` | `@http.mount(path: ...)` |
| `StaticFiles` | `files: "folder"` |
| `BackgroundTasks` | A channel and a `fork` in `main` |
| `lifespan` | Code before and after `serve` in `main` |
| `WebSocket` | The `artery.Sockets` service |
| `EventSourceResponse` | `Sockets.events()` and `http.SseHub.publish` |
| `def` routes in a thread pool | `body_plan: .Worker` |
| `TestClient` | `http.call(.Get, "/items/1")` |
| `/docs`, `/openapi.json` | Same paths, no CDN |

[example/main.blood](example/main.blood) uses most of these in one file.

## Differences and gaps

- A path value that does not parse answers 404. FastAPI answers 422.
- Your own error types show as `default` in the docs, not with their status code.
- There is no ReDoc page, no OAuth2 login form in the docs, and no scopes.
- A route runs on one thread unless it is `body_plan: .Worker`. A slow route without it stops the others.
- A trap, such as an index out of range, stops the whole process. Run it under a supervisor that restarts it.
- Blood's TLS and crypto have had no security audit. Put a proxy with TLS in front.
- Blood is at 0.0.x, so a new version can break your code. The Docker image pins 0.0.25.

## Connection limit

A server holds 50,000 open connections. It closes the next one immediately. To change the limit, give `max_conns`:

```blood
artery.serve(8000, max_conns: 100_000)?
```

`artery.serve_all` has the same setting. If you give your own `http.ServeOptions` and no `max_conns`, the limit is Blood's default of 10,000.

The operating system also has a limit: each connection uses one open file. In Docker, this limit can be 1,024 files. Set a higher limit:

```sh
docker run --ulimit nofile=101000 ...
```

The server writes a log line for each of these conditions:

| `event` | Condition | New connections |
|---|---|---|
| `file_limit_low` | At start, the file limit is less than `max_conns` | No effect yet |
| `max_conns_reached` | The server is at `max_conns` | The server closes them |
| `file_limit_reached` | The process cannot open more files | They wait, with no answer |

The server can find `file_limit_low` on Linux only. The last two lines occur again each minute while the condition continues. WebSockets and other files that the app opens also count, so `max_conns_reached` can occur a small number of connections too early.

Measured on one processor core, with 50,000 connections open and one request on each, four times:

| Function | Connections open | Requests answered | Memory for each connection |
|---|---|---|---|
| `serve` | 50,000 | 200,000 of 200,000 | 4.3 KB |

This is container memory: the process and the kernel's sockets. Large requests and slow clients use more. `serve_all` uses `io_uring` if the system permits it, and then a connection used 8.5 KB. Docker does not permit it by default. A connection that sends no request for 60 seconds is closed. This is `config.idle_ms` in `http.ServeOptions`. WebSockets have a different limit: `artery.MAX_SOCKETS`, 200 at the same time.

To do this test again, build a server into an empty folder and run `python3 bench/conns.py <folder> --conns 51000 --nofile 200000`.

## Run it

```sh
docker build -t artery-blood docker
docker run --rm -it -v "$PWD:/work" -p 8080:8080 artery-blood blood run example.main   # http://localhost:8080/docs
docker run --rm -v "$PWD:/work" artery-blood blood test
```

The [film](https://github.com/jondoescoding/artery/releases/tag/v0.1.0) is made with [Bloodshot](https://github.com/anomalyco/bloodshot) from `video/artery_film.blood`.
