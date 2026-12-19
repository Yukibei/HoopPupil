package hoop.ballshow.basketball.service.impl;

import hoop.ballshow.dashboard.service.client.NbaScheduleRemoteClient;
import hoop.ballshow.dashboard.service.support.NbaSchedulePersistenceSupport;
import org.apache.commons.lang3.StringUtils;
import org.springframework.stereotype.Component;

import javax.annotation.Resource;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class BasketballLiveScheduleSyncSupport
{
    private static final int RECENT_DAYS = 2;

    @Resource
    private NbaSchedulePersistenceSupport nbaSchedulePersistenceSupport;

    @Resource
    private NbaScheduleRemoteClient nbaScheduleRemoteClient;

    public List<Map<String, Object>> refreshRecentSchedules()
    {
        Map<String, Map<String, Object>> mergedByGameId = new LinkedHashMap<>();

        List<Map<String, Object>> todayMatches =
                nbaSchedulePersistenceSupport.refreshTodaySchedule(nbaScheduleRemoteClient::fetchTodaySchedule);
        mergeMatches(mergedByGameId, todayMatches);

        LocalDate today = LocalDate.now();
        for (int i = 1; i <= RECENT_DAYS; i++)
        {
            LocalDate date = today.minusDays(i);
            String dateText = date.toString();
            List<Map<String, Object>> matches = nbaSchedulePersistenceSupport.refreshScheduleByDate(
                    dateText,
                    () -> nbaScheduleRemoteClient.fetchScheduleByDate(dateText)
            );
            mergeMatches(mergedByGameId, matches);
        }

        return new ArrayList<>(mergedByGameId.values());
    }

    private void mergeMatches(Map<String, Map<String, Object>> mergedByGameId, List<Map<String, Object>> matches)
    {
        if (matches == null || matches.isEmpty())
        {
            return;
        }
        for (Map<String, Object> match : matches)
        {
            if (match == null || match.isEmpty())
            {
                continue;
            }
            String gameId = resolveGameId(match);
            if (StringUtils.isBlank(gameId))
            {
                continue;
            }
            mergedByGameId.put(gameId, match);
        }
    }

    private String resolveGameId(Map<String, Object> match)
    {
        String gameId = asText(match.get("gameId"));
        if (StringUtils.isBlank(gameId))
        {
            gameId = asText(match.get("id"));
        }
        return gameId;
    }

    private String asText(Object value)
    {
        return value == null ? "" : String.valueOf(value).trim();
    }
}
