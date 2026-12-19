package hoop.ballshow.basketball.venue.service.impl;

import java.util.List;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import hoop.ballshow.basketball.venue.mapper.BballCourtMapper;
import hoop.ballshow.basketball.venue.domain.BballCourt;
import hoop.ballshow.basketball.venue.service.IBballCourtService;

/**
 * 篮球场信息Service业务层处理
 *
 * @author ballshow
 * @date 2026-03-10
 */
@Service
public class BballCourtServiceImpl implements IBballCourtService
{
    @Autowired
    private BballCourtMapper bballCourtMapper;

    @Override
    public BballCourt selectBballCourtByCourtId(Long courtId)
    {
        return bballCourtMapper.selectBballCourtByCourtId(courtId);
    }

    @Override
    public List<BballCourt> selectBballCourtList(BballCourt bballCourt)
    {
        return bballCourtMapper.selectBballCourtList(bballCourt);
    }

    @Override
    public int insertBballCourt(BballCourt bballCourt)
    {
        bballCourt.setCreateBy(SecurityUtils.getUsername());
        bballCourt.setCreateTime(DateUtils.getNowDate());
        return bballCourtMapper.insertBballCourt(bballCourt);
    }

    @Override
    public int updateBballCourt(BballCourt bballCourt)
    {
        bballCourt.setUpdateBy(SecurityUtils.getUsername());
        bballCourt.setUpdateTime(DateUtils.getNowDate());
        return bballCourtMapper.updateBballCourt(bballCourt);
    }

    @Override
    public int deleteBballCourtByCourtIds(Long[] courtIds)
    {
        return bballCourtMapper.deleteBballCourtByCourtIds(courtIds);
    }
}
