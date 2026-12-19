package hoop.ballshow.basketball.venue.mapper;

import hoop.ballshow.basketball.venue.domain.BballNews;
import org.apache.ibatis.annotations.Param;

import java.util.Date;
import java.util.List;

/**
 * 赛事资讯Mapper接口
 *
 * @author ballshow
 * @date 2026-03-10
 */
public interface BballNewsMapper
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
     * 批量逻辑删除赛事资讯
     */
    public int deleteBballNewsByNewsIds(Long[] newsIds);

    /**
     * 按原文地址查询资讯
     */
    public BballNews selectBballNewsBySourceUrl(String url);

    /**
     * 按第三方资讯ID查询资讯
     */
    public BballNews selectBballNewsByExternalNewsId(String externalNewsId);

    /**
     * 查询近期实时资讯缓存
     */
    public List<BballNews> selectRecentFeedNews(
        @Param("source") String source,
        @Param("publishedAfter") Date publishedAfter,
        @Param("limit") Integer limit);

    /**
     * 统计近期实时资讯缓存数量
     */
    int countRecentFeedNews(
        @Param("source") String source,
        @Param("publishedAfter") Date publishedAfter);

    /**
     * 查询近期实时资讯来源列表
     */
    List<String> selectRecentFeedSources(@Param("publishedAfter") Date publishedAfter);

    /**
     * 清理过期实时资讯缓存记录
     */
    int clearExpiredFeedNews(
        @Param("expireBefore") Date expireBefore,
        @Param("updateBy") String updateBy,
        @Param("updateTime") Date updateTime);
}
