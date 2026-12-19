package hoop.ballshow.basketball.player.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Param;
import hoop.ballshow.basketball.player.domain.BballTeam;

/**
 * 球队管理Mapper接口
 *
 * @author yuki
 * @date 2026-03-03
 */
public interface BballTeamMapper
{
    /**
     * 查询球队管理
     *
     * @param teamId 球队管理主键
     * @return 球队管理
     */
    public BballTeam selectBballTeamByTeamId(Long teamId);

    /**
     * 查询球队管理列表
     *
     * @param bballTeam 球队管理
     * @return 球队管理集合
     */
    public List<BballTeam> selectBballTeamList(BballTeam bballTeam);

    /**
     * 新增球队管理
     *
     * @param bballTeam 球队管理
     * @return 结果
     */
    public int insertBballTeam(BballTeam bballTeam);

    /**
     * 修改球队管理
     *
     * @param bballTeam 球队管理
     * @return 结果
     */
    public int updateBballTeam(BballTeam bballTeam);

    /**
     * 删除球队管理
     *
     * @param teamId 球队管理主键
     * @return 结果
     */
    public int deleteBballTeamByTeamId(Long teamId);

    /**
     * 批量删除球队管理
     *
     * @param teamIds 需要删除的数据主键集合
     * @return 结果
     */
    public int deleteBballTeamByTeamIds(Long[] teamIds);

    /**
     * 根据外部球队ID查询有效球队
     *
     * @param externalTeamId 外部球队ID
     * @return 球队管理
     */
    public BballTeam selectActiveTeamByExternalId(@Param("externalTeamId") Long externalTeamId);

    /**
     * 按主键更新球队外部同步信息
     *
     * @param team 球队信息
     * @return 结果
     */
    public int updateTeamExternalSnapshot(BballTeam team);

    /**
     * 根据球队名称关键字查询球队
     *
     * @param keyword 球队名称关键字
     * @return 球队管理
     */
    public BballTeam selectActiveTeamByKeyword(@Param("keyword") String keyword);

    /**
     * 根据球队别名查询球队
     *
     * @param aliasName 球队别名
     * @return 球队管理
     */
    public BballTeam selectActiveTeamByAlias(@Param("aliasName") String aliasName);

    /**
     * 新增球队别名（忽略重复）
     *
     * @param teamId 球队ID
     * @param aliasName 球队别名
     * @param aliasType 别名类型
     * @param createBy 创建人
     * @return 结果
     */
    public int insertIgnoreTeamAlias(@Param("teamId") Long teamId, @Param("aliasName") String aliasName,
                                     @Param("aliasType") String aliasType, @Param("createBy") String createBy);

    /**
     * 统计球队总数(大屏用)
     */
    public int countAll();

    /**
     * 统计有效球队总数
     *
     * @return 有效球队总数
     */
    public Long countActiveTeams();

    /**
     * 统计有效球队中队标缺失数量
     *
     * @return 队标缺失数量
     */
    public Long countActiveTeamsWithoutLogo();

    /**
     * 查询球队最近同步时间
     *
     * @return 最近同步时间
     */
    public java.util.Date selectLatestSyncTime();
}
