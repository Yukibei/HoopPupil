package hoop.ballshow.ai.assistant.mapper;

import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Update;

public interface AssistantPageMapper
{
    @Insert("INSERT INTO bball_ai_page_run(run_id,user_id,session_id,step_count,expires_at) "
        + "VALUES(#{id},#{user},#{session},#{count},DATE_ADD(NOW(),INTERVAL 150 SECOND))")
    int create(@Param("id") String id, @Param("user") Long user, @Param("session") Long session,
               @Param("count") int count);

    @Update("UPDATE bball_ai_page_run r JOIN bball_ai_assistant_session s ON s.session_id=r.session_id AND s.user_id=r.user_id "
        + "SET r.phase=#{next} WHERE r.run_id=#{id} AND r.user_id=#{user} AND r.revision=#{revision} "
        + "AND r.phase=#{expected} AND r.expires_at>NOW() AND r.revision<r.step_count")
    int change(@Param("id") String id, @Param("user") Long user, @Param("revision") int revision,
               @Param("expected") String expected, @Param("next") String next);

    @org.apache.ibatis.annotations.Select("SELECT step_count FROM bball_ai_page_run WHERE run_id=#{id}")
    int count(String id);

    @Update("UPDATE bball_ai_page_run SET phase=#{phase},revision=revision+1 WHERE run_id=#{id} AND phase='sending' AND revision=#{revision}")
    int finish(@Param("id") String id, @Param("revision") int revision, @Param("phase") String phase);

    @Update("UPDATE bball_ai_page_run SET phase='stopped' WHERE user_id=#{user} AND session_id=#{session} AND phase IN ('ready','claimed','sending')")
    int stop(@Param("user") Long user, @Param("session") Long session);
}
