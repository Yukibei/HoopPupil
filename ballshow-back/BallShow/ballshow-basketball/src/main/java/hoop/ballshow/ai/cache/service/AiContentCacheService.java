package hoop.ballshow.ai.cache.service;

import hoop.ballshow.ai.cache.domain.BballAiContentCache;
import hoop.ballshow.ai.cache.support.AiContentCacheHit;
import hoop.ballshow.ai.cache.support.AiContentCacheLookup;
import hoop.ballshow.ai.cache.support.AiContentCacheSaveRequest;

import java.util.List;

public interface AiContentCacheService
{
    AiContentCacheHit findHit(AiContentCacheLookup lookup);

    void save(AiContentCacheSaveRequest request);

    BballAiContentCache selectByCacheId(Long cacheId);

    List<BballAiContentCache> selectList(BballAiContentCache query);

    int deleteByCacheIds(Long[] cacheIds);

    int clearExpired(String operator);
}
