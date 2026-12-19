package hoop.ballshow.ai.cache.support;

import hoop.ballshow.common.utils.StringUtils;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class AiContentTextSupport
{
    private static final Pattern LATIN_TOKEN_PATTERN = Pattern.compile("[a-z0-9]+");
    private static final Pattern CJK_TOKEN_PATTERN = Pattern.compile("[\\u4e00-\\u9fa5]+");

    private AiContentTextSupport()
    {
    }

    public static double calculateSimilarity(String left, String right)
    {
        Set<String> leftTokens = extractTokenSet(left);
        Set<String> rightTokens = extractTokenSet(right);
        if (leftTokens.isEmpty() || rightTokens.isEmpty())
        {
            return 0D;
        }

        Set<String> intersection = new LinkedHashSet<>(leftTokens);
        intersection.retainAll(rightTokens);

        Set<String> union = new LinkedHashSet<>(leftTokens);
        union.addAll(rightTokens);
        if (union.isEmpty())
        {
            return 0D;
        }
        return (double) intersection.size() / union.size();
    }

    public static String extractKeywords(String text)
    {
        return String.join(",", extractOrderedTokens(text));
    }

    private static Set<String> extractTokenSet(String text)
    {
        return new LinkedHashSet<>(extractOrderedTokens(text));
    }

    private static List<String> extractOrderedTokens(String text)
    {
        Set<String> tokens = new LinkedHashSet<>();
        if (!StringUtils.hasText(text))
        {
            return new ArrayList<>();
        }

        String normalized = text.toLowerCase(Locale.ROOT);
        Matcher latinMatcher = LATIN_TOKEN_PATTERN.matcher(normalized);
        while (latinMatcher.find())
        {
            tokens.add(latinMatcher.group());
        }

        Matcher cjkMatcher = CJK_TOKEN_PATTERN.matcher(text);
        while (cjkMatcher.find())
        {
            String group = cjkMatcher.group().trim();
            if (group.isEmpty())
            {
                continue;
            }
            tokens.add(group);
            if (group.length() == 1)
            {
                tokens.add(group);
                continue;
            }
            for (int i = 0; i < group.length(); i++)
            {
                tokens.add(group.substring(i, i + 1));
            }
            for (int i = 0; i < group.length() - 1; i++)
            {
                tokens.add(group.substring(i, i + 2));
            }
        }
        return new ArrayList<>(tokens);
    }
}
