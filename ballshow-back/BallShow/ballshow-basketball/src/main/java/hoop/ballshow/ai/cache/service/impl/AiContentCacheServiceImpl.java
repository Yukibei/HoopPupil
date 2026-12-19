package hoop.ballshow.ai.cache.service.impl;

import hoop.ballshow.ai.cache.domain.BballAiContentCache;
import hoop.ballshow.ai.cache.mapper.BballAiContentCacheMapper;
import hoop.ballshow.ai.cache.service.AiContentCacheService;
import hoop.ballshow.ai.cache.support.AiContentCacheHit;
import hoop.ballshow.ai.cache.support.AiContentCacheLookup;
import hoop.ballshow.ai.cache.support.AiContentCacheSaveRequest;
import hoop.ballshow.ai.cache.support.AiContentTextSupport;
import hoop.ballshow.common.core.redis.RedisCache;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.StringUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;
import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.concurrent.TimeUnit;

@Service
public class AiContentCacheServiceImpl implements AiContentCacheService
{
    private static final Logger log = LoggerFactory.getLogger(AiContentCacheServiceImpl.class);
    private static final String CACHE_KEY_PREFIX = "ai:content:cache:";

    @Resource
    private BballAiContentCacheMapper contentCacheMapper;

    @Resource
    private RedisCache redisCache;

    @Override
    public AiContentCacheHit findHit(AiContentCacheLookup lookup)
    {
        if (!isLookupValid(lookup))
        {
            return null;
        }

        try
        {
            AiContentCacheHit redisHit = redisCache.getCacheObject(buildRedisKey(lookup));
            if (redisHit != null && redisHit.getSourceRecordId() != null)
            {
                touch(redisHit.getCacheId());
                return redisHit;
            }

            Date now = DateUtils.getNowDate();
            BballAiContentCache exact = contentCacheMapper.selectActiveByBizKey(
                lookup.getUserId(), lookup.getContentType(), lookup.getBizKey(), now
            );
            if (exact != null)
            {
                return cacheAndTouch(lookup, exact);
            }

            if (!lookup.isSimilarityEnabled() || !StringUtils.hasText(lookup.getPromptText()))
            {
                return null;
            }

            List<BballAiContentCache> candidates = contentCacheMapper.selectSimilarityCandidates(
                lookup.getUserId(), lookup.getContentType(), lookup.getMatchGroup(), now, lookup.getCandidateLimit()
            );
            BballAiContentCache best = pickBestMatch(candidates, lookup.getPromptText(), lookup.getSimilarityThreshold());
            return best == null ? null : cacheAndTouch(lookup, best);
        }
        catch (Exception e)
        {
            log.warn("AI内容缓存命中查询降级: {}", e.getMessage());
            return null;
        }
    }

    @Override
    public void save(AiContentCacheSaveRequest request)
    {
        if (!isSaveValid(request))
        {
            return;
        }

        try
        {
            Date now = DateUtils.getNowDate();
            BballAiContentCache existing = contentCacheMapper.selectActiveByBizKey(
                request.getUserId(), request.getContentType(), request.getBizKey(), now
            );
            String keywords = AiContentTextSupport.extractKeywords(request.getPromptText());
            if (existing == null)
            {
                BballAiContentCache cache = new BballAiContentCache();
                cache.setUserId(request.getUserId());
                cache.setContentType(request.getContentType());
                cache.setBizKey(request.getBizKey());
                cache.setMatchGroup(request.getMatchGroup());
                cache.setPromptText(request.getPromptText());
                cache.setPromptKeywords(keywords);
                cache.setSourceRecordId(request.getSourceRecordId());
                cache.setContentData(request.getContentData());
                cache.setHitCount(0);
                cache.setExpireTime(request.getExpireTime());
                cache.setDelFlag("0");
                cache.setCreateBy(request.getOperator());
                cache.setCreateTime(now);
                contentCacheMapper.insertBballAiContentCache(cache);
                setRedisCache(buildLookup(request), toHit(cache), cache.getExpireTime());
                return;
            }

            existing.setMatchGroup(request.getMatchGroup());
            existing.setPromptText(request.getPromptText());
            existing.setPromptKeywords(keywords);
            existing.setSourceRecordId(request.getSourceRecordId());
            existing.setContentData(request.getContentData());
            existing.setExpireTime(request.getExpireTime());
            existing.setUpdateBy(request.getOperator());
            existing.setUpdateTime(now);
            contentCacheMapper.updateBballAiContentCache(existing);
            setRedisCache(buildLookup(request), toHit(existing), existing.getExpireTime());
        }
        catch (Exception e)
        {
            log.warn("AI内容缓存保存降级: {}", e.getMessage());
        }
    }

