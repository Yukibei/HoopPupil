import unittest
from tempfile import TemporaryDirectory
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException
from langgraph.checkpoint.sqlite import SqliteSaver

from main import Resume, Start, advance, app
from report_graph import compile_report


class WorkflowTest(unittest.TestCase):
    def setUp(self):
        directory = TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.db = str(Path(directory.name) / 'graph.sqlite')
        self.run_id = uuid4()
        self.connect()

    def connect(self):
        saver = SqliteSaver.from_conn_string(self.db)
        self.connection = saver.__enter__()
        self.addCleanup(saver.__exit__, None, None, None)
        app.state.graph = compile_report(self.connection)

    def answer(self, outcome: str):
        current = advance(self.run_id)
        answer = Resume(revision=current.revision, interruptId=current.interruptId, outcome=outcome)
        return advance(self.run_id, event=answer)

    def test_resume_and_reject_stale_event(self):
        start = advance(self.run_id, create=Start(runId=self.run_id, workflow='report'))
        stale = Resume(revision=0, interruptId=start.interruptId, outcome='unique')
        self.assertEqual(self.answer('multiple').step, 'choose_player')
        self.connect()
        with self.assertRaises(HTTPException) as error:
            advance(self.run_id, event=stale)
        self.assertEqual(error.exception.status_code, 409)
        self.assertEqual(self.answer('verified').step, 'list_seasons')
        self.assertIsNone(self.answer('unavailable').step)

    def test_report_needs_confirmation(self):
        advance(self.run_id, create=Start(runId=self.run_id, workflow='report'))
        for outcome in ('unique', 'choose', 'verified', 'verified'):
            self.answer(outcome)
        with self.assertRaises(HTTPException) as error:
            self.answer('saved')
        self.assertEqual(error.exception.status_code, 422)
        self.assertIsNone(self.answer('rejected').step)

    def test_compare_read_only(self):
        advance(self.run_id, create=Start(runId=self.run_id, workflow='report'))
        for outcome in ('unique', 'second_player', 'unique', 'choose', 'verified', 'compare'):
            self.answer(outcome)
        self.assertIsNone(self.answer('compared').step)

    def test_post_edit_invalidates_preview(self):
        advance(self.run_id, create=Start(runId=self.run_id, workflow='share'))
        for outcome in ('found', 'preview', 'edit'):
            self.answer(outcome)
        with self.assertRaises(HTTPException):
            self.answer('approved')
        self.assertIsNone(self.answer('cancelled').step)

    def test_empty_video_and_page_failure(self):
        advance(self.run_id, create=Start(runId=self.run_id, workflow='video'))
        self.assertIsNone(self.answer('empty').step)
        self.run_id = uuid4()
        advance(self.run_id, create=Start(runId=self.run_id, workflow='pages'))
        self.assertEqual(self.answer('next').revision, 1)
        self.assertIsNone(self.answer('failed').step)

    def test_memory_requires_approval(self):
        advance(self.run_id, create=Start(runId=self.run_id, workflow='memory'))
        with self.assertRaises(HTTPException):
            self.answer('saved')
        self.assertEqual(self.answer('approved').step, 'save_memory')
        self.assertIsNone(self.answer('saved').step)

    def test_video_wait_is_not_success(self):
        advance(self.run_id, create=Start(runId=self.run_id, workflow='video'))
        for outcome in ('processing', 'refresh', 'ready', 'selected', 'approved', 'submitted'):
            self.answer(outcome)
        self.assertEqual(self.answer('processing').step, 'wait_clip')
        self.assertIsNone(self.answer('completed').step)
