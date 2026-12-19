package hoop.ballshow.training.mapper;

import java.util.List;
import hoop.ballshow.training.domain.BballTrainingRecord;
import hoop.ballshow.training.vo.TrainingBestVO;
import hoop.ballshow.training.vo.TrainingTrendVO;
import hoop.ballshow.training.vo.TrainingSummaryVO;
import org.apache.ibatis.annotations.Param;

/**
 * 训练记录Mapper接口
 *
 * @author ballshow
 * @date 2026-04-03
 */
public interface BballTrainingRecordMapper
{
    /**
     * 查询训练记录详情
     *
     * @param recordId 记录ID
     * @return 训练记录
     */
    public BballTrainingRecord selectById(Long recordId);

    /**
     * 查询训练记录列表
     *
     * @param query 查询条件(支持 mode/userId 筛选)
     * @return 训练记录集合
     */
    public List<BballTrainingRecord> selectList(BballTrainingRecord query);

    /**
     * 新增训练记录
     *
     * @param record 训练记录
     * @return 影响行数
     */
    public int insert(BballTrainingRecord record);

    /**
     * 更新训练记录
     *
     * @param record 训练记录
     * @return 影响行数
     */
    public int update(BballTrainingRecord record);

    /**
     * 批量逻辑删除训练记录
     *
     * @param recordIds 需要删除的记录ID数组
     * @return 影响行数
     */
    public int deleteByIds(Long[] recordIds);

    /**
     * 批量逻辑删除训练记录（限定用户，防越权）
     *
     * @param userId    用户ID
     * @param recordIds 需要删除的记录ID数组
     * @return 影响行数
     */
    public int deleteByUserAndIds(@Param("userId") Long userId, @Param("recordIds") Long[] recordIds);

    /**
     * 查询各模式最佳记录
     *
     * @param userId 用户ID
     * @return 各模式最佳记录列表
     */
    public List<TrainingBestVO> selectBestByModes(@Param("userId") Long userId);

    /**
     * 查询按天聚合的训练趋势
     *
     * @param userId 用户ID
     * @param mode   训练模式
     * @param days   天数
     * @return 趋势数据列表
     */
    public List<TrainingTrendVO> selectDailyTrends(@Param("userId") Long userId,
                                                   @Param("mode") String mode,
                                                   @Param("days") Integer days);

    /**
     * 查询总训练次数
     *
     * @param userId 用户ID
     * @return 总次数
     */
    public int selectTotalSessions(@Param("userId") Long userId);

    /**
     * 查询总训练时长(秒)
     *
     * @param userId 用户ID
     * @return 总时长
     */
    public int selectTotalDurationSec(@Param("userId") Long userId);

    /**
     * 查询用户训练过的不同日期列表（最近365天，用于Java层计算连续天数）
     *
     * @param userId 用户ID
     * @return 日期字符串列表(yyyy-MM-dd)，按日期降序
     */
    public List<String> selectDistinctDates(@Param("userId") Long userId);

    /**
     * 查询各模式统计
     *
     * @param userId 用户ID
     * @return 各模式统计列表
     */
    public List<TrainingSummaryVO.ModeStatItem> selectModeStats(@Param("userId") Long userId);

    /**
     * 查询已训练过的模式列表
     *
     * @param userId 用户ID
     * @return 模式列表
     */
    public List<String> selectDistinctModes(@Param("userId") Long userId);

    /**
     * 查询今日某模式训练次数
     *
     * @param userId 用户ID
     * @param mode   训练模式(可为null表示所有模式)
     * @return 今日训练次数
     */
    public int selectTodaySessionCount(@Param("userId") Long userId, @Param("mode") String mode);

    /**
     * 查询今日训练的不同模式数量
     *
     * @param userId 用户ID
     * @return 今日模式数量
     */
    public int selectTodayModeCount(@Param("userId") Long userId);

    /**
     * 查询今日总训练时长(秒)
     *
     * @param userId 用户ID
     * @return 今日总时长
     */
    public int selectTodayTotalDuration(@Param("userId") Long userId);

    /**
     * 查询指定月份各模式最佳分数（用于雷达图月度对比）
     *
     * @param userId 用户ID
     * @param month  月份 yyyy-MM
     * @return 各模式最佳记录列表
     */
    public List<TrainingBestVO> selectBestByModesInMonth(@Param("userId") Long userId, @Param("month") String month);
}
