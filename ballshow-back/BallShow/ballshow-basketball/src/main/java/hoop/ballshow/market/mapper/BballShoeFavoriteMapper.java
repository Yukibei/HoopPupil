package hoop.ballshow.market.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Param;
import hoop.ballshow.market.domain.BballShoeFavorite;
import hoop.ballshow.market.domain.BballShoe;

/**
 * 球鞋收藏Mapper接口
 *
 * @author ballshow
 * @date 2026-03-15
 */
public interface BballShoeFavoriteMapper
{
    BballShoeFavorite selectByUserAndShoe(@Param("userId") Long userId, @Param("shoeId") Long shoeId);

    int insert(BballShoeFavorite favorite);

    int deleteByUserAndShoe(@Param("userId") Long userId, @Param("shoeId") Long shoeId);

    int countByShoe(Long shoeId);

    List<BballShoe> selectFavoriteShoesByUserId(Long userId);
}
