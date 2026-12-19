package hoop.ballshow.ai.assistant.runtime;

import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.reid.domain.BballReidVideoTask;
import hoop.ballshow.reid.mapper.BballReidVideoTaskMapper;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AssistantVideoTaskReader
{
    private static final int MAX_RESULTS = 10;

    @Resource
    private BballReidVideoTaskMapper taskMapper;

    public List<AssistantToolRegistry.VideoTaskStatus> readRecent(Long userId)
    {
        if (userId == null || userId <= 0) throw new ServiceException("当前账户无效");
        return taskMapper.selectRecentTasksByUserId(userId, MAX_RESULTS).stream()
            .map(AssistantVideoTaskReader::toStatus)
            .collect(Collectors.toList());
    }

    private static AssistantToolRegistry.VideoTaskStatus toStatus(BballReidVideoTask task)
    {
        int total = task.getTotalFrames() == null ? 0 : task.getTotalFrames();
        int processed = task.getProcessedFrames() == null ? 0 : task.getProcessedFrames();
        int progress = total > 0 ? processed * 100 / total : "2".equals(task.getStatus()) ? 100 : 0;
        task.setProgress(progress);
        return new AssistantToolRegistry.VideoTaskStatus(task);
    }
}
