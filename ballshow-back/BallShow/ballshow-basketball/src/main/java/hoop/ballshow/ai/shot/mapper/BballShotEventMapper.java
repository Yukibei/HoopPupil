package hoop.ballshow.ai.shot.mapper;

import hoop.ballshow.ai.shot.domain.BballShotEvent;

import java.util.List;

/**
 * 投篮检测事件 Mapper
 *
 * @author ballshow
 */
public interface BballShotEventMapper
{
    List<BballShotEvent> selectByTaskId(Long taskId);

    int batchInsertEvents(List<BballShotEvent> list);

    int updateEventAnnotation(BballShotEvent event);

    int deleteByTaskIds(Long[] taskIds);
}
