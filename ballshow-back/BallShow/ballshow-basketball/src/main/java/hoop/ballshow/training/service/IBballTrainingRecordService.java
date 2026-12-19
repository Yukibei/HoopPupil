package hoop.ballshow.training.service;

import java.util.List;
import hoop.ballshow.training.domain.BballTrainingRecord;
import hoop.ballshow.training.domain.BballTrainingShotDetail;
import hoop.ballshow.training.vo.TrainingBestVO;
import hoop.ballshow.training.vo.TrainingTrendVO;
import hoop.ballshow.training.vo.TrainingSummaryVO;

/**
 * 训练记录Service接口
 *
 * @author ballshow
 * @date 2026-04-03
 */
public interface IBballTrainingRecordService
{
    /**
     * 保存训练记录
     *
     * @param record 训练记录
     * @return 记录ID
     */
    Long saveRecord(BballTrainingRecord record);

    /**
     * 查询训练记录列表（分页）
     *
     * @param query 查询条件
     * @return 训练记录集合
     */
    List<BballTrainingRecord> listRecords(BballTrainingRecord query);

    /**
     * 批量删除训练记录（仅删除属于指定用户的记录）
     *
     * @param userId    当前用户ID
     * @param recordIds 记录ID数组
     * @return 影响行数
     */
    int deleteByIds(Long userId, Long[] recordIds);

    /**
     * 查询各模式最佳记录
     *
     * @param userId 用户ID
     * @return 最佳记录列表
     */
    List<TrainingBestVO> getBestRecords(Long userId);

    /**
     * 查询训练趋势（按天聚合）
     *
     * @param userId 用户ID
     * @param mode   训练模式
     * @param days   天数
     * @return 趋势数据列表
     */
    List<TrainingTrendVO> getTrends(Long userId, String mode, Integer days);

    /**
     * 查询训练总统计
     *
     * @param userId 用户ID
     * @return 总统计VO
     */
    TrainingSummaryVO getSummary(Long userId);

    /**
     * 查询指定月份各模式最佳分数（雷达图月度对比）
     *
     * @param userId 用户ID
     * @param month  月份 yyyy-MM
     * @return 各模式最佳记录列表
     */
    List<TrainingBestVO> getMonthlyBest(Long userId, String month);

    /**
     * 查询某次训练记录的投篮明细
     *
     * @param recordId 训练记录ID
     * @return 投篮明细列表
     */
    List<BballTrainingShotDetail> getShotDetails(Long recordId);
}
