package hoop.ballshow.reid.mapper;

import hoop.ballshow.reid.domain.BballReidVideoTask;
import org.apache.ibatis.annotations.Param;
import java.util.List;

/**
 * 视频检索任务Mapper接口
 *
 * @author ballshow
 * @date 2026-03-09
 */
public interface BballReidVideoTaskMapper
{
    /**
     * 查询视频检索任务
     */
    public BballReidVideoTask selectBballReidVideoTaskById(Long taskId);

    public BballReidVideoTask selectBballReidVideoTaskByIdAndUserId(@Param("taskId") Long taskId,
                                                                      @Param("userId") Long userId);

    /**
     * 查询视频检索任务列表
     */
    public List<BballReidVideoTask> selectBballReidVideoTaskList(BballReidVideoTask task);

    public List<BballReidVideoTask> selectRecentTasksByUserId(@Param("userId") Long userId,
                                                               @Param("limit") int limit);

    /**
     * 新增视频检索任务
     */
    public int insertBballReidVideoTask(BballReidVideoTask task);

    /**
     * 修改视频检索任务
     */
    public int updateBballReidVideoTask(BballReidVideoTask task);

    public int deleteBballReidVideoTaskByIdsAndUserId(@Param("taskIds") Long[] taskIds,
                                                       @Param("userId") Long userId);

    /**
     * 统计视频任务总数(大屏用)
     */
    public int countAll();

    /**
     * 统计今日视频任务数(大屏用)
     */
    public int countToday();
}
