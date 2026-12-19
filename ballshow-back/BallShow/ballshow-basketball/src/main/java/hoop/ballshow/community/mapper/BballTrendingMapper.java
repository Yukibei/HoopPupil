package hoop.ballshow.community.mapper;

import java.util.List;
import java.util.Map;

/**
 * 热搜榜Mapper接口
 *
 * @author yuki
 * @date 2026-03-13
 */
public interface BballTrendingMapper
{
    /**
     * 24h内按互动量排序的热门帖子（实时动态）
     * 返回 Map: postId, keyword(content截取), heat(加权分), category
     */
    List<Map<String, Object>> selectTrendingList();

    /**
     * 按互动量排序的热门帖子（深度专栏）
     * 返回 Map: postId, keyword(content截取), heat(加权分), category
     */
    List<Map<String, Object>> selectDeepTrendingList();
}
