package hoop.ballshow.basketball.match.service.impl;

import hoop.ballshow.basketball.match.mapper.BballPlayerStatsMapper;
import hoop.ballshow.basketball.match.service.IBballPkService;
import hoop.ballshow.basketball.match.vo.PlayerCompareVO;
import hoop.ballshow.basketball.match.vo.PlayerTrendVO;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;
import java.util.List;

/**
 * 数据PK Service实现
 *
 * @author ballshow
 * @date 2026-03-09
 */
@Service
public class BballPkServiceImpl implements IBballPkService
{
    @Resource
    private BballPlayerStatsMapper playerStatsMapper;

    @Override
    public PlayerCompareVO getPlayerAvgStats(Long playerId)
    {
        return playerStatsMapper.selectAvgStatsByPlayerId(playerId);
    }

    @Override
    public List<PlayerTrendVO> getPlayerTrend(Long playerId, String stat, int limit)
    {
        return playerStatsMapper.selectRecentStatsByPlayerId(playerId, stat, limit);
    }
}
