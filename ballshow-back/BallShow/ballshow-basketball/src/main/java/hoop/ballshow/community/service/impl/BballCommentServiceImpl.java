package hoop.ballshow.community.service.impl;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.common.utils.StringUtils;
import hoop.ballshow.community.domain.BballComment;
import hoop.ballshow.community.domain.BballFileRecord;
import hoop.ballshow.community.mapper.BballCommentMapper;
import hoop.ballshow.community.mapper.BballPostMapper;
import hoop.ballshow.community.service.IBballCommentService;
import hoop.ballshow.community.service.IBballFileRecordService;
import hoop.ballshow.community.service.IBballLikeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.List;

@Service
public class BballCommentServiceImpl implements IBballCommentService
{
    private static final String COMMENT_BIZ_TYPE = "comment";

    @Autowired
    private BballCommentMapper bballCommentMapper;

    @Autowired
    private BballPostMapper bballPostMapper;

    @Autowired
    private IBballFileRecordService bballFileRecordService;

    @Autowired
    private IBballLikeService bballLikeService;

    @Override
    public BballComment selectBballCommentByCommentId(Long commentId)
    {
        return enrichComment(bballCommentMapper.selectBballCommentByCommentId(commentId));
    }

    @Override
    public List<BballComment> selectBballCommentList(BballComment bballComment)
    {
        return enrichComments(bballCommentMapper.selectBballCommentList(bballComment));
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int insertBballComment(BballComment bballComment)
    {
        bballComment.setUserId(SecurityUtils.getUserId());
        bballComment.setCreateBy(SecurityUtils.getUsername());
        bballComment.setCreateTime(DateUtils.getNowDate());
        int rows = bballCommentMapper.insertBballComment(bballComment);
        if (rows > 0)
        {
            syncAttachments(bballComment);
            if (bballComment.getPostId() != null)
            {
                bballPostMapper.incrementCommentCount(bballComment.getPostId());
            }
        }
        return rows;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int deleteBballCommentByCommentIds(Long[] commentIds)
    {
        for (Long commentId : commentIds)
        {
            BballComment comment = bballCommentMapper.selectBballCommentByCommentId(commentId);
            if (comment != null && comment.getPostId() != null)
            {
                bballPostMapper.decrCommentCount(comment.getPostId());
            }
        }
        return bballCommentMapper.deleteBballCommentByCommentIds(commentIds);
    }

    @Override
    public BballComment enrichComment(BballComment comment)
    {
        if (comment == null || comment.getCommentId() == null)
        {
            return comment;
        }
        List<BballFileRecord> attachments = bballFileRecordService.selectBballFileRecordListByBiz(
                COMMENT_BIZ_TYPE,
                String.valueOf(comment.getCommentId())
        );
        comment.setAttachments(attachments);
        Long userId = SecurityUtils.getUserId();
        comment.setLiked(userId != null && bballLikeService.isLiked(userId, "comment", comment.getCommentId()));
        return comment;
    }

    @Override
    public List<BballComment> enrichComments(List<BballComment> comments)
    {
        if (comments == null || comments.isEmpty())
        {
            return comments;
        }
        for (BballComment comment : comments)
        {
            enrichComment(comment);
        }
        return comments;
    }

    private void syncAttachments(BballComment comment)
    {
        if (comment == null || comment.getCommentId() == null)
        {
            return;
        }
        List<String> urls = parseMediaUrls(comment.getMediaUrls());
        String bizId = String.valueOf(comment.getCommentId());
        bballFileRecordService.clearBizBindingByExcludedUrls(COMMENT_BIZ_TYPE, bizId, urls);
        bballFileRecordService.bindFilesToBizByUrls(SecurityUtils.getUserId(), COMMENT_BIZ_TYPE, bizId, urls);
    }

    private List<String> parseMediaUrls(String mediaUrls)
    {
        if (StringUtils.isEmpty(mediaUrls))
        {
            return Collections.emptyList();
        }
        try
        {
            List<String> urls = JSON.parseArray(mediaUrls, String.class);
            return urls == null ? Collections.emptyList() : urls;
        }
        catch (Exception ex)
        {
            throw new ServiceException("mediaUrls 格式错误");
        }
    }
}
