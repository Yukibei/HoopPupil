import os
import secrets
from contextlib import asynccontextmanager
from pathlib import Path
from threading import Lock
from uuid import UUID

from fastapi import Depends, FastAPI, Header, HTTPException
from langchain_core.runnables import RunnableConfig
from langgraph.checkpoint.sqlite import SqliteSaver
from langgraph.types import Command
from pydantic import BaseModel, ConfigDict, Field

from report_graph import ReportState, STOPS, TRANSITIONS, Workflow, compile_report


class RequestModel(BaseModel):
    model_config = ConfigDict(extra='forbid')


class Start(RequestModel):
    runId: UUID
    workflow: Workflow


class Resume(RequestModel):
    revision: int = Field(ge=0, strict=True)
    interruptId: str = Field(min_length=1, max_length=128)
    outcome: str = Field(min_length=1, max_length=32)


class Snapshot(BaseModel):
    runId: UUID
    revision: int
    step: str | None
    interruptId: str | None
    outcome: str


def authenticate(authorization: str = Header(default='')) -> None:
    if not secrets.compare_digest(authorization.encode(), app.state.authorization):
        raise HTTPException(401)


@asynccontextmanager
async def lifespan(api: FastAPI):
    directory = Path(__file__).resolve().parent / '.state'
    directory.mkdir(mode=0o700, exist_ok=True)
    key = os.environ.get('BALLSHOW_AGENT_TOKEN')
    if not key:
        key_path = directory / 'local.token'
        if not key_path.exists():
            with key_path.open('x', encoding='ascii') as stream:
                key_path.chmod(0o600)
                stream.write(secrets.token_hex(32))
        key = key_path.read_text(encoding='ascii').strip()
    if len(key) < 32:
        raise RuntimeError('Invalid agent token')
    api.state.authorization = f'Bearer {key}'.encode()
    with SqliteSaver.from_conn_string(str(directory / 'report-v1.sqlite')) as saver:
        saver.setup()
        api.state.graph = compile_report(saver)
        yield


app = FastAPI(lifespan=lifespan, openapi_url=None)
lock = Lock()


@app.get('/health')
def health() -> str:
    return 'ballshow-agent-v1'


def advance(run_id: UUID, *, create: Start | None = None, event: Resume | None = None) -> Snapshot:
    graph = app.state.graph
    config = RunnableConfig(configurable={'thread_id': str(run_id)})
    with lock:
        state = graph.get_state(config)
        if not state.values:
            if not create:
                raise HTTPException(404)
            graph.invoke(ReportState(workflow=create.workflow, outcome='created', revision=0), config, durability='sync')
            state = graph.get_state(config)
        elif state.next and not state.interrupts:
            # A crash may have persisted the edge but not the following interrupt.
            graph.invoke(None, config, durability='sync')
            state = graph.get_state(config)
        if event:
            if (not state.interrupts or state.interrupts[0].id != event.interruptId
                    or state.values['revision'] != event.revision):
                raise HTTPException(409, 'Stale step')
            step = state.interrupts[0].value
            if event.outcome not in STOPS and event.outcome not in TRANSITIONS[step]:
                raise HTTPException(422, 'Unexpected outcome')
            graph.invoke(Command(resume=event.outcome), config, durability='sync')
            state = graph.get_state(config)
        pending = state.interrupts[0] if state.interrupts else None
        return Snapshot(runId=run_id, revision=state.values['revision'], outcome=state.values['outcome'],
                        step=pending.value if pending else None, interruptId=pending.id if pending else None)


@app.post('/runs', dependencies=[Depends(authenticate)])
def start(request: Start) -> Snapshot:
    return advance(request.runId, create=request)


@app.get('/runs/{run_id}', dependencies=[Depends(authenticate)])
def snapshot(run_id: UUID) -> Snapshot:
    return advance(run_id)


@app.post('/runs/{run_id}/resume', dependencies=[Depends(authenticate)])
def resume(run_id: UUID, request: Resume) -> Snapshot:
    return advance(run_id, event=request)
