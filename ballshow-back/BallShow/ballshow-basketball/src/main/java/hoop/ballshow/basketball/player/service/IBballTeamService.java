package hoop.ballshow.basketball.player.service;

import java.util.List;
import hoop.ballshow.basketball.player.domain.BballTeam;

/**
 * 球队管理Service接口
 *
 * @author yuki
 * @date 2026-03-03
 */
public interface IBballTeamService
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
     * 批量删除球队管理
     *
     * @param teamIds 需要删除的球队管理主键集合
     * @return 结果
     */
    public int deleteBballTeamByTeamIds(Long[] teamIds);

    /**
     * 根据球队名称关键字查询有效球队
     *
     * @param keyword 球队名称关键字
     * @return 球队管理
     */
    public BballTeam selectActiveTeamByKeyword(String keyword);

    /**
     * 删除球队管理信息
     *
     * @param teamId 球队管理主键
     * @return 结果
     */
    public int deleteBballTeamByTeamId(Long teamId);
}
