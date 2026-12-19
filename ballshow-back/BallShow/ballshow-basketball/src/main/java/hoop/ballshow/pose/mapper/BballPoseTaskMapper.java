package hoop.ballshow.pose.mapper;

import java.util.List;
import hoop.ballshow.pose.domain.BballPoseTask;

/**
 * 姿态分析任务Mapper接口
 *
 * @author ballshow
 * @date 2026-03-10
 */
public interface BballPoseTaskMapper
{
    /**
     * 查询姿态分析任务
     *
     * @param taskId 任务ID
     * @return 姿态分析任务
     */
    public BballPoseTask selectBballPoseTaskById(Long taskId);

    /**
     * 查询姿态分析任务列表（带分页）
     *
     * @param bballPoseTask 查询条件
     * @return 姿态分析任务集合
     */
    public List<BballPoseTask> selectBballPoseTaskList(BballPoseTask bballPoseTask);

    /**
     * 新增姿态分析任务
     *
     * @param bballPoseTask 姿态分析任务
     * @return 影响行数
     */
    public int insertBballPoseTask(BballPoseTask bballPoseTask);

    /**
     * 更新姿态分析任务
     *
     * @param bballPoseTask 姿态分析任务
     * @return 影响行数
     */
    public int updateBballPoseTask(BballPoseTask bballPoseTask);

    /**
     * 逻辑删除姿态分析任务
     *
     * @param taskId 任务ID
     * @return 影响行数
     */
    public int deleteBballPoseTaskById(Long taskId);

    /**
     * 批量逻辑删除姿态分析任务
     *
     * @param taskIds 需要删除的任务ID数组
     * @return 影响行数
     */
    public int deleteBballPoseTaskByIds(Long[] taskIds);
}
