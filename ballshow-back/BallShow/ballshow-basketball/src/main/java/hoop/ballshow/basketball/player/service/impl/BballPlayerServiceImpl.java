package hoop.ballshow.basketball.player.service.impl;

import java.util.List;
import hoop.ballshow.common.utils.DateUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import hoop.ballshow.basketball.player.mapper.BballPlayerMapper;
import hoop.ballshow.basketball.player.domain.BballPlayer;
import hoop.ballshow.basketball.player.service.IBballPlayerService;

/**
 * 球员管理Service业务层处理
 *
 * @author yuki
 * @date 2026-03-03
 */
@Service
public class BballPlayerServiceImpl implements IBballPlayerService
{
    @Autowired
    private BballPlayerMapper bballPlayerMapper;

    /**
     * 查询球员管理
     *
     * @param playerId 球员管理主键
     * @return 球员管理
     */
    @Override
    public BballPlayer selectBballPlayerByPlayerId(Long playerId)
    {
        return bballPlayerMapper.selectBballPlayerByPlayerId(playerId);
    }

    /**
     * 查询球员管理列表
     *
     * @param bballPlayer 球员管理
     * @return 球员管理
     */
    @Override
    public List<BballPlayer> selectBballPlayerList(BballPlayer bballPlayer)
    {
        return bballPlayerMapper.selectBballPlayerList(bballPlayer);
    }

    /**
     * 新增球员管理
     *
     * @param bballPlayer 球员管理
     * @return 结果
     */
    @Override
    public int insertBballPlayer(BballPlayer bballPlayer)
    {
        bballPlayer.setCreateTime(DateUtils.getNowDate());
        return bballPlayerMapper.insertBballPlayer(bballPlayer);
    }

    /**
     * 修改球员管理
     *
     * @param bballPlayer 球员管理
     * @return 结果
     */
    @Override
    public int updateBballPlayer(BballPlayer bballPlayer)
    {
        bballPlayer.setUpdateTime(DateUtils.getNowDate());
        return bballPlayerMapper.updateBballPlayer(bballPlayer);
    }

    /**
     * 批量删除球员管理
     *
     * @param playerIds 需要删除的球员管理主键
     * @return 结果
     */
    @Override
    public int deleteBballPlayerByPlayerIds(Long[] playerIds)
    {
        return bballPlayerMapper.deleteBballPlayerByPlayerIds(playerIds);
    }

    /**
     * 删除球员管理信息
     *
     * @param playerId 球员管理主键
     * @return 结果
     */
    @Override
    public int deleteBballPlayerByPlayerId(Long playerId)
    {
        return bballPlayerMapper.deleteBballPlayerByPlayerId(playerId);
    }
}
