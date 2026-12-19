package hoop.ballshow.community.service.impl;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import hoop.ballshow.community.domain.BballFavorite;
import hoop.ballshow.community.mapper.BballFavoriteMapper;
import hoop.ballshow.community.service.IBballFavoriteService;
import hoop.ballshow.common.utils.DateUtils;

@Service
public class BballFavoriteServiceImpl implements IBballFavoriteService
{
    @Autowired
    private BballFavoriteMapper favoriteMapper;

    @Override
    public boolean toggleFavorite(Long userId, String targetType, Long targetId, String targetContent, Long targetUserId, String targetUserName, String targetUserAvatar)
    {
        // 检查是否已收藏
        int count = favoriteMapper.checkFavorite(userId, targetType, targetId);
        if (count > 0) {
            // 已收藏，执行取消
            favoriteMapper.deleteFavorite(userId, targetType, targetId);
            return false;
        } else {
            // 未收藏，执行收藏
            BballFavorite favorite = new BballFavorite();
            favorite.setUserId(userId);
            favorite.setTargetType(targetType);
            favorite.setTargetId(targetId);
            favorite.setTargetContent(targetContent);
            favorite.setTargetUserId(targetUserId);
            favorite.setTargetUserName(targetUserName);
            favorite.setTargetUserAvatar(targetUserAvatar);
            favorite.setCreateTime(DateUtils.getNowDate());
            favoriteMapper.insertFavorite(favorite);
            return true;
        }
    }

    @Override
    public List<BballFavorite> selectFavoriteList(Long userId, String targetType)
    {
        return favoriteMapper.selectFavoriteList(userId, targetType);
    }

    @Override
    public boolean checkFavorite(Long userId, String targetType, Long targetId)
    {
        return favoriteMapper.checkFavorite(userId, targetType, targetId) > 0;
    }
}
