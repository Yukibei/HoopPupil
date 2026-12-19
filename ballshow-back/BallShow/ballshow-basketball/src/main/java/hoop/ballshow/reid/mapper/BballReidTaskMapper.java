package hoop.ballshow.reid.mapper;

import hoop.ballshow.reid.domain.BballReidTask;
import hoop.ballshow.dashboard.vo.ReidTrendVO;
import hoop.ballshow.dashboard.vo.HotPlayerVO;
import hoop.ballshow.dashboard.vo.RecentActivityVO;
import org.apache.ibatis.annotations.Param;
import java.util.List;

/**
 * ReID检索任务Mapper接口
 *
 * @author ballshow
 * @date 2026-03-03
 */
public interface BballReidTaskMapper
{
    /**
     * 查询检索任务
     */
    public BballReidTask selectBballReidTaskById(Long taskId);

    /**
     * 查询检索任务列表
     */
    public List<BballReidTask> selectBballReidTaskList(BballReidTask task);

    /**
     * 新增检索任务
     */
    public int insertBballReidTask(BballReidTask task);

    /**
     * 修改检索任务
     */
    public int updateBballReidTask(BballReidTask task);

    /**
     * 删除检索任务
     */
    public int deleteBballReidTaskById(Long taskId);

    /**
     * 批量删除检索任务
     */
    public int deleteBballReidTaskByIds(Long[] taskIds);

    /**
     * 统计检索总数(大屏用)
     */
    public int countAll();

    /**
     * 统计今日检索数(大屏用)
     */
    public int countToday();

    /**
     * 统计今日活跃用户数(大屏用)
     */
    public int countTodayActiveUsers();

    /**
     * 按日期统计检索趋势(大屏用)
     */
    public List<ReidTrendVO> selectReidTrend(@Param("days") int days);

    /**
     * 统计热门球员(大屏用)
     */
    public List<HotPlayerVO> selectHotPlayers(@Param("limit") int limit);

    /**
     * 查询最近的检索动态(大屏用)
     */
    public List<RecentActivityVO> selectRecentReidActivity(@Param("limit") int limit);

    /**
     * 统计检索成功率(大屏用)
     */
    public int selectSuccessRate();

    /**
     * 统计平均响应时间(大屏用)
     */
    public long selectAvgResponseTime();
}
