package hoop.ballshow.scout.service.impl;

import hoop.ballshow.scout.domain.BballNbaStar;
import hoop.ballshow.scout.mapper.BballNbaStarMapper;
import hoop.ballshow.scout.service.IBballNbaStarService;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;
import java.util.List;

/**
 * NBA球星Service实现
 *
 * @author ballshow
 * @date 2026-03-15
 */
@Service
public class BballNbaStarServiceImpl implements IBballNbaStarService
{
    @Resource
    private BballNbaStarMapper nbaStarMapper;

    @Override
    public List<BballNbaStar> listStars(BballNbaStar query)
    {
        return nbaStarMapper.selectList(query);
    }

    @Override
    public BballNbaStar getStarById(Long starId)
    {
        return nbaStarMapper.selectById(starId);
    }

    @Override
    public List<BballNbaStar> listByPosition(String position)
    {
        return nbaStarMapper.selectByPosition(position);
    }
}
