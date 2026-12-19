package hoop.ballshow.ai.assistant.runtime;

import hoop.ballshow.ai.client.tools.LlmToolSpec;
import hoop.ballshow.ai.client.tools.LlmToolSpec.Schema;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

public final class AssistantToolCatalog
{
    private AssistantToolCatalog() { }

    public static final List<Definition> TOOLS = Arrays.asList(
        new Definition("search_players", "查询球员", "按姓名查询库内球员。多人匹配时让用户确认，不猜测球员 ID。",
            Schema.object("name").property("name", "string", "球员姓名或用户提供的姓名片段"), Effect.READ_ONLY,
            "basketball:player:list"),
        new Definition("read_player_statistics", "读取赛季证据", "查询球员可用赛季；给定赛季时返回该赛季真实场均统计和场次。",
            Schema.object("playerId").property("playerId", "integer", "必须先由姓名检索结果唯一确认的球员 ID")
                .property("season", "string", "可选；必须使用返回的实际赛季名称"), Effect.READ_ONLY,
            "basketball:player:query", "basketball:stats:query"),
        new Definition("generate_player_report", "生成球员解读", "基于真实赛季统计生成并保存数据解读；只在用户要求解读或报告时调用。缺数据时失败。",
            Schema.object("playerId", "season", "focus")
                .property("playerId", "integer", "已确认的球员 ID")
                .property("season", "string", "已查询到的可用赛季")
                .property("focus", "string", "0=综合，1=进攻，2=防守"), Effect.CONFIRM_REQUIRED,
            "basketball:aireport:generate", "basketball:player:query", "basketball:stats:query"),
        new Definition("list_player_reports", "查询已保存解读", "查询当前用户保存的最近解读，可以指定球员。",
            Schema.object().property("playerId", "integer", "可选的球员 ID"), Effect.READ_ONLY, "basketball:aireport:list"),
        new Definition("read_player_report", "打开解读依据", "读取当前用户的指定解读及生成时的证据快照。",
            Schema.object("reportId").property("reportId", "integer", "已保存的报告 ID"), Effect.READ_ONLY, "basketball:aireport:query"),
        new Definition("read_video_task_status", "查询视频检索任务", "查询当前账号的 ReID 视频检索任务状态和进度；只能查询用户明确提供或本轮工具返回的任务 ID。",
            Schema.object("taskId").property("taskId", "integer", "当前用户的视频检索任务 ID"), Effect.READ_ONLY,
            "reid:video:submit"),
        new Definition("list_recent_video_tasks", "查询近期视频任务", "查询当前账号最近的视频检索任务及状态，不提供存储路径或原始错误信息。",
            Schema.object(), Effect.READ_ONLY, "reid:video:submit"),
        new Definition("publish_community_post", "发布社区帖子", "根据用户提供的正文准备并发布社区文字帖子；展示完整正文并取得确认后才执行。",
            Schema.object("content").property("content", "string", "帖子正文，最多 1500 字"), Effect.CONFIRM_REQUIRED,
            "community:post:add"),
        new Definition("read_court_availability", "查询球馆时段", "查询指定球馆和日期的真实可预约时段。",
            Schema.object("courtId", "date").property("courtId", "integer", "球馆 ID")
                .property("date", "string", "预约日期，格式 yyyy-MM-dd"), Effect.READ_ONLY, "basketball:booking:list"),
        new Definition("create_court_booking", "提交球馆预约", "仅在用户明确要求预约时创建预约。提交前必须逐项确认球馆、日期和时段。",
            Schema.object("courtId", "date", "startTime", "endTime").property("courtId", "integer", "球馆 ID")
                .property("date", "string", "预约日期，格式 yyyy-MM-dd")
                .property("startTime", "string", "开始时间，格式 HH:mm")
                .property("endTime", "string", "结束时间，格式 HH:mm"), Effect.CONFIRM_REQUIRED,
            "basketball:booking:add", "basketball:booking:list"),
        new Definition("remember_preference", "保存用户记忆", "仅在本轮用户以“记住：”或“记下：”明确要求时保存；content 必须是冒号后原话中的连续文本。",
            Schema.object("title", "content").property("title", "string", "不超过 40 字的标题")
                .property("content", "string", "本轮用户原话中的连续文本，不超过 400 字"), Effect.CONFIRM_REQUIRED, "ai:assistant:chat"),
        new Definition("plan_current_page_actions", "规划页面操作", "用户要求办理项目页面业务时，根据页面目录选择目标页面，或根据当前页控件清单操作。跨页任务先单独规划 navigate，页面打开后读取新页面上下文再规划后续操作。actions 必须是 JSON 数组字符串，每项包含 action、summary、payload。navigate 的 payload.route 必须完全匹配页面目录中的 route。控件操作仅能使用 set_form_value、trigger_button、highlight、scroll_into_view，并且目标 key 必须来自当前页面控件清单。信息不足时先询问用户。",
            Schema.object("actions").property("actions", "string", "最多 12 步的页面操作 JSON 数组，整体不超过 6000 字"),
            Effect.READ_ONLY, "ai:assistant:chat")
    );

    public static List<Definition> available(AssistantRunContext context)
    {
        return available(context, false);
    }

    public static List<Definition> available(AssistantRunContext context, boolean hasAgentPageContext)
    {
        return TOOLS.stream().filter(tool -> hasAgentPageContext || !"plan_current_page_actions".equals(tool.name))
            .filter(tool -> tool.permissions.stream().allMatch(context::hasPermission))
            .collect(Collectors.toList());
    }

    public static class Definition
    {
        public final String name;
        public final String label;
        public final LlmToolSpec spec;
        public final Effect effect;
        public final List<String> permissions;

        private Definition(String name, String label, String description, Schema schema, Effect effect, String... permissions)
        {
            this.name = name;
            this.label = label;
            this.spec = new LlmToolSpec(name, description, schema);
            this.effect = effect;
            this.permissions = Arrays.asList(permissions);
        }
    }

    public enum Effect
    {
        READ_ONLY,
        CONFIRM_REQUIRED
    }
}
