from typing import Annotated

from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel, Field


class Item(BaseModel):
    id: int
    name: str
    price: int
    tags: list[str]


class Line(BaseModel):
    item: int
    count: Annotated[int, Field(gt=0, le=99)]


class Order(BaseModel):
    customer: str
    lines: list[Line]


class Receipt(BaseModel):
    customer: str
    total: int
    lines: int


ITEMS = [Item(id=i, name=f"item {i}", price=i * 10, tags=["new", "blue"]) for i in range(1, 101)]
app = FastAPI(title="Shop")


@app.get("/health")
async def health() -> str:
    return "ok"


@app.get("/items")
async def items(page: Annotated[int, Query(ge=1, le=5)] = 1) -> list[Item]:
    return ITEMS[(page - 1) * 20 : page * 20]


@app.get("/items/{id}")
async def item(id: int) -> Item:
    if not 1 <= id <= len(ITEMS):
        raise HTTPException(404)
    return ITEMS[id - 1]


@app.post("/orders", status_code=201)
async def order(order: Order) -> Receipt:
    total = 0
    for line in order.lines:
        total += (await item(line.item)).price * line.count
    return Receipt(customer=order.customer, total=total, lines=len(order.lines))
