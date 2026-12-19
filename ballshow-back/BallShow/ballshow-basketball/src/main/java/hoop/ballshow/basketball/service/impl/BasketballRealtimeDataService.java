package hoop.ballshow.basketball.service.impl;

import hoop.ballshow.basketball.player.mapper.BballPlayerMapper;
import hoop.ballshow.basketball.player.mapper.BballTeamMapper;
import hoop.ballshow.common.utils.DateUtils;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class BasketballRealtimeDataService
{
    private static final int DEFAULT_STALE_HOURS = 12;
    private static final int MIN_STALE_HOURS = 1;
    private static final int MAX_STALE_HOURS = 168;
    private static final long SYNC_THROTTLE_MILLIS = 10L * 60L * 1000L;

    private final Object syncLock = new Object();
    private volatile long lastSyncTriggeredAt = 0L;

    @Resource
    private BballPlayerMapper bballPlayerMapper;

    @Resource
    private BballTeamMapper bballTeamMapper;

    @Resource
    private NbaExternalSyncService nbaExternalSyncService;

    public Map<String, Object> queryFreshness(Integer staleHours)
    {
        return buildFreshnessPayload(normalizeStaleHours(staleHours));
    }

    public Map<String, Object> syncIfStale(Integer staleHours, boolean force)
    {
        int thresholdHours = normalizeStaleHours(staleHours);
        Map<String, Object> before = buildFreshnessPayload(thresholdHours);
        boolean stale = Boolean.TRUE.equals(before.get("stale"));

        if (!force && !stale)
        {
            return buildSyncResult("up_to_date", false, before, before, null, null);
        }

        if (!force && isSyncThrottled())
        {
            Map<String, Object> current = buildFreshnessPayload(thresholdHours);
            return buildSyncResult("throttled", false, before, current, null, "同步触发过于频繁，请稍后重试");
        }

        markSyncTriggeredNow();
        try
        {
            Map<String, Object> syncDetail = nbaExternalSyncService.syncAll();
            Map<String, Object> after = buildFreshnessPayload(thresholdHours);
            return buildSyncResult("synced", true, before, after, syncDetail, null);
        }
        catch (Exception exception)
        {
            Map<String, Object> after = buildFreshnessPayload(thresholdHours);
            return buildSyncResult(
                "failed",
                false,
                before,
                after,
                null,
                extractRootMessage(exception)
            );
        }
    }

    private Map<String, Object> buildFreshnessPayload(int thresholdHours)
    {
        Long playerTotal = defaultZero(bballPlayerMapper.countActivePlayers());
        Long playerMissingAvatar = defaultZero(bballPlayerMapper.countActivePlayersWithoutAvatar());
        Long teamTotal = defaultZero(bballTeamMapper.countActiveTeams());
        Long teamMissingLogo = defaultZero(bballTeamMapper.countActiveTeamsWithoutLogo());

        Date playerSyncTime = bballPlayerMapper.selectLatestSyncTime();
        Date teamSyncTime = bballTeamMapper.selectLatestSyncTime();
        Date latestSyncTime = latestDate(playerSyncTime, teamSyncTime);
        long lagMinutes = calculateLagMinutes(latestSyncTime);
        boolean stale = latestSyncTime == null || lagMinutes >= thresholdHours * 60L;

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("dataSource", "balldontlie");
        payload.put("staleHoursThreshold", thresholdHours);
        payload.put("latestSyncTime", latestSyncTime == null ? "" : DateUtils.parseDateToStr(DateUtils.YYYY_MM_DD_HH_MM_SS, latestSyncTime));
        payload.put("lagMinutes", lagMinutes);
        payload.put("stale", stale);
        payload.put("playerTotal", playerTotal);
        payload.put("playerMissingAvatar", playerMissingAvatar);
        payload.put("playerAvatarCoverageRate", formatRate(playerTotal, playerMissingAvatar));
        payload.put("teamTotal", teamTotal);
        payload.put("teamMissingLogo", teamMissingLogo);
        payload.put("teamLogoCoverageRate", formatRate(teamTotal, teamMissingLogo));
        return payload;
    }

    private Map<String, Object> buildSyncResult(
        String status,
        boolean triggered,
        Map<String, Object> before,
        Map<String, Object> after,
        Map<String, Object> syncDetail,
        String error)
    {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("status", status);
        result.put("triggered", triggered);
        result.put("before", before);
        result.put("after", after);
        result.put("syncDetail", syncDetail == null ? new LinkedHashMap<>() : syncDetail);
        result.put("error", error == null ? "" : error);
        return result;
    }

    private String formatRate(Long total, Long missing)
    {
        if (total == null || total <= 0L)
        {
            return "0.0%";
        }
        long safeMissing = Math.max(0L, defaultZero(missing));
        double coverage = (double) (total - Math.min(safeMissing, total)) * 100D / (double) total;
        return String.format("%.1f%%", coverage);
    }

    private long calculateLagMinutes(Date latestSyncTime)
    {
        if (latestSyncTime == null)
        {
            return -1L;
        }
        long diffMillis = Math.max(0L, System.currentTimeMillis() - latestSyncTime.getTime());
        return diffMillis / (60L * 1000L);
    }

    private Long defaultZero(Long value)
    {
        return value == null ? 0L : value;
    }

    private Date latestDate(Date playerTime, Date teamTime)
    {
        if (playerTime == null)
        {
            return teamTime;
        }
        if (teamTime == null)
        {
            return playerTime;
        }
        return playerTime.after(teamTime) ? playerTime : teamTime;
    }

    private int normalizeStaleHours(Integer staleHours)
    {
        if (staleHours == null)
        {
            return DEFAULT_STALE_HOURS;
        }
        return Math.max(MIN_STALE_HOURS, Math.min(staleHours, MAX_STALE_HOURS));
    }

    private boolean isSyncThrottled()
    {
        return System.currentTimeMillis() - lastSyncTriggeredAt < SYNC_THROTTLE_MILLIS;
    }

    private void markSyncTriggeredNow()
    {
        synchronized (syncLock)
        {
            lastSyncTriggeredAt = System.currentTimeMillis();
        }
    }

    private String extractRootMessage(Exception exception)
    {
        Throwable current = exception;
        while (current.getCause() != null)
        {
            current = current.getCause();
        }
        return current.getMessage() == null ? "实时同步失败" : current.getMessage();
    }
}
