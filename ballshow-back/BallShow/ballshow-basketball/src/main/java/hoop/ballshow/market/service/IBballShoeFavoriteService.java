package hoop.ballshow.market.service;

import java.util.List;
import hoop.ballshow.market.domain.BballShoe;

/**
 * 球鞋收藏Service接口
 *
 * @author ballshow
 * @date 2026-03-15
 */
public interface IBballShoeFavoriteService
{
    boolean toggleFavorite(Long userId, Long shoeId);

    boolean checkFavorite(Long userId, Long shoeId);

    int getFavoriteCount(Long shoeId);

    List<BballShoe> getMyFavorites(Long userId);
}
