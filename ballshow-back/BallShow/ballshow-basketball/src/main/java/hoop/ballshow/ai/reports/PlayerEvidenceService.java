package hoop.ballshow.ai.reports;

import com.github.pagehelper.PageHelper;
import hoop.ballshow.basketball.match.domain.PlayerSeasonAvgVO;
import hoop.ballshow.basketball.match.service.IBballPlayerStatsService;
import hoop.ballshow.basketball.player.domain.BballPlayer;
import hoop.ballshow.basketball.player.mapper.BballPlayerMapper;
import hoop.ballshow.common.exception.ServiceException;
import org.springframework.stereotype.Service;
import javax.annotation.Resource;
import java.util.Date;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class PlayerEvidenceService
{
    @Resource
    private BballPlayerMapper playerMapper;
    @Resource
    private IBballPlayerStatsService statsService;

    public List<PlayerIdentity> search(String name)
    {
        if (name == null || name.trim().isEmpty() || name.length() > 80)
        {
            throw new ServiceException("请提供要查询的球员姓名，长度不超过 80 字");
        }
        BballPlayer query = new BballPlayer();
        query.setPlayerName(name.trim());
        PageHelper.startPage(1, 8, false);
        try
        {
            return playerMapper.selectBballPlayerList(query).stream()
                .map(PlayerIdentity::new).collect(Collectors.toList());
        }
        finally
        {
            PageHelper.clearPage();
        }
    }

    public Evidence read(Long playerId, String season)
    {
        if (playerId == null || playerId <= 0)
        {
            throw new ServiceException("需要有效的球员 ID，请先查询并确认球员");
        }
        BballPlayer player = playerMapper.selectBballPlayerByPlayerId(playerId);
        if (player == null || "2".equals(player.getDelFlag()))
        {
            throw new ServiceException("球员不存在");
        }
        Evidence evidence = new Evidence();
        evidence.player = new PlayerIdentity(player);
        List<PlayerSeasonAvgVO> all = statsService.selectSeasonAvgByPlayerId(playerId);
        evidence.availableSeasons = all.stream().map(PlayerSeasonAvgVO::getSeason)
            .filter(value -> value != null && !value.trim().isEmpty()).collect(Collectors.toList());
        evidence.season = season;
        if (season != null && !season.trim().isEmpty())
        {
            evidence.statistics = all.stream().filter(row -> season.equals(row.getSeason())).findFirst().orElse(null);
            if (evidence.statistics == null)
                throw new ServiceException("所选赛季不存在或没有可用统计。可用赛季："
                    + String.join("、", evidence.availableSeasons));
        }
        evidence.capturedAt = new Date();
        evidence.source = "球员档案与比赛技术统计库；场次为所选赛季库内统计记录数";
        return evidence;
    }

    public static class PlayerIdentity
    {
        public Long playerId;
        public String playerName;
        public String teamName;
        public String position;
        public String avatarUrl;
        public String dataSource;
        public Date lastSyncTime;

        public PlayerIdentity() { }

        public PlayerIdentity(BballPlayer player)
        {
            playerId = player.getPlayerId();
            playerName = player.getPlayerName();
            teamName = player.getTeamName();
            position = player.getPosition();
            avatarUrl = player.getAvatarUrl();
            dataSource = player.getDataSource();
            lastSyncTime = player.getLastSyncTime();
        }
    }

    public static class Evidence
    {
        public PlayerIdentity player;
        public String season;
        public List<String> availableSeasons;
        public PlayerSeasonAvgVO statistics;
        public Date capturedAt;
        public String source;
    }
}
