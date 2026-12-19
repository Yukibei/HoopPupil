package hoop.ballshow.ai.assistant.graph;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.ai.reports.PlayerEvidenceService.PlayerIdentity;
import java.util.List;

public class ReportTask
{
    public Long messageId;
    public Long expectedPlayer;
    public String workflow = "report";
    public hoop.ballshow.ai.assistant.runtime.AssistantToolArguments preference;
    public String shot;
    public String draft;
    public long confirmBy;
    public Long postId;
    public Long videoId;
    public Long clipId;
    public List<VideoHighlight.Segment> segments;
    public List<Integer> selectedSegments;
    public long deadline;
    public String query;
    public String secondQuery;
    public PlayerIdentity first;
    public List<String> firstSeasons;
    public String comparison;
    public String focus;
    public List<PlayerIdentity> candidates;
    public PlayerIdentity player;
    public List<String> seasons;
    public String season;
    public String statistics;
    public String confirmationId;
    public String reportId;
    public String error;

    String summary()
    {
        String direction = "1".equals(focus) ? "进攻" : "2".equals(focus) ? "防守" : "综合";
        return "为 " + player.playerName + " 生成并保存 " + season + " 赛季的" + direction + "解读？";
    }

    String encode() { return JSON.toJSONString(this); }
}
