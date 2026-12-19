package hoop.ballshow.ai.assistant.graph;

import hoop.ballshow.ai.assistant.runtime.AssistantRunContext;
import hoop.ballshow.common.core.redis.RedisCache;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.community.domain.BballPost;
import hoop.ballshow.community.service.IBballPostService;
import hoop.ballshow.pose.vo.PoseShootingAnalyzeVO;
import java.util.concurrent.TimeUnit;
import javax.annotation.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ShootingShare
{
    private static final String KEY = "assistant:shot:";
    @Resource private RedisCache cache;
    @Resource private IBballPostService posts;

    public void remember(Long user, PoseShootingAnalyzeVO result)
    {
        if (result == null || result.getOverallSimilarity() == null) return;
        String summary = "本次投篮对标相似度：" + result.getOverallSimilarity().toPlainString();
        try { cache.setCacheObject(KEY + user, summary, 30, TimeUnit.MINUTES); }
        catch (RuntimeException error)
        {
            org.slf4j.LoggerFactory.getLogger(ShootingShare.class).warn("投篮分享摘要暂不可用", error);
        }
    }

    String load(AssistantRunContext c, ReportTask t)
    {
        t.shot = cache.getCacheObject(KEY + c.userId);
        if (t.shot == null) return "missing";
        t.draft = t.shot;
        return "found";
    }

    @Transactional(rollbackFor = Exception.class)
    public String publish(AssistantRunContext c, ReportTask t)
    {
        if (!c.userId.equals(hoop.ballshow.common.utils.SecurityUtils.getUserId())
            || t.confirmBy <= System.currentTimeMillis() || !t.shot.equals(cache.getCacheObject(KEY + c.userId)))
            throw new ServiceException("投篮结果或确认已失效，请重新发起分享");
        BballPost post = new BballPost();
        post.setPostType("text");
        post.setPostCategory("realtime");
        post.setContent(t.draft);
        c.checkRunning();
        if (posts.insertBballPost(post) != 1 || post.getPostId() == null) throw new ServiceException("未取得帖子编号");
        BballPost saved = posts.selectBballPostByPostId(post.getPostId());
        if (saved == null || !c.userId.equals(saved.getUserId())) throw new ServiceException("帖子归属核验失败");
        c.checkRunning();
        t.postId = saved.getPostId();
        return "published";
    }
}
