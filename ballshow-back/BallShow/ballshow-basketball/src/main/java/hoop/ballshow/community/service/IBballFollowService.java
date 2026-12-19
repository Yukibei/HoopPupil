package hoop.ballshow.community.service;

import java.util.List;
import hoop.ballshow.community.domain.BballFollow;

public interface IBballFollowService
{
    /** 关注/取消关注（toggle），返回 true=关注 false=取关 */
    public boolean toggleFollow(Long followeeId);
    /** 是否已关注 */
    public boolean isFollowing(Long followerId, Long followeeId);
    public List<BballFollow> selectFollowingList(Long followerId);
    public List<BballFollow> selectFollowerList(Long followeeId);
    public int selectFollowingCount(Long userId);
    public int selectFollowerCount(Long userId);
}