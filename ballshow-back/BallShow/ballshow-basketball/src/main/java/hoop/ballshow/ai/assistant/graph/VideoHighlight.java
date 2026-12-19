package hoop.ballshow.ai.assistant.graph;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.ai.assistant.graph.ReportGraphClient.Snapshot;
import hoop.ballshow.ai.assistant.runtime.AssistantRunContext;
import hoop.ballshow.ai.clip.domain.BballClipTask;
import hoop.ballshow.ai.clip.service.IBballClipTaskService;
import hoop.ballshow.ai.clip.service.impl.support.ClipComposePhaseHandler;
import hoop.ballshow.ai.clip.service.impl.support.ClipTaskFactory;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.reid.domain.BballReidVideoTask;
import hoop.ballshow.reid.service.IBballReidVideoService;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.concurrent.Executor;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.annotation.Resource;
import org.springframework.stereotype.Service;

@Service
public class VideoHighlight
{
    static final Pattern INTENT = Pattern.compile("^(?:请|帮我|请帮我)?(?:从)?视频检索任务\\s*#?([1-9][0-9]{0,17})\\s*(?:生成|制作)集锦[。！]?$" );
    @Resource private IBballReidVideoService videos;
    @Resource private IBballClipTaskService clips;
    @Resource private ClipTaskFactory factory;
    @Resource private ClipComposePhaseHandler compose;
    @Resource private Executor clipTaskExecutor;
    @Resource private ReportCoordinator coordinator;

    static void initialize(ReportTask task, String text)
    {
        Matcher match = INTENT.matcher(text.trim());
        if (!match.matches()) return;
        task.workflow = "video";
        task.videoId = Long.valueOf(match.group(1));
        task.deadline = System.currentTimeMillis() + 3600000;
    }

    static void authorize(AssistantRunContext c)
    {
        if (!c.hasPermission("reid:video:submit") || !c.hasPermission("basketball:aivideo:create")
            || !c.hasPermission("basketball:aivideo:query")) throw new ServiceException("没有视频检索或剪辑权限");
    }

    ReportView respond(AssistantRunContext c, Snapshot s, ReportTask t, String value)
    {
        if (System.currentTimeMillis() > t.deadline)
            return new ReportView(coordinator.execute(c, s, t, false, () -> "expired"), t);
        if ("wait_video".equals(s.step) && "refresh".equals(value))
        {
            s = coordinator.execute(c, s, t, false, () -> "refresh");
            value = "continue";
        }
        if ("check_video".equals(s.step) && "continue".equals(value))
            s = coordinator.execute(c, s, t, false, () -> check(c, t));
        else if ("pick_segment".equals(s.step) && value.matches("[0-9]{1,3}(,[0-9]{1,3}){0,7}"))
        {
            t.selectedSegments = new ArrayList<>();
            HashSet<Integer> unique = new HashSet<>();
            for (String part : value.split(","))
            {
                int index = Integer.parseInt(part);
                if (index >= t.segments.size() || !unique.add(index))
                    throw new ServiceException("片段选择无效");
                t.selectedSegments.add(index);
            }
            t.confirmBy = System.currentTimeMillis() + 300000;
            s = coordinator.execute(c, s, t, false, () -> "selected");
        }
        else if ("confirm_clip".equals(s.step) && ("confirm".equals(value) || "reject".equals(value)))
        {
            boolean confirm = "confirm".equals(value);
            s = coordinator.execute(c, s, t, false, () -> confirm ? "approved" : "rejected");
            if (confirm) value = "continue";
        }
        else if ("wait_clip".equals(s.step) && "refresh".equals(value))
            s = coordinator.execute(c, s, t, false, () -> status(c, t));
        else if (!"submit_clip".equals(s.step) || !"continue".equals(value)) throw new ServiceException("步骤选项无效");
        if ("submit_clip".equals(s.step) && "continue".equals(value))
            s = coordinator.execute(c, s, t, true, () -> submit(c, t));
        return new ReportView(s, t);
    }

    private BballReidVideoTask owned(AssistantRunContext c, ReportTask t)
    {
        BballReidVideoTask video = videos.getTaskStatus(t.videoId, c.userId);
        if (video == null || !c.userId.equals(video.getUserId())) throw new ServiceException("视频任务不可用");
        return video;
    }

    private String check(AssistantRunContext c, ReportTask t)
    {
        String status = owned(c, t).getStatus();
        if ("0".equals(status) || "1".equals(status)) return "processing";
        if (!"2".equals(status)) throw new ServiceException("视频检索失败，未创建剪辑任务");
        Object raw = videos.getTimeline(t.videoId).get("segments");
        t.segments = new ArrayList<>();
        if (raw instanceof List<?>) for (Object item : (List<?>) raw)
        {
            Segment segment = JSON.parseObject(JSON.toJSONString(item), Segment.class);
            if (segment != null && segment.startSec != null && segment.endSec != null
                && segment.startSec.signum() >= 0 && segment.endSec.compareTo(segment.startSec) > 0)
                t.segments.add(segment);
            if (t.segments.size() == 20) break;
        }
        return t.segments.isEmpty() ? "empty" : "ready";
    }

    private String submit(AssistantRunContext c, ReportTask t)
    {
        BballReidVideoTask video = owned(c, t);
        if (System.currentTimeMillis() > t.confirmBy || !"2".equals(video.getStatus()))
            throw new ServiceException("确认或素材已过期");
        try
        {
            Path root = factory.resolveProfileFile("/profile/reid/video").toPath().toRealPath();
            Path file = factory.resolveProfileFile(video.getVideoUrl()).toPath().toRealPath();
            if (!file.startsWith(root) || !file.toFile().isFile()) throw new IOException();
        }
        catch (IOException error) { throw new ServiceException("检索原片不可用"); }
        if (t.selectedSegments == null || t.selectedSegments.isEmpty() || t.selectedSegments.size() > 8)
            throw new ServiceException("请重新选择 1 至 8 个片段");
        ClipConfig config = new ClipConfig();
        config.segments = new ArrayList<>();
        for (Integer index : t.selectedSegments)
        {
            Segment part = t.segments.get(index);
            BigDecimal half = part.endSec.subtract(part.startSec).divide(BigDecimal.valueOf(2));
            config.segments.add(new Interval(part.startSec.add(half), half));
        }
        c.checkRunning();
        t.clipId = factory.persistSource(video.getVideoUrl(), video.getVideoName(), "trim", JSON.toJSONString(config), null).getTaskId();
        clipTaskExecutor.execute(() -> compose.runQuick(t.clipId));
        return "submitted";
    }

    private String status(AssistantRunContext c, ReportTask t)
    {
        BballClipTask clip = clips.getTaskStatus(t.clipId);
        if (clip == null || !c.userId.equals(clip.getUserId())) throw new ServiceException("剪辑记录不可用");
        if ("0".equals(clip.getStatus()) || "1".equals(clip.getStatus())) return "processing";
        if (!"2".equals(clip.getStatus()) || clip.getOutputVideoUrl() == null) throw new ServiceException("剪辑未生成成片");
        return "completed";
    }

    public static class Segment
    {
        public BigDecimal startSec;
        public BigDecimal endSec;
        public String playerName;
        String label() { return (playerName == null ? "片段" : playerName) + " · " + startSec + " 至 " + endSec + " 秒"; }
    }

    public static class ClipConfig
    {
        public String mode = "segments";
        public List<Interval> segments;
    }

    public static class Interval
    {
        public final BigDecimal time_sec, pre_sec, post_sec;
        Interval(BigDecimal center, BigDecimal radius) { time_sec = center; pre_sec = post_sec = radius; }
    }
}
