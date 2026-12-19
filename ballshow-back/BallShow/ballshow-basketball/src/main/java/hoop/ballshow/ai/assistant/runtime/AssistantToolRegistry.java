package hoop.ballshow.ai.assistant.runtime;

import com.alibaba.fastjson2.JSON;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import hoop.ballshow.ai.assistant.memory.AssistantMemory;
import hoop.ballshow.ai.assistant.memory.AssistantMemoryService;
import hoop.ballshow.ai.assistant.domain.AssistantToolConfirmation;
import hoop.ballshow.ai.domain.BballAiReport;
import hoop.ballshow.ai.reports.PlayerEvidenceService;
import hoop.ballshow.ai.reports.PlayerInsightService;
import hoop.ballshow.community.domain.BballPost;
import hoop.ballshow.community.service.IBballPostService;
import hoop.ballshow.basketball.venue.domain.BballBooking;
import hoop.ballshow.basketball.venue.domain.BballCourt;
import hoop.ballshow.basketball.venue.service.IBballBookingService;
import hoop.ballshow.basketball.venue.service.IBballCourtService;
import hoop.ballshow.basketball.venue.vo.BookingSlotVO;
import hoop.ballshow.reid.domain.BballReidVideoTask;
import hoop.ballshow.reid.service.IBballReidVideoService;
import hoop.ballshow.common.exception.ServiceException;
import org.springframework.stereotype.Component;
import javax.annotation.Resource;
import java.io.IOException;
import java.util.Iterator;
import java.util.List;

@Component
public class AssistantToolRegistry
{
    private final ObjectMapper json = new ObjectMapper();
    @Resource
    private PlayerEvidenceService evidenceService;
    @Resource
    private PlayerInsightService insightService;
    @Resource
    private AssistantMemoryService memoryService;
    @Resource
    private AssistantToolConfirmationService confirmations;
    @Resource
    private IBballReidVideoService reidVideoService;
    @Resource
    private AssistantVideoTaskReader videoTaskReader;
    @Resource
    private IBballPostService postService;
    @Resource
    private IBballBookingService bookingService;
    @Resource
    private IBballCourtService courtService;

    public AssistantToolCatalog.Definition resolve(String name, AssistantRunContext context)
    {
        return AssistantToolCatalog.available(context).stream().filter(tool -> tool.name.equals(name))
            .findFirst().orElseThrow(() -> new ServiceException("工具不存在或当前账户没有调用权限"));
    }

    public AssistantToolArguments parse(String arguments, AssistantToolCatalog.Definition tool)
    {
        if (arguments == null || arguments.length() > 3000) throw new ServiceException("工具参数无效或过长");
        try
        {
            JsonNode node = json.readTree(arguments);
            if (node == null || !node.isObject()) throw new ServiceException("工具参数必须是对象");
            Iterator<String> keys = node.fieldNames();
            while (keys.hasNext())
            {
                String key = keys.next();
                hoop.ballshow.ai.client.tools.LlmToolSpec.Schema field = tool.spec.function.parameters.properties.get(key);
                if (field == null) throw new ServiceException("未知工具参数：" + key);
                JsonNode value = node.get(key);
                if (("integer".equals(field.type) && (!value.isIntegralNumber() || !value.canConvertToLong() || value.asLong() <= 0))
                    || ("string".equals(field.type) && (!value.isTextual() || value.asText().length() > ("publish_community_post".equals(tool.name) && "content".equals(key) ? 1500 : 400))))
                {
                    throw new ServiceException("工具参数类型或长度错误：" + key);
                }
            }
            for (String required : tool.spec.function.parameters.required)
            {
                if (!node.hasNonNull(required)) throw new ServiceException("缺少工具参数：" + required);
            }
            return json.treeToValue(node, AssistantToolArguments.class);
        }
        catch (IOException error)
        {
            throw new ServiceException("工具参数格式错误");
        }
    }

    public void validateEvidence(String toolName, AssistantToolArguments args,
                                  List<AssistantToolTrace> traces, List<AssistantToolTrace> reusableTraces)
    {
        if ("read_player_statistics".equals(toolName) || "generate_player_report".equals(toolName))
        {
            confirmedPlayerName(args.playerId, traces, reusableTraces);
        }
        if ("generate_player_report".equals(toolName))
        {
            if (!"0".equals(args.focus) && !"1".equals(args.focus) && !"2".equals(args.focus))
                throw new ServiceException("解读类型仅支持综合、进攻或防守");
            requireStatisticsEvidence(args.playerId, args.season, traces, reusableTraces);
        }
    }

