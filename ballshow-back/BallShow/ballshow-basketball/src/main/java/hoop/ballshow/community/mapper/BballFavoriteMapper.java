package hoop.ballshow.community.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Param;
import hoop.ballshow.community.domain.BballFavorite;

public interface BballFavoriteMapper
{
    /**
     * 查询收藏
     */
    public BballFavorite selectFavorite(@Param("userId") Long userId, @Param("targetType") String targetType, @Param("targetId") Long targetId);

    /**
     * 查询用户收藏列表
     */
    public List<BballFavorite> selectFavoriteList(@Param("userId") Long userId, @Param("targetType") String targetType);

    /**
     * 新增收藏
     */
    public int insertFavorite(BballFavorite favorite);

    /**
     * 删除收藏
     */
    public int deleteFavorite(@Param("userId") Long userId, @Param("targetType") String targetType, @Param("targetId") Long targetId);

    /**
     * 检查是否已收藏
     */
    public int checkFavorite(@Param("userId") Long userId, @Param("targetType") String targetType, @Param("targetId") Long targetId);
}
