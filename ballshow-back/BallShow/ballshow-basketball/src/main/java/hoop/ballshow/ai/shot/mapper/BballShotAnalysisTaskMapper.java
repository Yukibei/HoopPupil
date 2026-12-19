package hoop.ballshow.ai.shot.mapper;

import hoop.ballshow.ai.shot.domain.BballShotAnalysisTask;

import java.util.List;

/**
 * 投篮 AI 分析任务 Mapper
 *
 * @author ballshow
 */
public interface BballShotAnalysisTaskMapper
{
    BballShotAnalysisTask selectByTaskId(Long taskId);

    List<BballShotAnalysisTask> selectList(BballShotAnalysisTask query);

    int insertTask(BballShotAnalysisTask task);

    int updateTask(BballShotAnalysisTask task);

    int deleteByTaskIds(Long[] taskIds);
}