    public String confirmedPlayerName(Long playerId, List<AssistantToolTrace> traces,
                                          List<AssistantToolTrace> reusableTraces)
    {
        AssistantToolTrace search = latestCompleted("search_players", traces, reusableTraces);
        if (search == null)
            throw new ServiceException("请先按球员姓名查询，并确认唯一匹配的球员");
        try
        {
            PlayerEvidenceService.PlayerIdentity[] players = json.readValue(search.resultJson,
                PlayerEvidenceService.PlayerIdentity[].class);
            if (players.length != 1 || !playerId.equals(players[0].playerId))
                throw new ServiceException("球员匹配不唯一或与已确认对象不一致，请先澄清球员姓名");
            return players[0].playerName;
        }
        catch (IOException error)
        {
            throw new ServiceException("球员检索结果无效，请重新查询球员");
        }
    }

    private void requireStatisticsEvidence(Long playerId, String season, List<AssistantToolTrace> traces,
                                           List<AssistantToolTrace> reusableTraces)
    {
        for (AssistantToolTrace trace : combined(traces, reusableTraces))
        {
            if (trace == null || !"read_player_statistics".equals(trace.name) || !"done".equals(trace.status)) continue;
            try
            {
                JsonNode arguments = json.readTree(trace.argumentsJson);
                JsonNode result = json.readTree(trace.resultJson);
                JsonNode evidencePlayer = result.path("player").path("playerId");
                JsonNode evidenceSeason = result.path("season");
                JsonNode statistics = result.path("statistics");
                if (arguments.path("playerId").asLong() == playerId
                    && season.equals(arguments.path("season").asText())
                    && evidencePlayer.asLong() == playerId
                    && season.equals(evidenceSeason.asText())
                    && !statistics.isMissingNode() && !statistics.isNull()
                    && statistics.path("games").asInt() > 0)
                {
                    return;
                }
            }
            catch (IOException | RuntimeException ignored)
            {
                continue;
            }
        }
        throw new ServiceException("生成解读前必须先读取该球员该赛季的有效统计证据");
    }

    private AssistantToolTrace latestCompleted(String toolName, List<AssistantToolTrace> traces,
                                               List<AssistantToolTrace> reusableTraces)
    {
        List<AssistantToolTrace> all = combined(traces, reusableTraces);
        for (int index = all.size() - 1; index >= 0; index--)
        {
            AssistantToolTrace trace = all.get(index);
            if (trace != null && toolName.equals(trace.name) && "done".equals(trace.status)) return trace;
        }
        return null;
    }

    private List<AssistantToolTrace> combined(List<AssistantToolTrace> traces,
                                               List<AssistantToolTrace> reusableTraces)
    {
        List<AssistantToolTrace> all = new java.util.ArrayList<>(reusableTraces);
        all.addAll(traces);
        return all;
    }

