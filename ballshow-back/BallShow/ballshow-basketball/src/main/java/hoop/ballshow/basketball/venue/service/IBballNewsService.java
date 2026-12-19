package hoop.ballshow.basketball.venue.service;

import hoop.ballshow.basketball.venue.domain.BballNews;
import hoop.ballshow.community.domain.BballPost;

import java.util.List;

/**
 * 赛事资讯Service接口
 *
 * @author ballshow
 * @date 2026-03-10
 */
public interface IBballNewsService
{
    /**
     * 查询赛事资讯
     */
    public BballNews selectBballNewsByNewsId(Long newsId);

    /**
     * 查询赛事资讯列表
     */
    public List<BballNews> selectBballNewsList(BballNews bballNews);

    /**
     * 新增赛事资讯
     */
    public int insertBballNews(BballNews bballNews);

    /**
     * 修改赛事资讯
     */
    public int updateBballNews(BballNews bballNews);

    /**
     * 批量删除赛事资讯(逻辑删除)
     */
    public int deleteBballNewsByNewsIds(Long[] newsIds);
    public BballPost createCommunityPostFromNews(Long newsId);

    public List<BballPost> selectRelatedCommunityPosts(Long newsId, Integer limit);
}
