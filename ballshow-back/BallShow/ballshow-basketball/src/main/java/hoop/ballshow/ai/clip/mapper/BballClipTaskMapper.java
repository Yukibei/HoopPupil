package hoop.ballshow.ai.clip.mapper;

import hoop.ballshow.ai.clip.domain.BballClipTask;

import java.util.List;

public interface BballClipTaskMapper
{
    BballClipTask selectByTaskId(Long taskId);

    List<BballClipTask> selectList(BballClipTask query);

    int insertTask(BballClipTask task);

    int updateTask(BballClipTask task);

    int deleteByTaskIds(Long[] taskIds);
}