    public void execute(AssistantToolTrace trace, AssistantToolArguments args, AssistantRunContext context,
                        String userContent, Long userMessageId)
    {
        context.checkRunning();
        switch (trace.name)
        {
            case "search_players":
                List<PlayerEvidenceService.PlayerIdentity> players = evidenceService.search(args.name);
                trace.resultJson = JSON.toJSONString(players);
                trace.summary = "找到 " + players.size() + " 位球员；多人匹配需确认对象";
                break;
            case "read_player_statistics":
                PlayerEvidenceService.Evidence evidence = evidenceService.read(args.playerId, args.season);
                trace.resultJson = JSON.toJSONString(evidence);
                trace.summary = evidence.statistics == null ? "已读取可用赛季，当前尚无指定赛季统计"
                    : "已读取 " + evidence.statistics.getGames() + " 场统计记录";
                break;
            case "generate_player_report":
                BballAiReport report = insightService.generate(context.userId, String.valueOf(context.userId),
                    args.playerId, args.season, args.focus, context::isCancelled);
                trace.reportId = report.getReportId();
                trace.resultJson = JSON.toJSONString(report);
                trace.summary = "解读已保存，记录 #" + report.getReportId();
                break;
            case "list_player_reports":
                List<BballAiReport> reports;
                com.github.pagehelper.PageHelper.startPage(1, 12, false);
                try { reports = insightService.list(context.userId, args.playerId); }
                finally { com.github.pagehelper.PageHelper.clearPage(); }
                trace.resultJson = JSON.toJSONString(reports.stream().map(ReportSummary::new)
                    .collect(java.util.stream.Collectors.toList()));
                trace.summary = "读取了 " + reports.size() + " 条已保存解读";
                break;
            case "read_player_report":
                trace.resultJson = JSON.toJSONString(insightService.read(context.userId, args.reportId));
                trace.reportId = args.reportId;
                trace.summary = "已读取解读与生成时的证据快照";
                break;
            case "read_video_task_status":
                BballReidVideoTask task = reidVideoService.getTaskStatus(args.taskId, context.userId);
                if (task == null) throw new ServiceException("任务不存在或当前账户无权查看");
                trace.resultJson = JSON.toJSONString(new VideoTaskStatus(task));
                trace.summary = "视频检索任务状态：" + videoTaskStatusLabel(task.getStatus()) + "，进度 " + task.getProgress() + "%";
                break;
            case "list_recent_video_tasks":
                List<VideoTaskStatus> recentTasks = videoTaskReader.readRecent(context.userId);
                trace.resultJson = JSON.toJSONString(recentTasks);
                trace.summary = recentTasks.isEmpty() ? "当前账号暂无视频检索任务"
                    : "读取了当前账号最近 " + recentTasks.size() + " 条视频检索任务";
                break;
            case "publish_community_post":
                if (args.content == null || args.content.trim().isEmpty() || args.content.length() > 1500)
                    throw new ServiceException("帖子正文不能为空且不能超过 1500 字");
                BballPost post = new BballPost();
                post.setUserId(context.userId);
                post.setContent(args.content.trim());
                post.setPostType("text");
                post.setPostCategory("realtime");
                int posted = context.runWhileActive(() -> postService.insertBballPost(post));
                if (posted <= 0) throw new ServiceException("帖子未能发布");
                trace.resultJson = JSON.toJSONString(post);
                trace.summary = "社区帖子已发布";
                break;
            case "read_court_availability":
                List<BookingSlotVO> slots = bookingService.selectAvailableSlots(args.courtId, args.date);
                trace.resultJson = JSON.toJSONString(slots);
                trace.summary = "已读取 " + args.date + " 的可预约时段，共 " + slots.size() + " 个时段";
                break;
            case "create_court_booking":
                validateBookingSlot(args);
                BballCourt court = courtService.selectBballCourtByCourtId(args.courtId);
                if (court == null) throw new ServiceException("球馆不存在或已下架");
                BballBooking booking = new BballBooking();
                booking.setCourtId(args.courtId);
                booking.setUserId(context.userId);
                booking.setBookingDate(java.sql.Date.valueOf(args.date));
                booking.setStartTime(args.startTime);
                booking.setEndTime(args.endTime);
                int created = context.runWhileActive(() -> bookingService.insertBballBooking(booking));
                if (created <= 0) throw new ServiceException("预约未能创建，请重新查询时段");
                trace.resultJson = JSON.toJSONString(booking);
                trace.summary = "预约已提交：" + court.getCourtName() + "，" + args.date + " " + args.startTime + "-" + args.endTime;
                break;
            case "remember_preference":
                validateRememberIntent(args, userContent);
                AssistantMemory memory = new AssistantMemory();
                memory.title = args.title;
                memory.content = args.content;
                List<AssistantMemory> existing = memoryService.list(context.userId);
                AssistantMemory same = existing.stream().filter(item -> item.content.equals(args.content)).findFirst().orElse(null);
                AssistantMemory saved = context.runWhileActive(() -> same == null
                    ? memoryService.save(context.userId, memory, userMessageId) : same);
                trace.resultJson = JSON.toJSONString(saved);
                trace.summary = "已保存用户明确指定的记忆，可在记忆面板修改或删除";
                break;
            default:
                throw new ServiceException("不支持的工具");
        }
    }

    private void validateBookingSlot(AssistantToolArguments args)
    {
        try
        {
            java.sql.Date.valueOf(args.date);
            java.time.LocalTime.parse(args.startTime);
            java.time.LocalTime.parse(args.endTime);
        }
        catch (RuntimeException error)
        {
            throw new ServiceException("预约日期或时段格式无效");
        }
        boolean available = bookingService.selectAvailableSlots(args.courtId, args.date).stream()
            .anyMatch(slot -> slot.getTime().equals(args.startTime + "-" + args.endTime) && slot.getAvailable() > 0);
        if (!available) throw new ServiceException("该时段已不可预约，请重新查询可用时段");
    }

    public void validateRememberIntent(AssistantToolArguments args, String userContent)
    {
        java.util.regex.Matcher consent = java.util.regex.Pattern.compile(
            "(?:^|[\\n。！？])\\s*(?:请|帮我|请帮我)?(?:记住|记下)\\s*[:：]\\s*(.+)",
            java.util.regex.Pattern.DOTALL).matcher(userContent == null ? "" : userContent);
        if (!consent.find() || args.content == null || !consent.group(1).contains(args.content))
            throw new ServiceException("保存记忆请明确说“记住：具体内容”；只能保存本轮指定的原话");
    }

