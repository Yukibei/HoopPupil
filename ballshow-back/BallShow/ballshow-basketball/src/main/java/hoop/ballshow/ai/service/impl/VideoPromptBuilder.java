package hoop.ballshow.ai.service.impl;

import hoop.ballshow.ai.domain.BballAiVideo;
import hoop.ballshow.basketball.match.domain.PlayerSeasonAvgVO;
import hoop.ballshow.basketball.match.service.IBballPlayerStatsService;
import hoop.ballshow.basketball.player.domain.BballPlayer;
import hoop.ballshow.basketball.player.domain.BballTeam;
import hoop.ballshow.basketball.player.service.IBballPlayerService;
import hoop.ballshow.basketball.player.service.IBballTeamService;
import hoop.ballshow.scout.domain.BballNbaStar;
import hoop.ballshow.scout.service.IBballNbaStarService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import javax.annotation.Resource;
import java.util.ArrayList;
import java.util.List;

/**
 * 视频 Prompt 构建器 — 根据真实球员/球星数据生成丰富 prompt
 *
 * @author yuki
 * @date 2026-03-16
 */
@Component
public class VideoPromptBuilder
{
    private static final Logger log = LoggerFactory.getLogger(VideoPromptBuilder.class);

    @Resource
    private IBballPlayerService playerService;

    @Resource
    private IBballTeamService teamService;

    @Resource
    private IBballPlayerStatsService statsService;

    @Resource
    private IBballNbaStarService nbaStarService;

    /**
     * Prompt 构建结果
     */
    public static class PromptResult
    {
        private final String prompt;
        private final List<String> imgUrls;

        public PromptResult(String prompt, List<String> imgUrls)
        {
            this.prompt = prompt;
            this.imgUrls = imgUrls;
        }

        public String getPrompt() { return prompt; }
        public List<String> getImgUrls() { return imgUrls; }
    }

    // ==================== 三种视频模式 ====================

    /**
     * 个人集锦模式：查球员+球队+场均数据 → 丰富 prompt
     */
    public PromptResult buildHighlightPrompt(BballAiVideo video)
    {
        List<String> imgUrls = new ArrayList<>();
        StringBuilder sb = new StringBuilder();

        BballPlayer player = loadPlayer(video.getPlayerId());
        if (player == null)
        {
            sb.append("制作一段篮球球员个人精彩集锦视频");
            return appendCommon(sb, video, imgUrls);
        }

        // 球员头像作为参考图
        if (player.getAvatarUrl() != null && !player.getAvatarUrl().isEmpty())
        {
            imgUrls.add(player.getAvatarUrl());
        }

        sb.append("制作一段篮球球员「").append(player.getPlayerName()).append("」的个人精彩集锦视频。");
        appendPlayerInfo(sb, player);
        appendSeasonStats(sb, video.getPlayerId());

        return appendCommon(sb, video, imgUrls);
    }

    /**
     * 球星对比模式：查本地球员 + NBA球星 → 对比风格 prompt
     */
    public PromptResult buildStarComparePrompt(BballAiVideo video)
    {
        List<String> imgUrls = new ArrayList<>();
        StringBuilder sb = new StringBuilder();

        BballPlayer player = loadPlayer(video.getPlayerId());
        BballNbaStar star = loadNbaStar(video.getNbaStarId());

        // 球星海报/头像优先作为参考图
        if (star != null && star.getPosterUrl() != null && !star.getPosterUrl().isEmpty())
        {
            imgUrls.add(star.getPosterUrl());
        }
        else if (star != null && star.getAvatarUrl() != null && !star.getAvatarUrl().isEmpty())
        {
            imgUrls.add(star.getAvatarUrl());
        }
        if (player != null && player.getAvatarUrl() != null && !player.getAvatarUrl().isEmpty())
        {
            imgUrls.add(player.getAvatarUrl());
        }

        String playerName = player != null ? player.getPlayerName() : "本地球员";
        String starName = star != null ? getStarDisplayName(star) : video.getStarPlayerName();

        sb.append("制作一段篮球球员「").append(playerName).append("」与NBA球星「")
          .append(starName).append("」的动作对比集锦视频。");

        if (player != null)
        {
            appendPlayerInfo(sb, player);
        }
        if (star != null)
        {
            appendStarInfo(sb, star);
        }
        appendSeasonStats(sb, video.getPlayerId());

        return appendCommon(sb, video, imgUrls);
    }

