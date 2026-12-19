package hoop.ballshow.community.service.impl;

import java.util.Date;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.community.domain.BballFollow;
import hoop.ballshow.community.mapper.BballFollowMapper;
import hoop.ballshow.community.service.IBballFollowService;

@Service
public class BballFollowServiceImpl implements IBballFollowService
{
    @Autowired
    private BballFollowMapper bballFollowMapper;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean toggleFollow(Long followeeId)
    {
        Long followerId = SecurityUtils.getUserId();
        if (followeeId == null || followeeId <= 0) {
            throw new RuntimeException("followeeId非法");
        }
        if (followerId.equals(followeeId)) {
            throw new RuntimeException("不能关注自己");
        }
        BballFollow existing = bballFollowMapper.selectFollow(followerId, followeeId);
        if (existing != null)
        {
            bballFollowMapper.deleteBballFollow(followerId, followeeId);
            return false;
        }
        else
        {
            BballFollow follow = new BballFollow();
            follow.setFollowerId(followerId);
            follow.setFolloweeId(followeeId);
            follow.setCreateTime(new Date());
            bballFollowMapper.insertBballFollow(follow);
            return true;
        }
    }

    @Override
    public boolean isFollowing(Long followerId, Long followeeId)
    {
        return bballFollowMapper.selectFollow(followerId, followeeId) != null;
    }

    @Override
    public List<BballFollow> selectFollowingList(Long followerId) { return bballFollowMapper.selectFollowingList(followerId); }

    @Override
    public List<BballFollow> selectFollowerList(Long followeeId) { return bballFollowMapper.selectFollowerList(followeeId); }

    @Override
    public int selectFollowingCount(Long userId) { return bballFollowMapper.selectFollowingCount(userId); }

    @Override
    public int selectFollowerCount(Long userId) { return bballFollowMapper.selectFollowerCount(userId); }
}