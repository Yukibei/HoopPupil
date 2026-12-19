package hoop.ballshow.ai.shot.service;

import hoop.ballshow.ai.shot.domain.BballShotAnalysisTask;
import hoop.ballshow.ai.shot.domain.BballShotEvent;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * 投篮 AI 分析服务
 *
 * @author ballshow
 */
public interface IBballShotAnalysisService
{
    Long createTask(MultipartFile file, Long matchId, String season, Integer frameInterval);

    BballShotAnalysisTask getTaskStatus(Long taskId);

    List<BballShotAnalysisTask> listMyTasks(BballShotAnalysisTask query);

    List<BballShotEvent> getEvents(Long taskId);

    int annotate(Long taskId, List<BballShotEvent> events);

    int confirm(Long taskId);

    int deleteTaskByIds(Long[] taskIds);
}
