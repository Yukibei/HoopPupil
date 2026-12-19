package hoop.ballshow.ai.assistant.graph;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.ai.assistant.domain.AssistantToolConfirmation;
import hoop.ballshow.ai.assistant.graph.ReportGraphClient.Snapshot;
import hoop.ballshow.ai.assistant.mapper.AssistantGraphMapper;
import hoop.ballshow.ai.assistant.runtime.AssistantRunContext;
import hoop.ballshow.ai.assistant.runtime.AssistantToolArguments;
import hoop.ballshow.ai.assistant.runtime.AssistantToolConfirmationService;
import hoop.ballshow.ai.assistant.runtime.AssistantToolRegistry;
import hoop.ballshow.ai.reports.PlayerEvidenceService;
import hoop.ballshow.ai.reports.PlayerInsightService;
import hoop.ballshow.common.exception.ServiceException;
import java.util.Collections;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.annotation.Resource;
import org.springframework.stereotype.Service;

@Service
public class ReportWorkflow
{
    private static final Pattern NAME = Pattern.compile("(?:球员姓名|球员解读|球员数据解读|球探报告)\\s*[:：]\\s*([^，。；、\\n]{1,80})");
    @Resource private ReportCoordinator coordinator;
    @Resource private AssistantGraphMapper runs;
    @Resource private AssistantToolRegistry tools;
    @Resource private AssistantToolConfirmationService confirmations;
    @Resource private PlayerEvidenceService evidence;
    @Resource private PlayerInsightService insights;
    @Resource private ShootingShare sharing;
    @Resource private VideoHighlight video;
    @Resource private hoop.ballshow.ai.assistant.mapper.BballAiAssistantMessageMapper messages;

    private boolean shareIntent(String text)
    {
        return text.trim().matches("(?:请|帮我|请帮我)?(?:分享|发布)(?:最近一次|我的|最新)?投篮(?:对标|分析|分析结果)(?:到社区)?[。！]?");
    }

    public boolean matches(String text)
    {
        return VideoHighlight.INTENT.matcher(text.trim()).matches() || shareIntent(text)
            || PlayerComparison.matches(text) || NAME.matcher(text).find()
            || text.matches("(?s).*(生成|制作|写一份|出一份).*(球员解读|数据解读|球探报告|进攻解读|防守解读).*");
    }

    private void authorize(AssistantRunContext c, ReportTask task)
    {
        if (task.preference != null) { tools.resolve("remember_preference", c); return; }
        if (task.videoId != null) { VideoHighlight.authorize(c); return; }
        if ("share".equals(task.workflow))
        {
            if (!c.hasPermission("pose:task:add")) throw new ServiceException("没有投篮分析权限");
            return;
        }
        tools.resolve("search_players", c);
        tools.resolve("read_player_statistics", c);
        if (task.first == null && task.secondQuery == null) tools.resolve("generate_player_report", c);
    }

    public ReportView start(AssistantRunContext c, Long messageId, String content, String name, AssistantToolArguments requested)
    {
        ReportTask task = new ReportTask();
        if (requested != null && requested.content != null && requested.playerId == null)
        {
            tools.validateRememberIntent(requested, content);
            task.workflow = "memory";
            task.preference = requested;
            task.messageId = messageId;
            task.confirmBy = System.currentTimeMillis() + 300000;
            authorize(c, task);
            return new ReportView(coordinator.create(c, messageId, task), task);
        }
        if (shareIntent(content)) task.workflow = "share";
        task.messageId = messageId;
        Matcher match = NAME.matcher(content);
        task.query = name != null ? name : match.find() ? match.group(1).trim() : null;
        task.focus = content.contains("进攻") ? "1" : content.contains("防守") ? "2" : "0";
        if (requested != null)
        {
            task.focus = requested.focus;
            task.season = requested.season;
            task.expectedPlayer = requested.playerId;
        }
        PlayerComparison.initialize(task, content);
        VideoHighlight.initialize(task, content);
        authorize(c, task);
        Snapshot s = coordinator.create(c, messageId, task);
        return drive(c, s, task);
    }

    public ReportView latest(AssistantRunContext c)
    {
        String id = runs.latest(c.userId, c.sessionId);
        if (id == null) return null;
        Snapshot s = runs.owned(id, c.userId, c.sessionId);
        if (s == null || (s.step == null && s.revision >= 0)) return null;
        ReportTask task = load(s);
        authorize(c, task);
        if (s.revision < 0 || runs.completedOutcome(s) != null) s.step = "sync";
        else if (runs.unresolved(s) > 0) s.step = "unresolved";
        return new ReportView(s, task);
    }

