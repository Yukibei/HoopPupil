package hoop.ballshow.basketball.match.service;

import hoop.ballshow.basketball.match.vo.PlayerCompareVO;
import hoop.ballshow.basketball.match.vo.PlayerTrendVO;

import java.util.List;

/**
 * 数据PK Service接口
 *
 * @author ballshow
 * @date 2026-03-09
 */
public interface IBballPkService
{
    /**
     * 两球员平均数据对比
     */
    PlayerCompareVO getPlayerAvgStats(Long playerId);

    /**
     * 球员逐场趋势数据
     */
    List<PlayerTrendVO> getPlayerTrend(Long playerId, String stat, int limit);
}
