package hoop.ballshow.basketball.match.service;

import java.util.List;
import hoop.ballshow.basketball.match.domain.BballMatch;

/**
 * 比赛管理Service接口
 *
 * @author yuki
 * @date 2026-03-03
 */
public interface IBballMatchService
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
     * 批量删除比赛管理
     *
     * @param matchIds 需要删除的比赛管理主键集合
     * @return 结果
     */
    public int deleteBballMatchByMatchIds(Long[] matchIds);

    /**
     * 删除比赛管理信息
     *
     * @param matchId 比赛管理主键
     * @return 结果
     */
    public int deleteBballMatchByMatchId(Long matchId);
}
