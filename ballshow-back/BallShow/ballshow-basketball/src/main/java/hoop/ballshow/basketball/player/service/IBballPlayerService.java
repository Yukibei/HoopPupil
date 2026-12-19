package hoop.ballshow.basketball.player.service;

import java.util.List;
import hoop.ballshow.basketball.player.domain.BballPlayer;

/**
 * 球员管理Service接口
 *
 * @author yuki
 * @date 2026-03-03
 */
public interface IBballPlayerService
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
     * 批量删除球员管理
     *
     * @param playerIds 需要删除的球员管理主键集合
     * @return 结果
     */
    public int deleteBballPlayerByPlayerIds(Long[] playerIds);

    /**
     * 删除球员管理信息
     *
     * @param playerId 球员管理主键
     * @return 结果
     */
    public int deleteBballPlayerByPlayerId(Long playerId);
}
