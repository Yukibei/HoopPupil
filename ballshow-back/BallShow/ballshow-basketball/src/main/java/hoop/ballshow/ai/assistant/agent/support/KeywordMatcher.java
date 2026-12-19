package hoop.ballshow.ai.assistant.agent.support;

import hoop.ballshow.common.utils.StringUtils;

public final class KeywordMatcher
{
    private KeywordMatcher()
    {
    }

    public static String normalize(String text)
    {
        return text == null ? "" : text.trim().toLowerCase();
    }

    public static boolean containsAny(String normalized, String[] keywords)
    {
        if (!StringUtils.hasText(normalized) || keywords == null || keywords.length == 0)
        {
            return false;
        }
        for (String keyword : keywords)
        {
            if (StringUtils.hasText(keyword) && normalized.contains(keyword))
            {
                return true;
            }
        }
        return false;
    }

    public static boolean matchesAll(String normalized, String[]... keywordGroups)
    {
        if (!StringUtils.hasText(normalized) || keywordGroups == null || keywordGroups.length == 0)
        {
            return false;
        }
        for (String[] keywordGroup : keywordGroups)
        {
            if (!containsAny(normalized, keywordGroup))
            {
                return false;
            }
        }
        return true;
    }
}
