package hoop.ballshow.basketball.match.mapper;

import java.util.List;
import hoop.ballshow.basketball.match.domain.BballMatch;
import hoop.ballshow.dashboard.vo.MatchTypeDistVO;
import hoop.ballshow.dashboard.vo.TeamRankVO;

/**
 * 比赛管理Mapper接口
 *
 * @author yuki
 * @date 2026-03-03
 */
public interface BballMatchMapper
{
    /**
     * 查询比赛管理
     *
     * @param matchId 比赛管理主键
     * @return 比赛管理
     */
    public BballMatch selectBballMatchByMatchId(Long matchId);

    /**
     * 查询比赛管理列表
     *
     * @param bballMatch 比赛管理
     * @return 比赛管理集合
     */
    public List<BballMatch> selectBballMatchList(BballMatch bballMatch);

    /**
     * 新增比赛管理
     *
     * @param bballMatch 比赛管理
     * @return 结果
     */
    public int insertBballMatch(BballMatch bballMatch);

    /**
     * 修改比赛管理
     *
     * @param bballMatch 比赛管理
     * @return 结果
     */
    public int updateBballMatch(BballMatch bballMatch);

    /**
     * 删除比赛管理
     *
     * @param matchId 比赛管理主键
     * @return 结果
     */
    public int deleteBballMatchByMatchId(Long matchId);

    /**
     * 批量删除比赛管理
     *
     * @param matchIds 需要删除的数据主键集合
     * @return 结果
     */
    public int deleteBballMatchByMatchIds(Long[] matchIds);

    /**
     * 统计比赛总数(大屏用)
     */
    public int countAll();

    /**
     * 根据NBA比赛ID查询比赛
     *
     * @param nbaGameId NBA比赛ID
     * @return 比赛
     */
    public BballMatch selectBballMatchByNbaGameId(String nbaGameId);

    /**
     * 统计比赛类型分布(大屏用)
     */
    public List<MatchTypeDistVO> selectMatchTypeDist();

    /**
     * 获取球队得分排行(大屏用)
     */
    public List<TeamRankVO> selectTeamRank();
}
