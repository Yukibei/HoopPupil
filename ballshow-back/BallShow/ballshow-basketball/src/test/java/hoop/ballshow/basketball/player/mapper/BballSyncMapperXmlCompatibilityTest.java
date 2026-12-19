package hoop.ballshow.basketball.player.mapper;

import org.junit.jupiter.api.Test;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class BballSyncMapperXmlCompatibilityTest
{
    @Test
    void teamSnapshotUpdate_shouldBackfillExternalIdWithoutOverwritingCanonicalName() throws IOException
    {
        String content = extractUpdateBlock(readMapperXml("mapper/basketball/player/BballTeamMapper.xml"), "updateTeamExternalSnapshot");

        assertTrue(content.contains("external_team_id = #{externalTeamId}"));
        assertFalse(content.contains("team_name = #{teamName}"));
    }

    @Test
    void playerSnapshotUpdate_shouldBackfillExternalIdWithoutOverwritingCanonicalName() throws IOException
    {
        String content = extractUpdateBlock(readMapperXml("mapper/basketball/player/BballPlayerMapper.xml"), "updatePlayerExternalSnapshot");

        assertTrue(content.contains("external_player_id = #{externalPlayerId}"));
        assertFalse(content.contains("player_name = #{playerName}"));
    }

    @Test
    void playerMapper_shouldProvideTeamScopedFallbackQueries() throws IOException
    {
        String content = readMapperXml("mapper/basketball/player/BballPlayerMapper.xml");

        assertTrue(content.contains("selectActivePlayerByAliasAndTeam"));
        assertTrue(content.contains("selectActivePlayerByTeamAndJersey"));
        assertTrue(content.contains("selectActivePlayerByNameAndTeam"));
    }

    @Test
    void activePlayerFallbackQueries_shouldFilterActiveStatus() throws IOException
    {
        String content = readMapperXml("mapper/basketball/player/BballPlayerMapper.xml");

        assertTrue(extractSelectBlock(content, "selectActivePlayerByExternalId").contains("and p.status = '0'"));
        assertTrue(extractSelectBlock(content, "selectActivePlayerByAliasAndTeam").contains("and p.status = '0'"));
        assertTrue(extractSelectBlock(content, "selectActivePlayerByTeamAndJersey").contains("and p.status = '0'"));
        assertTrue(extractSelectBlock(content, "selectActivePlayerByNameAndTeam").contains("and p.status = '0'"));
    }

    private String readMapperXml(String resourcePath) throws IOException
    {
        try (InputStream inputStream = getClass().getClassLoader().getResourceAsStream(resourcePath))
        {
            if (inputStream == null)
            {
                throw new IOException(resourcePath + " not found");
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

    private String extractUpdateBlock(String xml, String updateId)
    {
        String startToken = "<update id=\"" + updateId + "\"";
        int start = xml.indexOf(startToken);
        int end = xml.indexOf("</update>", start);
        if (start < 0 || end < 0)
        {
            throw new IllegalStateException("update block not found: " + updateId);
        }
        return xml.substring(start, end);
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
