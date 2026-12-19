package hoop.ballshow.basketball.match.mapper;

import org.junit.jupiter.api.Test;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertTrue;

class BballPlayerStatsMapperXmlCompatibilityTest
{
    @Test
    void mapperXml_shouldExposeRealtimeLeaderboardQueries() throws IOException
    {
        String content = readMapperXml();

        assertTrue(content.contains("<select id=\"selectLatestSeason\""));
        assertTrue(content.contains("<select id=\"selectSeasonAverageLeaderboard\""));
        assertTrue(content.contains("<select id=\"selectSingleGameLeaderboard\""));
        assertTrue(content.contains("order by metricValue desc"));
    }

    @Test
    void leaderboardQueries_shouldFilterDeletedStatsAndSeason() throws IOException
    {
        String content = readMapperXml();

        assertTrue(extractSelectBlock(content, "selectSeasonAverageLeaderboard").contains("where s.del_flag = '0'"));
        assertTrue(extractSelectBlock(content, "selectSeasonAverageLeaderboard").contains("and s.season = #{season}"));
        assertTrue(extractSelectBlock(content, "selectSingleGameLeaderboard").contains("where s.del_flag = '0'"));
        assertTrue(extractSelectBlock(content, "selectSingleGameLeaderboard").contains("and s.season = #{season}"));
    }

    private String readMapperXml() throws IOException
    {
        try (InputStream inputStream = getClass().getClassLoader()
            .getResourceAsStream("mapper/basketball/match/BballPlayerStatsMapper.xml"))
        {
            if (inputStream == null)
            {
                throw new IOException("mapper/basketball/match/BballPlayerStatsMapper.xml not found");
            }
            ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
            byte[] buffer = new byte[1024];
            int length;
            while ((length = inputStream.read(buffer)) != -1)
            {
                outputStream.write(buffer, 0, length);
            }
            return new String(outputStream.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    private String extractSelectBlock(String xml, String selectId)
    {
        String startToken = "<select id=\"" + selectId + "\"";
        int start = xml.indexOf(startToken);
        int end = xml.indexOf("</select>", start);
        if (start < 0 || end < 0)
        {
            throw new IllegalStateException("select block not found: " + selectId);
        }
        return xml.substring(start, end);
    }
}
