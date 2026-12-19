package hoop.ballshow.basketball.venue.service.impl;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.basketball.match.domain.BballMatch;
import hoop.ballshow.basketball.match.mapper.BballMatchMapper;
import hoop.ballshow.basketball.venue.domain.BballNews;
import hoop.ballshow.basketball.venue.mapper.BballNewsMapper;
import hoop.ballshow.basketball.venue.service.IBballNewsService;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.community.domain.BballPost;
import hoop.ballshow.community.service.IBballPostService;
import org.apache.commons.lang3.StringUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;

/**
 * 赛事资讯Service业务层处理
 *
 * @author ballshow
 * @date 2026-03-10
 */
@Service
public class BballNewsServiceImpl implements IBballNewsService
{
    private static final int DEFAULT_RELATED_POST_LIMIT = 10;

    @Autowired
    private BballNewsMapper bballNewsMapper;

    @Autowired
    private BballMatchMapper bballMatchMapper;

    @Autowired
    private IBballPostService bballPostService;

    @Override
    public BballNews selectBballNewsByNewsId(Long newsId)
    {
        return bballNewsMapper.selectBballNewsByNewsId(newsId);
    }

    @Override
    public List<BballNews> selectBballNewsList(BballNews bballNews)
    {
        if (StringUtils.isBlank(bballNews.getRecordSource()))
        {
            bballNews.setRecordSource("manual");
        }
        return bballNewsMapper.selectBballNewsList(bballNews);
    }

    @Override
    public int insertBballNews(BballNews bballNews)
    {
        if (StringUtils.isBlank(bballNews.getRecordSource()))
        {
            bballNews.setRecordSource("manual");
        }
        bballNews.setCreateBy(SecurityUtils.getUsername());
        bballNews.setCreateTime(DateUtils.getNowDate());
        return bballNewsMapper.insertBballNews(bballNews);
    }

    @Override
    public int updateBballNews(BballNews bballNews)
    {
        bballNews.setUpdateBy(SecurityUtils.getUsername());
        bballNews.setUpdateTime(DateUtils.getNowDate());
        return bballNewsMapper.updateBballNews(bballNews);
    }

    @Override
    public int deleteBballNewsByNewsIds(Long[] newsIds)
    {
        return bballNewsMapper.deleteBballNewsByNewsIds(newsIds);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public BballPost createCommunityPostFromNews(Long newsId)
    {
        BballNews news = requireNews(newsId);
        BballPost post = new BballPost();
        post.setContent(buildCommunityPostContent(news));
        post.setPostCategory("realtime");
        post.setPostType(StringUtils.isNotBlank(news.getCoverImg()) ? "image" : "text");
        post.setMediaUrls(buildMediaUrls(news.getCoverImg()));
        post.setRelatedMatchId(news.getMatchId());
        post.setRelatedGameId(resolveRelatedGameId(news.getMatchId()));

        int rows = bballPostService.insertBballPost(post);
        if (rows <= 0 || post.getPostId() == null)
        {
            throw new ServiceException("资讯转帖失败");
        }

        BballPost storedPost = bballPostService.selectBballPostByPostId(post.getPostId());
        return storedPost != null ? storedPost : post;
    }

    @Override
    public List<BballPost> selectRelatedCommunityPosts(Long newsId, Integer limit)
    {
        BballNews news = requireNews(newsId);
        int effectiveLimit = normalizeLimit(limit);
        LinkedHashMap<Long, BballPost> postMap = new LinkedHashMap<Long, BballPost>();

        addRelatedPosts(postMap, buildMatchRelatedQuery(news.getMatchId()), effectiveLimit);

        if (postMap.size() < effectiveLimit)
        {
            addRelatedPosts(postMap, buildGameRelatedQuery(resolveRelatedGameId(news.getMatchId())), effectiveLimit);
        }

        return new ArrayList<BballPost>(postMap.values());
    }

    private BballNews requireNews(Long newsId)
    {
        BballNews news = bballNewsMapper.selectBballNewsByNewsId(newsId);
        if (news == null)
        {
            throw new ServiceException("资讯不存在");
        }
        return news;
    }

    private void addRelatedPosts(LinkedHashMap<Long, BballPost> postMap, BballPost query, int limit)
    {
        if (query == null || postMap.size() >= limit)
        {
            return;
        }

        List<BballPost> posts = bballPostService.selectBballPostList(query);
        if (posts == null || posts.isEmpty())
        {
            return;
        }

        for (BballPost post : posts)
        {
            if (post == null || post.getPostId() == null)
            {
                continue;
            }
            postMap.putIfAbsent(post.getPostId(), post);
            if (postMap.size() >= limit)
            {
                return;
            }
        }
    }

    private BballPost buildMatchRelatedQuery(Long matchId)
    {
        if (matchId == null)
        {
            return null;
        }

        BballPost query = buildBaseRelatedQuery();
        query.setRelatedMatchId(matchId);
        return query;
    }

    private BballPost buildGameRelatedQuery(String relatedGameId)
    {
        if (StringUtils.isBlank(relatedGameId))
        {
            return null;
        }

        BballPost query = buildBaseRelatedQuery();
        query.setRelatedGameId(relatedGameId);
        return query;
    }

    private BballPost buildBaseRelatedQuery()
    {
        BballPost query = new BballPost();
        query.setPostCategory("realtime");
        query.setAuditStatus(0);
        return query;
    }

    private String resolveRelatedGameId(Long matchId)
    {
        if (matchId == null)
        {
            return null;
        }

        BballMatch match = bballMatchMapper.selectBballMatchByMatchId(matchId);
        return match == null ? null : match.getNbaGameId();
    }

    private String buildCommunityPostContent(BballNews news)
    {
        List<String> sections = new ArrayList<String>();
        sections.add("【资讯转帖】" + defaultTitle(news.getTitle()));

        String content = stripHtml(news.getContent());
        if (StringUtils.isNotBlank(content))
        {
            sections.add(content);
        }
        if (StringUtils.isNotBlank(news.getSource()))
        {
            sections.add("来源：" + news.getSource());
        }
        if (StringUtils.isNotBlank(news.getUrl()))
        {
            sections.add("原文链接：" + news.getUrl());
        }

        return String.join("\n\n", sections);
    }

    private String buildMediaUrls(String coverImg)
    {
        if (StringUtils.isBlank(coverImg))
        {
            return null;
        }
        return JSON.toJSONString(Collections.singletonList(coverImg));
    }

    private int normalizeLimit(Integer limit)
    {
        return limit == null || limit <= 0 ? DEFAULT_RELATED_POST_LIMIT : limit;
    }

    private String defaultTitle(String title)
    {
        return StringUtils.isBlank(title) ? "未命名资讯" : title.trim();
    }

    private String stripHtml(String content)
    {
        if (StringUtils.isBlank(content))
        {
            return "";
        }

        return content
            .replaceAll("(?i)<br\\s*/?>", "\n")
            .replaceAll("<[^>]+>", "")
            .replace("&nbsp;", " ")
            .replace("&amp;", "&")
            .trim();
    }
}
