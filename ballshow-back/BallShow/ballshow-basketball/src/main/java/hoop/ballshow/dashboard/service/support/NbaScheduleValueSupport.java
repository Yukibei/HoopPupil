package hoop.ballshow.dashboard.service.support;

import org.apache.commons.lang3.StringUtils;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Arrays;
import java.util.Date;
import java.util.List;
import java.util.Map;

final class NbaScheduleValueSupport
{
    private static final List<String> MATCH_TIME_FIELDS = Arrays.asList(
        "gameTime", "startTime", "gameTimeUTC", "gameDate", "startTimeUTC", "dateTime"
    );
    private static final List<DateTimeFormatter> MATCH_DATE_FORMATTERS = Arrays.asList(
        DateTimeFormatter.ISO_LOCAL_DATE_TIME,
        DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"),
        DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"),
        DateTimeFormatter.ofPattern("yyyy/MM/dd HH:mm:ss"),
        DateTimeFormatter.ofPattern("yyyy/MM/dd HH:mm")
    );
    private static final DateTimeFormatter DISPLAY_TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm");

    String formatMatchTime(Date matchDate)
    {
        if (matchDate == null)
        {
            return "";
        }
        LocalDateTime time = LocalDateTime.ofInstant(matchDate.toInstant(), ZoneId.systemDefault());
        return DISPLAY_TIME_FORMATTER.format(time);
    }

    String toDashboardStatus(String status)
    {
        if ("1".equals(status) || "live".equalsIgnoreCase(status))
        {
            return "live";
        }
        if ("2".equals(status) || "finished".equalsIgnoreCase(status))
        {
            return "finished";
        }
        return "scheduled";
    }

    String toDatabaseStatus(String status)
    {
        if ("live".equalsIgnoreCase(status) || "1".equals(status))
        {
            return "1";
        }
        if ("finished".equalsIgnoreCase(status) || "2".equals(status))
        {
            return "2";
        }
        return "0";
    }

    Date extractMatchDate(Map<String, Object> remoteMatch)
    {
        for (String field : MATCH_TIME_FIELDS)
        {
            Date matchDate = parseMatchDate(remoteMatch.get(field));
            if (matchDate != null)
            {
                return matchDate;
            }
        }
        return null;
    }

    Long toLong(Object value)
    {
        if (value == null)
        {
            return null;
        }
        if (value instanceof Number)
        {
            return ((Number) value).longValue();
        }
        if (value instanceof String && StringUtils.isNumeric((String) value))
        {
            return Long.parseLong((String) value);
        }
        return null;
    }

    String asString(Object value)
    {
        return value == null ? null : String.valueOf(value);
    }

    String firstNonBlank(String first, String second)
    {
        return StringUtils.isNotBlank(first) ? first : second;
    }

    String resolveCurrentSeason()
    {
        int year = LocalDate.now().getYear();
        int startYear = LocalDate.now().getMonthValue() >= 7 ? year : year - 1;
        return startYear + "-" + (startYear + 1);
    }

    private Date parseMatchDate(Object value)
    {
        if (value == null)
        {
            return null;
        }
        if (value instanceof Number)
        {
            return new Date(((Number) value).longValue());
        }
        if (value instanceof Date)
        {
            return (Date) value;
        }

        String text = value.toString().trim();
        if (StringUtils.isBlank(text) || isStatusText(text))
        {
            return null;
        }
        for (DateTimeFormatter formatter : MATCH_DATE_FORMATTERS)
        {
            try
            {
                return Timestamp.valueOf(LocalDateTime.parse(text, formatter));
            }
            catch (DateTimeParseException ignored)
            {
            }
        }
        if (StringUtils.isNumeric(text))
        {
            try
            {
                return new Date(Long.parseLong(text));
            }
            catch (NumberFormatException ignored)
            {
            }
        }
        try
        {
            return Date.from(Instant.parse(text));
        }
        catch (DateTimeParseException ignored)
        {
            return null;
        }
    }

    private boolean isStatusText(String text)
    {
        return "已结束".equals(text)
            || "未开始".equals(text)
            || "进行中".equals(text)
            || "finished".equalsIgnoreCase(text)
            || "scheduled".equalsIgnoreCase(text)
            || "live".equalsIgnoreCase(text);
    }
}
