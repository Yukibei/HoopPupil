package hoop.ballshow.web.controller.basketball.support;

import hoop.ballshow.basketball.match.vo.HeatmapVO;
import hoop.ballshow.basketball.match.vo.ShotSummaryVO;
import hoop.ballshow.common.core.domain.AjaxResult;
import org.apache.commons.lang3.StringUtils;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Component
public class BasketballRealtimeResponseSupport
{
    public AjaxResult appendSyncMeta(AjaxResult result, Map<String, Object> syncMeta)
    {
        if (result == null)
        {
            return AjaxResult.success();
        }

        return appendSourceMeta(
                result,
                readText(syncMeta, "sourceType"),
                readText(syncMeta, "note"),
                readText(syncMeta, "syncedAt"),
                readWarnings(syncMeta, "warnings")
        );
    }

    public AjaxResult appendSourceMeta(
            AjaxResult result,
            String sourceType,
            String sourceNote,
            String syncedAt)
    {
        return appendSourceMeta(result, sourceType, sourceNote, syncedAt, Collections.emptyList());
    }

    public AjaxResult appendSourceMeta(
            AjaxResult result,
            String sourceType,
            String sourceNote,
            String syncedAt,
            List<String> warnings)
    {
        if (result == null)
        {
            return AjaxResult.success();
        }

        if (StringUtils.isNotBlank(sourceType))
        {
            result.put("sourceType", sourceType);
        }
        if (StringUtils.isNotBlank(sourceNote))
        {
            result.put("sourceNote", sourceNote);
        }
        if (StringUtils.isNotBlank(syncedAt))
        {
            result.put("syncedAt", syncedAt);
        }
        if (warnings != null && !warnings.isEmpty())
        {
            result.put("warnings", warnings);
        }
        return result;
    }

    public boolean hasLeaderboardData(Map<String, Object> snapshot)
    {
        if (snapshot == null || snapshot.isEmpty())
        {
            return false;
        }

        Object leaderboards = snapshot.get("leaderboards");
        if (!(leaderboards instanceof Map))
        {
            return false;
        }

        return containsCollectionValue((Map<?, ?>) leaderboards);
    }

    public boolean hasSeasonAverages(List<?> items)
    {
        return items != null && !items.isEmpty();
    }

    public boolean hasTrendData(List<?> trend)
    {
        return trend != null && !trend.isEmpty();
    }

    public boolean hasHeatmapData(HeatmapVO heatmap)
    {
        if (heatmap == null)
        {
            return false;
        }
        if (heatmap.getZones() != null && !heatmap.getZones().isEmpty())
        {
            return true;
        }

        ShotSummaryVO summary = heatmap.getSummary();
        return summary != null
                && (safeInt(summary.getTotalAttempted()) > 0 || safeInt(summary.getTotalMade()) > 0);
    }

    public boolean isInvalidHeatmapRequest(Exception exception)
    {
        String message = extractMessage(exception);
        return message.contains("未参与本场比赛") || message.contains("未效力于所选球队");
    }

    public String buildSimulatedNote(String defaultNote, String realtimeNote)
    {
        if (StringUtils.isBlank(realtimeNote))
        {
            return defaultNote;
        }
        if (StringUtils.equals(defaultNote, realtimeNote))
        {
            return defaultNote;
        }
        return defaultNote + "；" + realtimeNote;
    }

    public String readText(Map<String, Object> payload, String key)
    {
        if (payload == null)
        {
            return "";
        }
        Object value = payload.get(key);
        return value == null ? "" : String.valueOf(value).trim();
    }

    public List<String> readWarnings(Map<String, Object> payload, String key)
    {
        if (payload == null)
        {
            return Collections.emptyList();
        }
        Object value = payload.get(key);
        if (!(value instanceof Collection))
        {
            return Collections.emptyList();
        }
        return ((Collection<?>) value).stream()
                .filter(Objects::nonNull)
                .map(String::valueOf)
                .filter(StringUtils::isNotBlank)
                .collect(Collectors.toList());
    }

    public String extractMessage(Exception exception)
    {
        if (exception == null)
        {
            return "";
        }
        Throwable current = exception;
        while (current.getCause() != null)
        {
            current = current.getCause();
        }
        return StringUtils.defaultString(current.getMessage());
    }

    private boolean containsCollectionValue(Map<?, ?> source)
    {
        for (Object value : source.values())
        {
            if (value instanceof Collection && !((Collection<?>) value).isEmpty())
            {
                return true;
            }
            if (value instanceof Map && containsCollectionValue((Map<?, ?>) value))
            {
                return true;
            }
        }
        return false;
    }

    private int safeInt(Integer value)
    {
        return value == null ? 0 : value;
    }
}
