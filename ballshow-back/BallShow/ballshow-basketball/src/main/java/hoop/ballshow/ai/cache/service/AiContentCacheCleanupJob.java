package hoop.ballshow.ai.cache.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import javax.annotation.Resource;

@Component
public class AiContentCacheCleanupJob
{
    private static final Logger log = LoggerFactory.getLogger(AiContentCacheCleanupJob.class);

    @Resource
    private AiContentCacheService aiContentCacheService;

    @Scheduled(cron = "${ai.content-cache.cleanup-cron:0 30 3 * * ?}")
    public void cleanExpired()
    {
        int affected = aiContentCacheService.clearExpired("system");
        if (affected > 0)
        {
            log.info("AI 内容缓存过期清理完成，清理数量={}", affected);
        }
    }
}