    @Override
    public BballAiContentCache selectByCacheId(Long cacheId)
    {
        return contentCacheMapper.selectByCacheId(cacheId);
    }

    @Override
    public List<BballAiContentCache> selectList(BballAiContentCache query)
    {
        return contentCacheMapper.selectBballAiContentCacheList(query);
    }

    @Override
    public int deleteByCacheIds(Long[] cacheIds)
    {
        return contentCacheMapper.deleteBballAiContentCacheByCacheIds(cacheIds);
    }

    @Override
    public int clearExpired(String operator)
    {
        return contentCacheMapper.markExpiredDeleted(DateUtils.getNowDate(), operator);
    }

    private boolean isLookupValid(AiContentCacheLookup lookup)
    {
        return lookup != null
            && lookup.getUserId() != null
            && StringUtils.hasText(lookup.getContentType())
            && StringUtils.hasText(lookup.getBizKey());
    }

    private boolean isSaveValid(AiContentCacheSaveRequest request)
    {
        return request != null
            && request.getUserId() != null
            && StringUtils.hasText(request.getContentType())
            && StringUtils.hasText(request.getBizKey())
            && request.getSourceRecordId() != null
            && request.getExpireTime() != null;
    }

    private void touch(Long cacheId)
    {
        if (cacheId != null)
        {
            contentCacheMapper.incrementHitCount(cacheId, DateUtils.getNowDate());
        }
    }

    private AiContentCacheHit cacheAndTouch(AiContentCacheLookup lookup, BballAiContentCache cache)
    {
        touch(cache.getCacheId());
        AiContentCacheHit hit = toHit(cache);
        setRedisCache(lookup, hit, cache.getExpireTime());
        return hit;
    }

    private AiContentCacheHit toHit(BballAiContentCache cache)
    {
        return new AiContentCacheHit(cache.getCacheId(), cache.getSourceRecordId(), cache.getContentData());
    }

    private void setRedisCache(AiContentCacheLookup lookup, AiContentCacheHit hit, Date expireTime)
    {
        if (lookup == null || hit == null || expireTime == null)
        {
            return;
        }

        long ttlSeconds = (expireTime.getTime() - System.currentTimeMillis()) / 1000;
        if (ttlSeconds <= 0)
        {
            return;
        }
        redisCache.setCacheObject(buildRedisKey(lookup), hit, Math.toIntExact(ttlSeconds), TimeUnit.SECONDS);
    }

    private BballAiContentCache pickBestMatch(List<BballAiContentCache> candidates, String promptText, double threshold)
    {
        if (candidates == null || candidates.isEmpty())
        {
            return null;
        }

        BballAiContentCache best = null;
        double bestScore = 0D;
        for (BballAiContentCache candidate : candidates)
        {
            double score = AiContentTextSupport.calculateSimilarity(promptText, candidate.getPromptText());
            if (score >= threshold && score > bestScore)
            {
                best = candidate;
                bestScore = score;
            }
        }
        return best;
    }

    private String buildRedisKey(AiContentCacheLookup lookup)
    {
        return CACHE_KEY_PREFIX + lookup.getContentType() + ":" + lookup.getUserId() + ":" + lookup.getBizKey();
    }

    private AiContentCacheLookup buildLookup(AiContentCacheSaveRequest request)
    {
        AiContentCacheLookup lookup = new AiContentCacheLookup();
        lookup.setUserId(request.getUserId());
        lookup.setContentType(request.getContentType());
        lookup.setBizKey(request.getBizKey());
        lookup.setMatchGroup(request.getMatchGroup());
        lookup.setPromptText(request.getPromptText());
        lookup.setSimilarityEnabled(false);
        return lookup;
    }
}
