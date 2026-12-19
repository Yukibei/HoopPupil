package hoop.ballshow.training.mapper;

import java.util.List;
import hoop.ballshow.training.domain.BballTrainingPlanProgress;
import org.apache.ibatis.annotations.Param;

/**
 * 用户训练计划进度Mapper接口
 *
 * @author ballshow
 * @date 2026-04-03
 */
public interface BballTrainingPlanProgressMapper
{
    /**
     * 查询用户某计划的进度（限active状态）
     *
     * @param userId     用户ID
     * @param templateId 模板ID
     * @return 计划进度
     */
    public BballTrainingPlanProgress selectByUserAndTemplate(@Param("userId") Long userId,
                                                             @Param("templateId") Long templateId);

    /**
     * 查询用户进行中的所有计划
     *
     * @param userId 用户ID
     * @return 进行中的计划进度列表
     */
    public List<BballTrainingPlanProgress> selectActiveByUser(@Param("userId") Long userId);

    /**
     * 查询用户所有计划（含历史）
     *
     * @param userId 用户ID
     * @return 所有计划进度列表
     */
    public List<BballTrainingPlanProgress> selectAllByUser(@Param("userId") Long userId);

    /**
     * 新增计划进度
     *
     * @param progress 计划进度
     * @return 影响行数
     */
    public int insert(BballTrainingPlanProgress progress);

    /**
     * 更新计划进度
     *
     * @param progress 计划进度
     * @return 影响行数
     */
    public int update(BballTrainingPlanProgress progress);
}
