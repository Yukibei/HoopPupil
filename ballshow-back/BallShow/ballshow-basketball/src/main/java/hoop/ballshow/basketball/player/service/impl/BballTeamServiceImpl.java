package hoop.ballshow.basketball.player.service.impl;

import java.util.List;
import hoop.ballshow.common.utils.DateUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import hoop.ballshow.basketball.player.mapper.BballTeamMapper;
import hoop.ballshow.basketball.player.domain.BballTeam;
import hoop.ballshow.basketball.player.service.IBballTeamService;

/**
 * 球队管理Service业务层处理
 *
 * @author yuki
 * @date 2026-03-03
 */
@Service
public class BballTeamServiceImpl implements IBballTeamService
{
    @Autowired
    private BballTeamMapper bballTeamMapper;

    /**
     * 查询球队管理
     *
     * @param teamId 球队管理主键
     * @return 球队管理
     */
    @Override
    public BballTeam selectBballTeamByTeamId(Long teamId)
    {
        return bballTeamMapper.selectBballTeamByTeamId(teamId);
    }

    /**
     * 查询球队管理列表
     *
     * @param bballTeam 球队管理
     * @return 球队管理
     */
    @Override
    public List<BballTeam> selectBballTeamList(BballTeam bballTeam)
    {
        return bballTeamMapper.selectBballTeamList(bballTeam);
    }

    /**
     * 新增球队管理
     *
     * @param bballTeam 球队管理
     * @return 结果
     */
    @Override
    public int insertBballTeam(BballTeam bballTeam)
    {
        bballTeam.setCreateTime(DateUtils.getNowDate());
        return bballTeamMapper.insertBballTeam(bballTeam);
    }

    /**
     * 修改球队管理
     *
     * @param bballTeam 球队管理
     * @return 结果
     */
    @Override
    public int updateBballTeam(BballTeam bballTeam)
    {
        bballTeam.setUpdateTime(DateUtils.getNowDate());
        return bballTeamMapper.updateBballTeam(bballTeam);
    }

    /**
     * 批量删除球队管理
     *
     * @param teamIds 需要删除的球队管理主键
     * @return 结果
     */
    @Override
    public int deleteBballTeamByTeamIds(Long[] teamIds)
    {
        return bballTeamMapper.deleteBballTeamByTeamIds(teamIds);
    }

    @Override
    public BballTeam selectActiveTeamByKeyword(String keyword)
    {
        return bballTeamMapper.selectActiveTeamByKeyword(keyword);
    }

    /**
     * 删除球队管理信息
     *
     * @param teamId 球队管理主键
     * @return 结果
     */
    @Override
    public int deleteBballTeamByTeamId(Long teamId)
    {
        return bballTeamMapper.deleteBballTeamByTeamId(teamId);
    }
}
