package hoop.ballshow.ai.assistant.graph;

import hoop.ballshow.ai.assistant.graph.ReportGraphClient.Snapshot;
import java.util.ArrayList;
import java.util.List;

public class ReportView
{
    public final String runId;
    public final int revision;
    public final String step;
    public final String outcome;
    public final String prompt;
    public final String reportId;
    public final List<Option> options = new ArrayList<>();
    public String content;
    public String draft;

    ReportView(Snapshot state, ReportTask task)
    {
        runId = state.runId;
        revision = state.revision;
        step = state.step;
        outcome = state.outcome;
        reportId = task.reportId;
        prompt = describe(task);
    }

    private String describe(ReportTask task)
    {
        if (step == null)
        {
            if (task.error != null) return task.error;
            switch (outcome)
            {
                case "missing": return "近 30 分钟内没有可分享的真实结果，请先完成投篮对标分析。";
                case "saved": return "已保存长期记忆。";
                case "published": return "已公开发布到社区，帖子 #" + task.postId;
                case "empty": return "检索没有可用时间片段，未创建集锦。";
                case "expired": return "等待已超时，请在任务列表核对进度。";
                case "completed": return "集锦已生成，剪辑任务 #" + task.clipId;
                case "compared": content = task.comparison; return "同赛季球员对比";
                case "no_overlap": return "两位球员没有共同赛季，无法按相同口径对比。";
                case "unavailable": case "no_games": return "所选球员没有有效赛季统计，未生成解读。";
                case "opened": case "manual": return "解读已保存，记录 #" + reportId;
                case "rejected": return "已拒绝操作。";
                case "cancelled": return "已停止任务。";
                default: return "任务已结束，请核对已保存的解读。";
            }
        }
        switch (step)
        {
            case "confirm_memory":
                options.add(new Option("confirm", "确认保存"));
                options.add(new Option("reject", "拒绝"));
                return "保存到长期记忆：" + task.preference.content;
            case "unresolved": return "上次执行结果待核对，请先查看业务记录，不要重复提交。";
            case "check_video":
                options.add(new Option("continue", "读取时间线"));
                return "视频检索任务 #" + task.videoId;
            case "pick_segment":
                for (int i = 0; i < task.segments.size(); i++)
                    options.add(new Option(String.valueOf(i), task.segments.get(i).label()));
                return "选择要剪辑的片段（最多列出前 20 段）";
            case "confirm_clip":
                options.add(new Option("confirm", "确认创建集锦"));
                options.add(new Option("reject", "取消"));
                StringBuilder selected = new StringBuilder("将剪辑：");
                for (Integer index : task.selectedSegments)
                {
                    if (selected.length() > 5) selected.append("；");
                    selected.append(task.segments.get(index).label());
                }
                return selected.toString();
            case "wait_clip": case "wait_video":
                options.add(new Option("refresh", "刷新进度"));
                return task.clipId == null
                    ? "视频仍在检索。停止助手跟踪不会取消已提交的视频检索任务。"
                    : "剪辑任务 #" + task.clipId + " 处理中。停止助手跟踪不会取消已提交的剪辑作业。";
            case "edit_draft": draft = task.draft; return "编辑投篮动态";
            case "confirm_post":
                content = task.draft;
                options.add(new Option("publish", "确认公开发布"));
                options.add(new Option("edit", "返回编辑"));
                options.add(new Option("reject", "放弃"));
                return "社区实时动态 · 公开可见";
            case "correct_name": return task.query == null ? "请填写球员姓名。" : "未找到匹配球员，请重新填写姓名。";
            case "choose_player":
                task.candidates.forEach(p -> options.add(new Option(String.valueOf(p.playerId),
                    p.playerName + (p.teamName == null ? "" : " · " + p.teamName) + " #" + p.playerId)));
                return "请选择要分析的球员";
            case "choose_season":
                task.seasons.forEach(s -> options.add(new Option(s, s)));
                return (task.first == null ? "" : task.first.playerName + " / ") + task.player.playerName + " · 请选择赛季";
            case "confirm_report":
                options.add(new Option("confirm", "确认生成"));
                options.add(new Option("reject", "拒绝"));
                return task.summary();
            case "open_report":
                options.add(new Option("open", "查看解读"));
                options.add(new Option("manual", "稍后查看"));
                return "已保存解读 #" + reportId;
            default:
                options.add(new Option("continue", "继续"));
                return "任务等待继续";
        }
    }

    public static class Option
    {
        public final String value;
        public final String label;
        Option(String value, String label) { this.value = value; this.label = label; }
    }
}