    /**
     * 自定义模式：用户 prompt + 可选球员上下文增强
     */
    public PromptResult buildCustomPrompt(BballAiVideo video)
    {
        List<String> imgUrls = new ArrayList<>();
        StringBuilder sb = new StringBuilder();

        // 用户自定义 prompt 为主体
        if (video.getPrompt() != null && !video.getPrompt().isEmpty())
        {
            sb.append(video.getPrompt());
        }
        else
        {
            sb.append("制作一段自定义篮球视频");
        }

        // 可选：如果填了球员，追加球员上下文
        if (video.getPlayerId() != null)
        {
            BballPlayer player = loadPlayer(video.getPlayerId());
            if (player != null)
            {
                sb.append("。相关球员：").append(player.getPlayerName());
                if (player.getAvatarUrl() != null && !player.getAvatarUrl().isEmpty())
                {
                    imgUrls.add(player.getAvatarUrl());
                }
            }
        }

        return appendCommon(sb, video, imgUrls);
    }

    // ==================== 内部辅助方法 ====================

    private BballPlayer loadPlayer(Long playerId)
    {
        if (playerId == null) return null;
        try
        {
            return playerService.selectBballPlayerByPlayerId(playerId);
        }
        catch (Exception e)
        {
            log.warn("查询球员[{}]失败: {}", playerId, e.getMessage());
            return null;
        }
    }

    private BballNbaStar loadNbaStar(Long starId)
    {
        if (starId == null) return null;
        try
        {
            return nbaStarService.getStarById(starId);
        }
        catch (Exception e)
        {
            log.warn("查询NBA球星[{}]失败: {}", starId, e.getMessage());
            return null;
        }
    }

    private void appendPlayerInfo(StringBuilder sb, BballPlayer player)
    {
        BballTeam team = null;
        if (player.getTeamId() != null)
        {
            try { team = teamService.selectBballTeamByTeamId(player.getTeamId()); }
            catch (Exception ignored) {}
        }
        if (team != null)
        {
            sb.append("所属球队：").append(team.getTeamName()).append("。");
        }
        if (player.getPosition() != null)
        {
            sb.append("位置：").append(player.getPosition()).append("。");
        }
        if (player.getJerseyNumber() != null)
        {
            sb.append("球衣号码：").append(player.getJerseyNumber()).append("。");
        }
    }

    private void appendSeasonStats(StringBuilder sb, Long playerId)
    {
        if (playerId == null) return;
        try
        {
            List<PlayerSeasonAvgVO> statsList = statsService.selectSeasonAvgByPlayerId(playerId);
            if (statsList != null && !statsList.isEmpty())
            {
                PlayerSeasonAvgVO latest = statsList.get(0);
                sb.append("赛季场均数据：");
                if (latest.getAvgPoints() != null) sb.append(latest.getAvgPoints()).append("分 ");
                if (latest.getAvgRebounds() != null) sb.append(latest.getAvgRebounds()).append("篮板 ");
                if (latest.getAvgAssists() != null) sb.append(latest.getAvgAssists()).append("助攻 ");
                if (latest.getAvgSteals() != null) sb.append(latest.getAvgSteals()).append("抢断 ");
                if (latest.getAvgBlocks() != null) sb.append(latest.getAvgBlocks()).append("盖帽。");
            }
        }
        catch (Exception e)
        {
            log.warn("查询球员[{}]赛季数据失败: {}", playerId, e.getMessage());
        }
    }

    private void appendStarInfo(StringBuilder sb, BballNbaStar star)
    {
        sb.append("NBA球星信息：").append(getStarDisplayName(star));
        if (star.getPosition() != null)
        {
            sb.append("，位置：").append(star.getPosition());
        }
        if (star.getTeam() != null)
        {
            sb.append("，球队：").append(star.getTeam());
        }
        if (star.getPpg() != null)
        {
            sb.append("，场均").append(star.getPpg()).append("分");
        }
        if (star.getRpg() != null)
        {
            sb.append("/").append(star.getRpg()).append("篮板");
        }
        if (star.getApg() != null)
        {
            sb.append("/").append(star.getApg()).append("助攻");
        }
        sb.append("。");
    }

    private String getStarDisplayName(BballNbaStar star)
    {
        if (star.getPlayerNameZh() != null && !star.getPlayerNameZh().isEmpty())
        {
            return star.getPlayerNameZh() + "(" + star.getPlayerName() + ")";
        }
        return star.getPlayerName();
    }

    private PromptResult appendCommon(StringBuilder sb, BballAiVideo video, List<String> imgUrls)
    {
        if (video.getStyle() != null && !video.getStyle().isEmpty())
        {
            sb.append("风格：").append(video.getStyle()).append("。");
        }
        if (video.getDuration() != null)
        {
            sb.append("时长约").append(video.getDuration()).append("秒。");
        }
        if (video.getTitle() != null && !video.getTitle().isEmpty())
        {
            sb.append("标题：").append(video.getTitle()).append("。");
        }
        return new PromptResult(sb.toString(), imgUrls);
    }
}
