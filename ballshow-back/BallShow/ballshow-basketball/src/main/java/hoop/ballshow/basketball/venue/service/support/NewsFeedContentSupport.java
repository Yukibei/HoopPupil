package hoop.ballshow.basketball.venue.service.support;

import hoop.ballshow.basketball.venue.domain.BballNews;
import org.apache.commons.lang3.StringUtils;

import java.util.List;
import java.util.regex.Pattern;

final class NewsFeedContentSupport
{
    private static final Pattern CHINESE_PATTERN = Pattern.compile("[\\u4e00-\\u9fff]");

    private NewsFeedContentSupport()
    {
    }

    static boolean shouldRefreshCache(List<BballNews> newsList, int limit)
    {
        if (newsList == null || newsList.isEmpty())
        {
            return false;
        }
        int upperBound = Math.min(Math.max(limit, 1), newsList.size());
        for (int index = 0; index < upperBound; index++)
        {
            BballNews news = newsList.get(index);
            if (news == null)
            {
                continue;
            }
            if (!containsChinese(news.getTitle()))
            {
                return true;
            }
            if (StringUtils.isNotBlank(news.getContent()) && !containsChinese(news.getContent()))
            {
                return true;
            }
        }
        return false;
    }

    static String preferLocalizedText(String incoming, String existing)
    {
        if (StringUtils.isBlank(incoming))
        {
            return existing;
        }
        if (StringUtils.isBlank(existing))
        {
            return incoming.trim();
        }
        if (containsChinese(existing) && !containsChinese(incoming))
        {
            return existing;
        }
        return incoming.trim();
    }

    static String preferCover(String incoming, String existing)
    {
        if (StringUtils.isBlank(incoming))
        {
            return existing;
        }
        return incoming.trim();
    }

    private static boolean containsChinese(String value)
    {
        return StringUtils.isNotBlank(value) && CHINESE_PATTERN.matcher(value).find();
    }
}
