package hoop.ballshow.community.service;

import java.util.List;
import hoop.ballshow.community.domain.BballFavorite;

public interface IBballFavoriteService
{
    /**
     * 收藏/取消收藏
     */
    public boolean toggleFavorite(Long userId, String targetType, Long targetId, String targetContent, Long targetUserId, String targetUserName, String targetUserAvatar);

    /**
     * 查询收藏列表
     */
    public List<BballFavorite> selectFavoriteList(Long userId, String targetType);

    /**
     * 检查是否已收藏
     */
    public boolean checkFavorite(Long userId, String targetType, Long targetId);
}
