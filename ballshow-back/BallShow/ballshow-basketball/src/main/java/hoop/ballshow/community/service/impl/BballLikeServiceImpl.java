package hoop.ballshow.community.service.impl;

import java.util.Arrays;
import java.util.Date;
import java.util.HashSet;
import java.util.Set;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.community.domain.BballLike;
import hoop.ballshow.community.mapper.BballCommentMapper;
import hoop.ballshow.community.mapper.BballLikeMapper;
import hoop.ballshow.community.mapper.BballPostMapper;
import hoop.ballshow.community.service.IBballLikeService;

@Service
public class BballLikeServiceImpl implements IBballLikeService
{
    private static final Set<String> ALLOWED_TARGET_TYPES =
            new HashSet<>(Arrays.asList("post", "comment", "video"));

    @Autowired
    private BballLikeMapper bballLikeMapper;

    @Autowired
    private BballPostMapper bballPostMapper;

    @Autowired
    private BballCommentMapper bballCommentMapper;

    private void validateTargetType(String targetType)
    {
        if (targetType == null || !ALLOWED_TARGET_TYPES.contains(targetType)) {
            throw new RuntimeException("不支持的点赞类型: " + targetType);
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean toggleLike(String targetType, Long targetId)
    {
        validateTargetType(targetType);
        if (targetId == null || targetId <= 0) {
            throw new RuntimeException("targetId非法");
        }
        Long userId = SecurityUtils.getUserId();
        BballLike existing = bballLikeMapper.selectLike(userId, targetType, targetId);
        if (existing != null)
        {
            bballLikeMapper.deleteBballLike(userId, targetType, targetId);
            if ("post".equals(targetType))
            {
                bballPostMapper.decrLikeCount(targetId);
            }
            else if ("comment".equals(targetType))
            {
                bballCommentMapper.decrLikeCount(targetId);
            }
            return false;
        }
        else
        {
            BballLike like = new BballLike();
            like.setUserId(userId);
            like.setTargetType(targetType);
            like.setTargetId(targetId);
            like.setCreateTime(new Date());
            bballLikeMapper.insertBballLike(like);
            if ("post".equals(targetType))
            {
                bballPostMapper.incrLikeCount(targetId);
            }
            else if ("comment".equals(targetType))
            {
                bballCommentMapper.incrLikeCount(targetId);
            }
            return true;
        }
    }

    @Override
    public boolean isLiked(Long userId, String targetType, Long targetId)
    {
        return bballLikeMapper.selectLike(userId, targetType, targetId) != null;
    }
}