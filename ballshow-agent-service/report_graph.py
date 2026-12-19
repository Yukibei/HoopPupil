from collections.abc import Callable
from typing import Literal, TypedDict

from langgraph.checkpoint.sqlite import SqliteSaver
from langgraph.graph import END, START, StateGraph
from langgraph.types import interrupt


Workflow = Literal['report', 'share', 'video', 'pages', 'query', 'memory']


class ReportState(TypedDict):
    workflow: Workflow
    outcome: str
    revision: int


Stop = Literal['cancelled', 'failed', 'expired']
STOPS: tuple[Stop, ...] = ('cancelled', 'failed', 'expired')

# Java owns the evidence and checks the business result behind each outcome.
TRANSITIONS: dict[str, dict[str, str]] = {
    'query_tool': {'done': END},
    'confirm_memory': {'approved': 'save_memory', 'rejected': END},
    'save_memory': {'saved': END},
    'page_action': {'next': 'page_action', 'done': END, 'manual': END},
    'check_video': {'ready': 'pick_segment', 'processing': 'wait_video', 'empty': END},
    'wait_video': {'refresh': 'check_video'},
    'pick_segment': {'selected': 'confirm_clip'},
    'confirm_clip': {'approved': 'submit_clip', 'rejected': END},
    'submit_clip': {'submitted': 'wait_clip'},
    'wait_clip': {'processing': 'wait_clip', 'completed': END},
    'load_shot': {'found': 'edit_draft', 'missing': END},
    'edit_draft': {'preview': 'confirm_post'},
    'confirm_post': {'edit': 'edit_draft', 'approved': 'publish_post', 'rejected': END},
    'publish_post': {'published': END},
    'search_players': {'empty': 'correct_name', 'multiple': 'choose_player', 'unique': 'list_seasons'},
    'correct_name': {'corrected': 'search_players'},
    'choose_player': {'verified': 'list_seasons', 'change_name': 'correct_name'},
    'list_seasons': {'unavailable': END, 'choose': 'choose_season', 'matched': 'read_statistics',
                     'second_player': 'search_players', 'no_overlap': END},
    'choose_season': {'verified': 'read_statistics', 'change_player': 'correct_name'},
    'read_statistics': {'no_games': END, 'verified': 'confirm_report', 'compare': 'compare_statistics'},
    'compare_statistics': {'compared': END, 'no_games': END},
    'confirm_report': {
        'approved': 'save_report', 'rejected': END,
        'change_player': 'correct_name', 'change_season': 'choose_season',
    },
    'save_report': {'saved': 'open_report', 'unknown': 'reconcile_report'},
    'reconcile_report': {'saved': 'open_report', 'unresolved': END},
    'open_report': {'opened': END, 'manual': END, 'retry': 'open_report'},
}


def wait_for(step: str) -> Callable[[ReportState], ReportState]:
    def receive(state: ReportState) -> ReportState:
        result: str = interrupt(step)
        return ReportState(workflow=state['workflow'], outcome=result, revision=state['revision'] + 1)

    return receive


def route(state: ReportState) -> str:
    return state['outcome']


def compile_report(saver: SqliteSaver):
    graph = StateGraph(ReportState)
    graph.add_conditional_edges(START, lambda state: state['workflow'],
                                {'report': 'search_players', 'share': 'load_shot', 'video': 'check_video',
                                 'pages': 'page_action', 'query': 'query_tool', 'memory': 'confirm_memory'})
    for step, edges in TRANSITIONS.items():
        graph.add_node(step, wait_for(step))
        graph.add_conditional_edges(step, route, {**edges, **{stop: END for stop in STOPS}})
    return graph.compile(checkpointer=saver)
