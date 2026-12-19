package hoop.ballshow.market.service.impl;

import java.util.List;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.market.domain.BballShoe;
import hoop.ballshow.market.domain.BballShoeFavorite;
import hoop.ballshow.market.mapper.BballShoeFavoriteMapper;
import hoop.ballshow.market.service.IBballShoeFavoriteService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

/**
 * 球鞋收藏Service业务层处理
 *
 * @author ballshow
 * @date 2026-03-15
 */
@Service
public class BballShoeFavoriteServiceImpl implements IBballShoeFavoriteService
{
    @Autowired
    private BballShoeFavoriteMapper favoriteMapper;

    @Override
    public boolean toggleFavorite(Long userId, Long shoeId)
    {
        BballShoeFavorite existing = favoriteMapper.selectByUserAndShoe(userId, shoeId);
        if (existing != null)
        {
            favoriteMapper.deleteByUserAndShoe(userId, shoeId);
            return false; // 取消收藏
        }
        BballShoeFavorite fav = new BballShoeFavorite();
        fav.setUserId(userId);
        fav.setShoeId(shoeId);
        fav.setCreateTime(DateUtils.getNowDate());
        favoriteMapper.insert(fav);
        return true; // 已收藏
    }

    @Override
    public boolean checkFavorite(Long userId, Long shoeId)
    {
        return favoriteMapper.selectByUserAndShoe(userId, shoeId) != null;
    }

    @Override
    public int getFavoriteCount(Long shoeId)
    {
        return favoriteMapper.countByShoe(shoeId);
    }

    @Override
    public List<BballShoe> getMyFavorites(Long userId)
    {
        return favoriteMapper.selectFavoriteShoesByUserId(userId);
    }
}
