package hoop.ballshow.community.service.impl;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.common.utils.StringUtils;
import hoop.ballshow.community.domain.BballFileRecord;
import hoop.ballshow.community.domain.BballPost;
import hoop.ballshow.community.mapper.BballPostMapper;
import hoop.ballshow.community.service.IBballFileRecordService;
import hoop.ballshow.community.service.IBballPostService;
import hoop.ballshow.community.service.PostAttachmentUploadService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class BballPostServiceImpl implements IBballPostService
{
    private static final String POST_BIZ_TYPE = "post";

    @Autowired
    private BballPostMapper bballPostMapper;

    @Autowired
    private IBballFileRecordService bballFileRecordService;

    @Autowired
    private PostAttachmentUploadService postAttachmentUploadService;

    @Override
    public BballPost selectBballPostByPostId(Long postId)
    {
        return enrichPost(bballPostMapper.selectBballPostByPostId(postId));
    }

    @Override
    public List<BballPost> selectBballPostList(BballPost bballPost)
    {
        List<BballPost> posts = bballPostMapper.selectBballPostList(bballPost);
        for (BballPost post : posts)
        {
            enrichPost(post);
        }
        return posts;
    }

    @Override
    public BballFileRecord uploadAttachment(MultipartFile file)
    {
        return postAttachmentUploadService.uploadAttachment(file);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int insertBballPost(BballPost bballPost)
    {
        bballPost.setUserId(SecurityUtils.getUserId());
        bballPost.setCreateBy(SecurityUtils.getUsername());
        bballPost.setCreateTime(DateUtils.getNowDate());

        if ("deep".equals(bballPost.getPostCategory()))
        {
            bballPost.setAuditStatus(1);
        }
        else
        {
            bballPost.setAuditStatus(0);
        }

        int rows = bballPostMapper.insertBballPost(bballPost);
        if (rows > 0)
        {
            syncAttachments(bballPost);
        }
        return rows;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int updateBballPost(BballPost bballPost)
    {
        bballPost.setUpdateBy(SecurityUtils.getUsername());
        bballPost.setUpdateTime(DateUtils.getNowDate());
        int rows = bballPostMapper.updateBballPost(bballPost);
        if (rows > 0)
        {
            syncAttachments(bballPost);
        }
        return rows;
    }

    @Override
    public int deleteBballPostByPostIds(Long[] postIds)
    {
        return bballPostMapper.deleteBballPostByPostIds(postIds);
    }

    @Override
    public int deleteBballPostByPostId(Long postId)
    {
        return bballPostMapper.deleteBballPostByPostId(postId);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public BballPost ensurePlayerDiscussionPost(String gameId, Long playerId, String playerName)
    {
        BballPost query = new BballPost();
        query.setRelatedGameId(gameId);
        query.setRelatedPlayerId(playerId);
        query.setPostCategory("realtime");
        List<BballPost> posts = selectBballPostList(query);
        if (posts != null && !posts.isEmpty())
        {
            return posts.get(0);
        }

        BballPost post = new BballPost();
        post.setContent(buildPlayerDiscussionTitle(playerName, gameId));
        post.setPostType("text");
        post.setPostCategory("realtime");
        post.setRelatedGameId(gameId);
        post.setRelatedPlayerId(playerId);
        try
        {
            insertBballPost(post);
            return selectBballPostByPostId(post.getPostId());
        }
        catch (DuplicateKeyException ex)
        {
            List<BballPost> duplicated = selectBballPostList(query);
            if (duplicated != null && !duplicated.isEmpty())
            {
                return duplicated.get(0);
            }
            throw ex;
        }
    }

    private BballPost enrichPost(BballPost post)
    {
        if (post == null || post.getPostId() == null)
        {
            return post;
        }

        List<BballFileRecord> attachments =
            bballFileRecordService.selectBballFileRecordListByBiz(POST_BIZ_TYPE, String.valueOf(post.getPostId()));
        post.setAttachments(attachments);
        post.setThumbnailUrl(resolveThumbnailUrl(attachments));
        if (StringUtils.isEmpty(post.getMediaUrls()) && attachments != null && !attachments.isEmpty())
        {
            post.setMediaUrls(JSON.toJSONString(
                attachments.stream().map(BballFileRecord::getUrl).collect(Collectors.toList())
            ));
        }
        return post;
    }

    private void syncAttachments(BballPost post)
    {
        if (post.getPostId() == null)
        {
            return;
        }

        List<String> urls = parseMediaUrls(post.getMediaUrls());
        String bizId = String.valueOf(post.getPostId());
        bballFileRecordService.clearBizBindingByExcludedUrls(POST_BIZ_TYPE, bizId, urls);
        bballFileRecordService.bindFilesToBizByUrls(SecurityUtils.getUserId(), POST_BIZ_TYPE, bizId, urls);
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

    private String resolveThumbnailUrl(List<BballFileRecord> attachments)
    {
        if (attachments == null || attachments.isEmpty())
        {
            return null;
        }
        BballFileRecord first = attachments.get(0);
        return StringUtils.isNotEmpty(first.getThumbnailUrl()) ? first.getThumbnailUrl() : first.getUrl();
    }

    private String buildPlayerDiscussionTitle(String playerName, String gameId)
    {
        String safeName = StringUtils.isNotEmpty(playerName) ? playerName.trim() : "这位球员";
        return "【球员讨论】" + safeName + " 在比赛 " + gameId + " 的表现如何？";
    }
}
