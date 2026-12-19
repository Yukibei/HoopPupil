package hoop.ballshow.ai.cache.mapper;

import hoop.ballshow.ai.cache.domain.BballAiContentCache;
import org.apache.ibatis.annotations.Param;

import java.util.Date;
import java.util.List;

public interface BballAiContentCacheMapper
{
    BballAiContentCache selectByCacheId(Long cacheId);

    List<BballAiContentCache> selectBballAiContentCacheList(BballAiContentCache query);

    BballAiContentCache selectActiveByBizKey(@Param("userId") Long userId,
                                             @Param("contentType") String contentType,
                                             @Param("bizKey") String bizKey,
                                             @Param("now") Date now);

    List<BballAiContentCache> selectSimilarityCandidates(@Param("userId") Long userId,
                                                         @Param("contentType") String contentType,
                                                         @Param("matchGroup") String matchGroup,
                                                         @Param("now") Date now,
                                                         @Param("limit") Integer limit);

    int insertBballAiContentCache(BballAiContentCache cache);

    int updateBballAiContentCache(BballAiContentCache cache);

    int incrementHitCount(@Param("cacheId") Long cacheId, @Param("hitTime") Date hitTime);

    int deleteBballAiContentCacheByCacheIds(Long[] cacheIds);

    int markExpiredDeleted(@Param("now") Date now, @Param("updateBy") String updateBy);
}
