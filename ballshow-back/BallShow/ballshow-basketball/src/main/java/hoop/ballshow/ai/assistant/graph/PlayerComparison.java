package hoop.ballshow.ai.assistant.graph;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.ai.reports.PlayerEvidenceService;
import hoop.ballshow.basketball.match.domain.PlayerSeasonAvgVO;
import java.math.BigDecimal;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

final class PlayerComparison
{
    private static final Pattern PAIR = Pattern.compile(
        "^(?:请|帮我|请帮我)?(?:对比|比较)(?:球员)?[：: ]*([^，。\\n]{1,80}?)(?:和|与|、| VS )([^，。\\n]{1,80}?)(?:的)?(?:赛季数据|数据|表现)?[。？?]?$",
        Pattern.CASE_INSENSITIVE);

    static boolean matches(String text) { return PAIR.matcher(text.trim()).matches(); }

    static void initialize(ReportTask task, String text)
    {
        Matcher pair = PAIR.matcher(text.trim());
        if (!pair.matches()) return;
        task.query = pair.group(1).trim();
        task.secondQuery = pair.group(2).trim();
    }

    static String seasons(ReportTask t, PlayerEvidenceService service)
    {
        t.seasons = service.read(t.player.playerId, null).availableSeasons;
        if (t.seasons.isEmpty()) return "unavailable";
        if (t.secondQuery != null)
        {
            t.first = t.player;
            t.firstSeasons = t.seasons;
            t.player = null;
            t.query = t.secondQuery;
            t.secondQuery = null;
            return "second_player";
        }
        if (t.first != null)
        {
            t.seasons.retainAll(t.firstSeasons);
            if (t.seasons.isEmpty()) return "no_overlap";
        }
        return t.season != null && t.seasons.contains(t.season) ? "matched" : "choose";
    }

    static String compare(ReportTask t, PlayerEvidenceService service)
    {
        PlayerEvidenceService.Evidence first = service.read(t.first.playerId, t.season);
        PlayerSeasonAvgVO a = first.statistics;
        PlayerSeasonAvgVO b = JSON.parseObject(t.statistics, PlayerSeasonAvgVO.class);
        if (a == null || a.getGames() == null || a.getGames() < 1) return "no_games";
        t.comparison = t.season + " · " + t.first.playerName + " / " + t.player.playerName
            + "\n有效场次：" + a.getGames() + " / " + b.getGames()
            + row("场均得分", a.getAvgPoints(), b.getAvgPoints())
            + row("场均篮板", a.getAvgRebounds(), b.getAvgRebounds())
            + row("场均助攻", a.getAvgAssists(), b.getAvgAssists())
            + row("场均抢断", a.getAvgSteals(), b.getAvgSteals())
            + row("场均盖帽", a.getAvgBlocks(), b.getAvgBlocks())
            + "\n来源：" + first.source + "（球员 #" + t.first.playerId + "、#" + t.player.playerId + "）";
        return "compared";
    }

    private static String row(String key, BigDecimal a, BigDecimal b)
    {
        return "\n" + key + "：" + (a == null ? "缺失" : a.stripTrailingZeros().toPlainString())
            + " / " + (b == null ? "缺失" : b.stripTrailingZeros().toPlainString());
    }
}
