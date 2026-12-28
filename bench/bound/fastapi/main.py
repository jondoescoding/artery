"""Work that no framework can speed up: a busy wait of `us` microseconds."""
from time import perf_counter_ns

from fastapi import FastAPI

app = FastAPI()


@app.get("/work/{us}")
async def work(us: int) -> int:
    end = perf_counter_ns() + us * 1000
    while perf_counter_ns() < end:
        pass
    return us