    private ReportTask load(Snapshot s)
    {
        ReportTask task = JSON.parseObject(runs.state(s), ReportTask.class);
        if (task == null) throw new ServiceException("任务已更新，请刷新");
        return task;
    }

    public ReportView event(AssistantRunContext c, String id, int revision, String value)
    {
        ReportView view = handle(c, id, revision, value);
        if (view.step == null)
        {
            hoop.ballshow.ai.assistant.domain.BballAiAssistantMessage message =
                new hoop.ballshow.ai.assistant.domain.BballAiAssistantMessage();
            message.setSessionId(c.sessionId);
            message.setUserId(c.userId);
            message.setRole("assistant");
            message.setContent(view.prompt + ("compared".equals(view.outcome) ? "\n" + view.content : ""));
            message.setModelName("assistant-graph");
            message.setStreamStatus("done");
            message.setCreateTime(new java.util.Date());
            messages.insertMessage(message);
        }
        return view;
    }

    private ReportView handle(AssistantRunContext c, String id, int revision, String value)
    {
        Snapshot previous = runs.owned(id, c.userId, c.sessionId);
        if (previous == null || previous.revision != revision || (revision >= 0 && previous.step == null))
            throw new ServiceException("任务已更新，请刷新");
        if ("stop".equals(value))
        {
            ReportTask task = load(previous);
            if (task.confirmationId != null) confirmations.cancelPending(task.confirmationId, c.userId, c.sessionId);
            if (runs.stopCurrent(previous) != 1) throw new ServiceException("任务已更新，请刷新");
            return new ReportView(runs.owned(id, c.userId, c.sessionId), task);
        }
        Snapshot s = coordinator.synchronize(c, id);
        ReportTask t = load(s);
        authorize(c, t);
        if (s.revision != revision) return new ReportView(s, t);
        if (t.videoId != null) return video.respond(c, s, t, value);
        switch (s.step)
        {
            case "confirm_memory":
                if (!"confirm".equals(value) && !"reject".equals(value)) throw new ServiceException("确认选项无效");
                s = coordinator.execute(c, s, t, false, () -> "confirm".equals(value) ? "approved" : "rejected");
                break;
            case "edit_draft":
                if (value.trim().isEmpty() || value.length() > 500 || "stop".equals(value))
                    throw new ServiceException("请填写 1 至 500 字的动态内容");
                t.draft = value.trim();
                t.confirmBy = System.currentTimeMillis() + 300000;
                s = coordinator.execute(c, s, t, false, () -> "preview");
                break;
            case "confirm_post":
                if (!"edit".equals(value) && !"publish".equals(value) && !"reject".equals(value))
                    throw new ServiceException("请确认发布范围");
                s = coordinator.execute(c, s, t, false, () -> "publish".equals(value) ? "approved"
                    : "edit".equals(value) ? "edit" : "rejected");
                break;
            case "correct_name":
                if (value == null || value.trim().isEmpty() || value.length() > 80) throw new ServiceException("请输入球员姓名");
                t.query = value.trim();
                s = coordinator.execute(c, s, t, false, () -> "corrected");
                break;
            case "choose_player":
                t.player = t.candidates.stream().filter(p -> p.playerId.toString().equals(value)).findFirst()
                    .orElseThrow(() -> new ServiceException("请从候选球员中选择"));
                s = coordinator.execute(c, s, t, false, () -> "verified");
                break;
            case "choose_season":
                if (!t.seasons.contains(value)) throw new ServiceException("请选择有效赛季");
                t.season = value;
                s = coordinator.execute(c, s, t, false, () -> "verified");
                break;
            case "confirm_report":
                if (!"confirm".equals(value) && !"reject".equals(value)) throw new ServiceException("确认选项无效");
                s = coordinator.execute(c, s, t, false, () -> {
                    boolean accepted = "confirm".equals(value);
                    if (accepted) verify(t);
                    confirmations.decide(t.confirmationId, c.userId, c.sessionId, accepted);
                    return accepted ? "approved" : "rejected";
                });
                break;
            case "open_report":
                if ("manual".equals(value)) return new ReportView(coordinator.execute(c, s, t, false, () -> "manual"), t);
                if (!"open".equals(value)) throw new ServiceException("打开操作无效");
                tools.resolve("read_player_report", c);
                String text = insights.read(c.userId, Long.valueOf(t.reportId)).getContent();
                ReportView view = new ReportView(coordinator.execute(c, s, t, false, () -> "opened"), t);
                view.content = text;
                return view;
            default:
                if (!"continue".equals(value)) throw new ServiceException("请刷新后继续");
        }
        return drive(c, s, t);
    }