    public AssistantToolTrace executeConfirmed(AssistantToolConfirmation confirmation, AssistantRunContext context)
    {
        try
        {
            AssistantToolCatalog.Definition definition = resolve(confirmation.getToolName(), context);
            if (definition.effect != AssistantToolCatalog.Effect.CONFIRM_REQUIRED)
                throw new ServiceException("该工具不需要确认，确认记录无效");
            AssistantToolArguments arguments = parse(confirmation.getArgumentsJson(), definition);
            AssistantToolTrace trace = new AssistantToolTrace();
            trace.callId = confirmation.getConfirmationId();
            trace.name = definition.name;
            trace.label = definition.label;
            trace.argumentsJson = confirmation.getArgumentsJson();
            trace.confirmationId = confirmation.getConfirmationId();
            trace.confirmationStatus = AssistantToolConfirmation.CONFIRMED;
            trace.confirmationExpiresAt = confirmation.getExpiresAt();
            trace.status = "running";
            String consent = "remember_preference".equals(definition.name) ? "记住：" + arguments.content : "";
            execute(trace, arguments, context, consent, confirmation.getMessageId());
            trace.status = "done";
            return trace;
        }
        catch (RuntimeException error)
        {
            if (error instanceof java.util.concurrent.CancellationException)
                confirmations.markCancelled(confirmation.getConfirmationId(), context.userId, context.sessionId);
            else
                confirmations.markFailed(confirmation.getConfirmationId(), context.userId, context.sessionId);
            throw error;
        }
    }

    public String confirmationSummary(AssistantToolCatalog.Definition definition, AssistantToolArguments args,
                                      List<AssistantToolTrace> traces, List<AssistantToolTrace> reusableTraces)
    {
        if ("publish_community_post".equals(definition.name))
            return "确认公开发布以下帖子内容：\n" + args.content;
        if ("create_court_booking".equals(definition.name))
        {
            BballCourt court = courtService.selectBballCourtByCourtId(args.courtId);
            String courtName = court == null ? "球馆 #" + args.courtId : court.getCourtName();
            return "确认预约 " + courtName + "，" + args.date + " " + args.startTime + "-" + args.endTime;
        }
        if ("remember_preference".equals(definition.name)) return "确认后会将你指定的内容保存到个人记忆";
        if ("generate_player_report".equals(definition.name))
        {
            String player = "球员 #" + args.playerId;
            AssistantToolTrace evidenceTrace = latestCompleted("read_player_statistics", traces, reusableTraces);
            if (evidenceTrace != null)
            {
                try
                {
                    JsonNode evidence = json.readTree(evidenceTrace.resultJson);
                    if (evidence.path("player").path("playerId").asLong() == args.playerId)
                    {
                        String name = evidence.path("player").path("playerName").asText("").trim();
                        if (!name.isEmpty()) player = "球员「" + name + "」(#" + args.playerId + ")";
                    }
                }
                catch (IOException ignored)
                {
                    player = "球员 #" + args.playerId;
                }
            }
            String focus = "0".equals(args.focus) ? "综合" : "1".equals(args.focus) ? "进攻" : "防守";
            return "将为" + player + "生成并保存 " + args.season + " 赛季的" + focus
                + "数据解读；会新增一条解读记录，不会修改球员档案。";
        }
        return "确认后将执行此业务操作";
    }

    public static class VideoTaskStatus
    {
        public final Long taskId;
        public final String status;
        public final String statusLabel;
        public final Integer progress;
        public final Integer processedFrames;
        public final Integer totalFrames;
        public final java.util.Date createTime;

        public VideoTaskStatus(BballReidVideoTask task)
        {
            taskId = task.getTaskId();
            status = task.getStatus();
            statusLabel = videoTaskStatusLabel(task.getStatus());
            progress = task.getProgress();
            processedFrames = task.getProcessedFrames();
            totalFrames = task.getTotalFrames();
            createTime = task.getCreateTime();
        }
    }

    private static String videoTaskStatusLabel(String status)
    {
        if ("0".equals(status)) return "排队中";
        if ("1".equals(status)) return "处理中";
        if ("2".equals(status)) return "已完成";
        if ("3".equals(status)) return "失败";
        return "状态未知";
    }

    public static class ReportSummary
    {
        public final Long reportId;
        public final Long playerId;
        public final String season;
        public final String reportType;
        public final String status;
        public final java.util.Date createTime;
        public ReportSummary(BballAiReport report)
        {
            reportId = report.getReportId();
            playerId = report.getPlayerId();
            season = report.getSeason();
            reportType = report.getReportType();
            status = report.getStatus();
            createTime = report.getCreateTime();
        }
    }
}
