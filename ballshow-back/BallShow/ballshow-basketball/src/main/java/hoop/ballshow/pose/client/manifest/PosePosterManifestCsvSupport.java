package hoop.ballshow.pose.client.manifest;

import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

final class PosePosterManifestCsvSupport
{
    private PosePosterManifestCsvSupport()
    {
    }

    static List<String> splitLine(String line)
    {
        if (line == null)
        {
            return Collections.emptyList();
        }
        if (!line.isEmpty() && line.charAt(0) == '\uFEFF')
        {
            line = line.substring(1);
        }

        List<String> cols = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean inQuote = false;
        for (int i = 0; i < line.length(); i++)
        {
            char ch = line.charAt(i);
            if (ch == '"')
            {
                if (inQuote && i + 1 < line.length() && line.charAt(i + 1) == '"')
                {
                    current.append('"');
                    i++;
                }
                else
                {
                    inQuote = !inQuote;
                }
                continue;
            }
            if (ch == ',' && !inQuote)
            {
                cols.add(current.toString().trim());
                current.setLength(0);
                continue;
            }
            current.append(ch);
        }
        cols.add(current.toString().trim());
        return cols;
    }

    static String getCell(List<String> cols, int index)
    {
        if (index < 0 || index >= cols.size())
        {
            return "";
        }
        return cols.get(index);
    }

    static int parsePriority(String priorityValue)
    {
        if (!StringUtils.hasText(priorityValue))
        {
            return Integer.MAX_VALUE;
        }
        try
        {
            return Integer.parseInt(priorityValue.trim());
        }
        catch (NumberFormatException ignored)
        {
            return Integer.MAX_VALUE;
        }
    }

    static boolean isEnabled(String enabledValue)
    {
        if (!StringUtils.hasText(enabledValue))
        {
            return true;
        }
        return !"0".equals(enabledValue.trim());
    }
}
