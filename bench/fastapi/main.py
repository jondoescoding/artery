from typing import Annotated
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI()


class Note(BaseModel):
    id: int
    text: str


class Search(BaseModel):
    text: str
    limit: Annotated[int, Field(gt=0, le=500)] = 50


@app.get("/notes/{id}")
async def get(id: int) -> Note:
    if id != 1:
        raise HTTPException(404)
    return Note(id=id, text="milk")


@app.post("/notes/search")
async def search(search: Search) -> list[Note]:
    return [Note(id=search.limit, text=search.text)]