    private ReportView drive(AssistantRunContext c, Snapshot s, ReportTask t)
    {
        while (s.step != null)
        {
            switch (s.step)
            {
                case "save_memory":
                    s = coordinator.execute(c, s, t, true, () -> {
                        if (t.confirmBy <= System.currentTimeMillis()) return "expired";
                        hoop.ballshow.ai.assistant.runtime.AssistantToolTrace trace = new hoop.ballshow.ai.assistant.runtime.AssistantToolTrace();
                        trace.name = "remember_preference";
                        tools.execute(trace, t.preference, c, "记住：" + t.preference.content, t.messageId);
                        return "saved";
                    });
                    break;
                case "load_shot":
                    s = coordinator.execute(c, s, t, true, () -> sharing.load(c, t));
                    break;
                case "publish_post":
                    s = coordinator.execute(c, s, t, true, () -> sharing.publish(c, t));
                    break;
                case "search_players":
                    s = coordinator.execute(c, s, t, t.query != null, () -> {
                        t.candidates = t.query == null ? Collections.emptyList() : evidence.search(t.query);
                        if (t.expectedPlayer != null)
                        {
                            t.candidates.removeIf(p -> !t.expectedPlayer.equals(p.playerId));
                            if (t.candidates.isEmpty()) throw new ServiceException("球员身份已变化，请重新查询");
                        }
                        if (t.first != null) t.candidates.removeIf(p -> p.playerId.equals(t.first.playerId));
                        if (t.candidates.isEmpty()) return "empty";
                        if (t.candidates.size() > 1) return "multiple";
                        t.player = t.candidates.get(0);
                        return "unique";
                    });
                    break;
                case "list_seasons":
                    s = coordinator.execute(c, s, t, true, () -> PlayerComparison.seasons(t, evidence));
                    break;
                case "compare_statistics":
                    s = coordinator.execute(c, s, t, true, () -> PlayerComparison.compare(t, evidence));
                    break;
                case "read_statistics":
                    s = coordinator.execute(c, s, t, true, () -> propose(c, t));
                    break;
                case "save_report":
                    s = coordinator.execute(c, s, t, true, () -> save(c, t));
                    break;
                default: return new ReportView(s, t);
            }
        }
        return new ReportView(s, t);
    }

    private String propose(AssistantRunContext c, ReportTask t)
    {
        PlayerEvidenceService.Evidence record = evidence.read(t.player.playerId, t.season);
        if (record.statistics == null || record.statistics.getGames() == null || record.statistics.getGames() < 1)
            return "no_games";
        t.statistics = JSON.toJSONString(record.statistics);
        if (t.first != null) return "compare";
        AssistantToolArguments args = new AssistantToolArguments();
        args.playerId = t.player.playerId;
        args.season = t.season;
        args.focus = t.focus;
        t.confirmationId = confirmations.create(c.userId, c.sessionId, t.messageId,
            "graph_player_report", JSON.toJSONString(args), t.summary()).getConfirmationId();
        return "verified";
    }

    private void verify(ReportTask t)
    {
        if (!t.statistics.equals(JSON.toJSONString(evidence.read(t.player.playerId, t.season).statistics)))
            throw new ServiceException("统计已变化，请重新发起解读");
    }

    private String save(AssistantRunContext c, ReportTask t)
    {
        AssistantToolConfirmation proposal = confirmations.findOwned(t.confirmationId, c.userId, c.sessionId);
        AssistantToolArguments args = JSON.parseObject(proposal.getArgumentsJson(), AssistantToolArguments.class);
        if (!AssistantToolConfirmation.CONFIRMED.equals(proposal.getStatus()) || !proposal.getExpiresAt().after(new java.util.Date())
            || !t.player.playerId.equals(args.playerId) || !t.season.equals(args.season) || !t.focus.equals(args.focus))
            throw new ServiceException("确认已失效");
        try
        {
            verify(t);
            t.reportId = insights.generate(c.userId, c.userId.toString(), args.playerId, args.season,
                args.focus, c::isCancelled).getReportId().toString();
        }
        catch (RuntimeException error)
        {
            confirmations.markFailed(t.confirmationId, c.userId, c.sessionId);
            throw error;
        }
        confirmations.markExecuted(t.confirmationId, c.userId, c.sessionId);
        return "saved";
    }
}
