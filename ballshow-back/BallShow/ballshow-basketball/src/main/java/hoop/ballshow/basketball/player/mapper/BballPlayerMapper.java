package hoop.ballshow.basketball.player.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Param;
import hoop.ballshow.basketball.player.domain.BballPlayer;
import hoop.ballshow.dashboard.vo.PlayerPositionDistVO;
import hoop.ballshow.dashboard.vo.PlayerAbilityVO;
import hoop.ballshow.dashboard.vo.TeamRankVO;

/**
 * 球员管理Mapper接口
 *
 * @author yuki
 * @date 2026-03-03
 */
public interface BballPlayerMapper
{
    /**
     * 查询球员管理
     *
     * @param playerId 球员管理主键
     * @return 球员管理
     */
    public BballPlayer selectBballPlayerByPlayerId(Long playerId);

    /**
     * 查询球员管理列表
     *
     * @param bballPlayer 球员管理
     * @return 球员管理集合
     */
    public List<BballPlayer> selectBballPlayerList(BballPlayer bballPlayer);

    /**
     * 新增球员管理
     *
     * @param bballPlayer 球员管理
     * @return 结果
     */
    public int insertBballPlayer(BballPlayer bballPlayer);

    /**
     * 修改球员管理
     *
     * @param bballPlayer 球员管理
     * @return 结果
     */
    public int updateBballPlayer(BballPlayer bballPlayer);

    /**
     * 删除球员管理
     *
     * @param playerId 球员管理主键
     * @return 结果
     */
    public int deleteBballPlayerByPlayerId(Long playerId);

    /**
     * 批量删除球员管理
     *
     * @param playerIds 需要删除的数据主键集合
     * @return 结果
     */
    public int deleteBballPlayerByPlayerIds(Long[] playerIds);

    /**
     * 统计球员总数(大屏用)
     */
    public int countAll();

    /**
     * 统计在役球员总数
     *
     * @return 在役球员总数
     */
    public Long countActivePlayers();

    /**
     * 统计在役球员中头像缺失数量
     *
     * @return 头像缺失数量
     */
    public Long countActivePlayersWithoutAvatar();

    /**
     * 查询球员最近同步时间
     *
     * @return 最近同步时间
     */
    public java.util.Date selectLatestSyncTime();

    /**
     * 统计球员位置分布(大屏用)
     */
    public List<PlayerPositionDistVO> selectPlayerPositionDist();

    /**
     * 获取球员能力雷达图数据(大屏用)
     */
    public List<PlayerAbilityVO> selectPlayerAbility();

    /**
     * 根据外部球员ID查询在役球员
     *
     * @param externalPlayerId 外部球员ID
     * @return 球员管理
     */
    public BballPlayer selectActivePlayerByExternalId(@Param("externalPlayerId") Long externalPlayerId);

    /**
     * 根据球员名称查询在役球员
     *
     * @param playerName 球员名称
     * @return 球员管理
     */
    public BballPlayer selectActivePlayerByName(@Param("playerName") String playerName);

    /**
     * 根据球队和球员名称查询在役球员
     *
     * @param teamId 球队ID
     * @param playerName 球员名称
     * @return 球员管理
     */
    public BballPlayer selectActivePlayerByNameAndTeam(@Param("teamId") Long teamId, @Param("playerName") String playerName);

    /**
     * 根据球队和球员别名查询在役球员
     *
     * @param teamId 球队ID
     * @param aliasName 球员别名
     * @return 球员管理
     */
    public BballPlayer selectActivePlayerByAliasAndTeam(@Param("teamId") Long teamId, @Param("aliasName") String aliasName);

    /**
     * 根据球队和球衣号查询在役球员
     *
     * @param teamId 球队ID
     * @param jerseyNumber 球衣号
     * @return 球员管理
     */
    public BballPlayer selectActivePlayerByTeamAndJersey(@Param("teamId") Long teamId, @Param("jerseyNumber") String jerseyNumber);

    /**
     * 新增球员别名（忽略重复）
     *
     * @param playerId 球员ID
     * @param aliasName 球员别名
     * @param aliasType 别名类型
     * @param createBy 创建人
     * @return 结果
     */
    public int insertIgnorePlayerAlias(@Param("playerId") Long playerId, @Param("aliasName") String aliasName,
                                       @Param("aliasType") String aliasType, @Param("createBy") String createBy);

    /**
     * 按主键更新球员外部同步信息
     *
     * @param player 球员信息
     * @return 结果
     */
    public int updatePlayerExternalSnapshot(BballPlayer player);

    /**
     * 按主键更新球员归属球队
     *
     * @param playerId 球员ID
     * @param teamId 球队ID
     * @param updateBy 更新人
     * @return 结果
     */
    public int updatePlayerTeam(@Param("playerId") Long playerId, @Param("teamId") Long teamId, @Param("updateBy") String updateBy);

    /**
     * 获取各球队球员分布(大屏用)
     */
    public List<TeamRankVO> selectTeamPlayerDist();
}
