package hoop.ballshow.ai.assistant.mapper;

import hoop.ballshow.ai.assistant.graph.ReportGraphClient.Snapshot;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

public interface AssistantGraphMapper
{
    @Update("UPDATE bball_ai_graph_run SET outcome='cancelled',finished_at=NOW(3),step=NULL,interrupt_id=NULL,revision=revision+1 "
        + "WHERE run_id=#{runId} AND revision=#{revision} AND finished_at IS NULL")
    int stopCurrent(Snapshot state);

    @Select("SELECT run_id FROM bball_ai_graph_run WHERE user_id=#{user} AND session_id=#{session} ORDER BY message_id DESC LIMIT 1")
    String latest(@Param("user") Long user, @Param("session") Long session);

    @Select("SELECT task_state FROM bball_ai_graph_run WHERE run_id=#{runId} AND revision=#{revision}")
    String state(Snapshot current);

    @Update("UPDATE bball_ai_graph_run SET outcome='cancelled',finished_at=NOW(3),step=NULL,interrupt_id=NULL,revision=revision+1 "
        + "WHERE user_id=#{user} AND active_session=#{session}")
    int stop(@Param("user") Long user, @Param("session") Long session);

    @Insert("INSERT INTO bball_ai_graph_run(run_id,user_id,session_id,message_id,task_state,workflow) "
        + "SELECT #{id},s.user_id,s.session_id,m.message_id,#{state},#{workflow} FROM bball_ai_assistant_session s "
        + "JOIN bball_ai_assistant_message m ON m.session_id=s.session_id AND m.user_id=s.user_id "
        + "WHERE s.session_id=#{session} AND s.user_id=#{user} AND m.message_id=#{message}")
    int create(@Param("id") String id, @Param("user") Long user, @Param("session") Long session,
               @Param("message") Long message, @Param("state") String state, @Param("workflow") String workflow);

    @Select("SELECT r.run_id AS runId,r.revision,r.step,r.interrupt_id AS interruptId,r.outcome "
        + "FROM bball_ai_graph_run r JOIN bball_ai_assistant_session s ON s.session_id=r.session_id "
        + "AND s.user_id=r.user_id WHERE r.run_id=#{id} AND r.user_id=#{user} AND r.session_id=#{session}")
    Snapshot owned(@Param("id") String id, @Param("user") Long user, @Param("session") Long session);

    @Update("UPDATE bball_ai_graph_run SET revision=#{next.revision},step=#{next.step},"
        + "interrupt_id=#{next.interruptId},outcome=#{next.outcome},"
        + "finished_at=IF(#{next.step} IS NULL,NOW(3),NULL) "
        + "WHERE run_id=#{next.runId} AND revision=#{expected} AND finished_at IS NULL")
    int project(@Param("next") Snapshot next, @Param("expected") int expected);

    @Insert("INSERT INTO bball_ai_graph_step(run_id,revision,step,interrupt_id,event_id) "
        + "SELECT run_id,revision,step,interrupt_id,#{event} FROM bball_ai_graph_run "
        + "WHERE run_id=#{s.runId} AND revision=#{s.revision} AND interrupt_id=#{s.interruptId} "
        + "AND finished_at IS NULL AND remaining_calls>=#{cost} AND remaining_ms>0")
    int claim(@Param("s") Snapshot state, @Param("event") String event, @Param("cost") int cost);

    @Update("UPDATE bball_ai_graph_step t JOIN bball_ai_graph_run r ON r.run_id=t.run_id AND r.revision=t.revision "
        + "SET t.outcome=#{outcome},t.result_ref=#{ref},t.completed_at=NOW(3),"
        + "r.task_state=#{taskState},r.remaining_calls=r.remaining_calls-#{cost},"
        + "r.remaining_ms=GREATEST(0,r.remaining_ms-TIMESTAMPDIFF(MICROSECOND,t.started_at,NOW(3)) DIV 1000) "
        + "WHERE t.run_id=#{s.runId} AND t.revision=#{s.revision} AND t.event_id=#{event} AND t.outcome IS NULL")
    int complete(@Param("s") Snapshot state, @Param("event") String event, @Param("cost") int cost,
                 @Param("outcome") String outcome, @Param("ref") String reference,
                 @Param("taskState") String taskState);

    @Select("SELECT outcome FROM bball_ai_graph_step WHERE run_id=#{runId} AND revision=#{revision}")
    String completedOutcome(Snapshot state);

    @Select("SELECT COUNT(*) FROM bball_ai_graph_step WHERE run_id=#{runId} AND revision=#{revision} AND outcome IS NULL")
    int unresolved(Snapshot state);
}
