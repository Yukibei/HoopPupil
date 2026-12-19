package hoop.ballshow.basketball.match.service.impl;

import java.util.List;
import hoop.ballshow.common.utils.DateUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import hoop.ballshow.basketball.match.mapper.BballMatchMapper;
import hoop.ballshow.basketball.match.domain.BballMatch;
import hoop.ballshow.basketball.match.service.IBballMatchService;

/**
 * 比赛管理Service业务层处理
 *
 * @author yuki
 * @date 2026-03-03
 */
@Service
public class BballMatchServiceImpl implements IBballMatchService
{
    @Autowired
    private BballMatchMapper bballMatchMapper;

    /**
     * 查询比赛管理
     *
     * @param matchId 比赛管理主键
     * @return 比赛管理
     */
    @Override
    public BballMatch selectBballMatchByMatchId(Long matchId)
    {
        return bballMatchMapper.selectBballMatchByMatchId(matchId);
    }

    /**
     * 查询比赛管理列表
     *
     * @param bballMatch 比赛管理
     * @return 比赛管理
     */
    @Override
    public List<BballMatch> selectBballMatchList(BballMatch bballMatch)
    {
        return bballMatchMapper.selectBballMatchList(bballMatch);
    }

    /**
     * 新增比赛管理
     *
     * @param bballMatch 比赛管理
     * @return 结果
     */
    @Override
    public int insertBballMatch(BballMatch bballMatch)
    {
        bballMatch.setCreateTime(DateUtils.getNowDate());
        return bballMatchMapper.insertBballMatch(bballMatch);
    }

    /**
     * 修改比赛管理
     *
     * @param bballMatch 比赛管理
     * @return 结果
     */
    @Override
    public int updateBballMatch(BballMatch bballMatch)
    {
        bballMatch.setUpdateTime(DateUtils.getNowDate());
        return bballMatchMapper.updateBballMatch(bballMatch);
    }

    /**
     * 批量删除比赛管理
     *
     * @param matchIds 需要删除的比赛管理主键
     * @return 结果
     */
    @Override
    public int deleteBballMatchByMatchIds(Long[] matchIds)
    {
        return bballMatchMapper.deleteBballMatchByMatchIds(matchIds);
    }

    /**
     * 删除比赛管理信息
     *
     * @param matchId 比赛管理主键
     * @return 结果
     */
    @Override
    public int deleteBballMatchByMatchId(Long matchId)
    {
        return bballMatchMapper.deleteBballMatchByMatchId(matchId);
    }
}
