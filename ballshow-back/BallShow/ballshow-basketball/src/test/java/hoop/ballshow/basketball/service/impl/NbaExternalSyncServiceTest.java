package hoop.ballshow.basketball.service.impl;

import hoop.ballshow.basketball.client.BalldontlieClient;
import hoop.ballshow.basketball.client.BalldontlieClient.BalldontliePlayerDTO;
import hoop.ballshow.basketball.client.BalldontlieClient.BalldontlieTeamDTO;
import hoop.ballshow.basketball.player.domain.BballPlayer;
import hoop.ballshow.basketball.player.domain.BballTeam;
import hoop.ballshow.basketball.player.mapper.BballPlayerMapper;
import hoop.ballshow.basketball.player.mapper.BballTeamMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NbaExternalSyncServiceTest
{
    @Mock
    private BalldontlieClient balldontlieClient;

    @Mock
    private BballTeamMapper bballTeamMapper;

    @Mock
    private BballPlayerMapper bballPlayerMapper;

    @InjectMocks
    private NbaExternalSyncService service;

    @Test
    void syncTeams_shouldMapEnglishTeamToExistingChineseTeamAndPreserveCanonicalName()
    {
        BalldontlieTeamDTO dto = new BalldontlieTeamDTO();
        dto.setId(8L);
        dto.setAbbreviation("DEN");
        dto.setCity("Denver");
        dto.setConference("West");
        dto.setDivision("Northwest");
        dto.setName("Nuggets");
        dto.setFullName("Denver Nuggets");

        BballTeam existing = new BballTeam();
        existing.setTeamId(12L);
        existing.setTeamName("掘金");
        existing.setTeamLogo("/logos/nuggets.png");
        existing.setTeamColor("#0E2240");
        existing.setStatus("1");

        when(balldontlieClient.listTeams()).thenReturn(Collections.singletonList(dto));
        when(balldontlieClient.getDataSource()).thenReturn("balldontlie");
        when(bballTeamMapper.selectActiveTeamByExternalId(8L)).thenReturn(null);
        when(bballTeamMapper.selectActiveTeamByAlias("Denver Nuggets")).thenReturn(null);
        when(bballTeamMapper.selectActiveTeamByAlias("Nuggets")).thenReturn(null);
        when(bballTeamMapper.selectActiveTeamByAlias("DEN")).thenReturn(null);
        when(bballTeamMapper.selectActiveTeamByAlias("掘金")).thenReturn(existing);

        Map<String, Object> result = service.syncTeams();

        assertEquals(0, result.get("created"));
        assertEquals(1, result.get("updated"));
        assertFalse(((java.util.List<?>) result.get("changed")).isEmpty());

        ArgumentCaptor<BballTeam> captor = ArgumentCaptor.forClass(BballTeam.class);
        verify(bballTeamMapper).updateTeamExternalSnapshot(captor.capture());
        verify(bballTeamMapper, never()).insertBballTeam(any(BballTeam.class));

        BballTeam updated = captor.getValue();
        assertEquals(12L, updated.getTeamId());
        assertEquals("掘金", updated.getTeamName());
        assertEquals(8L, updated.getExternalTeamId());
        assertEquals("/logos/nuggets.png", updated.getTeamLogo());
        assertEquals("#0E2240", updated.getTeamColor());
        assertEquals("1", updated.getStatus());
    }

    @Test
    void syncPlayers_shouldMapEnglishPlayerToExistingChinesePlayerAndPreserveCanonicalName()
    {
        BalldontlieTeamDTO teamDto = new BalldontlieTeamDTO();
        teamDto.setId(6L);
        teamDto.setAbbreviation("DAL");
        teamDto.setFullName("Dallas Mavericks");
        teamDto.setName("Mavericks");

        BalldontliePlayerDTO dto = new BalldontliePlayerDTO();
        dto.setId(1629029L);
        dto.setFirstName("Luka");
        dto.setLastName("Doncic");
        dto.setPosition("PG");
        dto.setHeight("201");
        dto.setWeight("104");
        dto.setJerseyNumber("77");
        dto.setTeam(teamDto);

        BballTeam existingTeam = new BballTeam();
        existingTeam.setTeamId(21L);
        existingTeam.setTeamName("独行侠");

        BballPlayer existingPlayer = new BballPlayer();
        existingPlayer.setPlayerId(21L);
        existingPlayer.setPlayerName("卢卡·东契奇");
        existingPlayer.setAvatarUrl("/avatars/luka.png");
        existingPlayer.setTeamId(21L);
        existingPlayer.setStatus("1");

        when(balldontlieClient.listPlayers()).thenReturn(Collections.singletonList(dto));
        when(balldontlieClient.getDataSource()).thenReturn("balldontlie");
        when(bballTeamMapper.selectActiveTeamByExternalId(6L)).thenReturn(existingTeam);
        when(bballPlayerMapper.selectActivePlayerByExternalId(1629029L)).thenReturn(null);
        when(bballPlayerMapper.selectActivePlayerByAliasAndTeam(21L, "Luka Doncic")).thenReturn(null);
        when(bballPlayerMapper.selectActivePlayerByAliasAndTeam(21L, "卢卡·东契奇")).thenReturn(existingPlayer);

        Map<String, Object> result = service.syncPlayers();

        assertEquals(0, result.get("created"));
        assertEquals(1, result.get("updated"));
        assertFalse(((java.util.List<?>) result.get("changed")).isEmpty());

        ArgumentCaptor<BballPlayer> captor = ArgumentCaptor.forClass(BballPlayer.class);
        verify(bballPlayerMapper).updatePlayerExternalSnapshot(captor.capture());
        verify(bballPlayerMapper, never()).insertBballPlayer(any(BballPlayer.class));

        BballPlayer updated = captor.getValue();
        assertEquals(21L, updated.getPlayerId());
        assertEquals("卢卡·东契奇", updated.getPlayerName());
        assertEquals(1629029L, updated.getExternalPlayerId());
        assertEquals(21L, updated.getTeamId());
        assertEquals("/avatars/luka.png", updated.getAvatarUrl());
        assertEquals("1", updated.getStatus());
    }

    @Test
    void syncPlayers_shouldFallbackToTeamAndJerseyBeforeGlobalNameMatching()
    {
        BalldontlieTeamDTO teamDto = new BalldontlieTeamDTO();
        teamDto.setId(6L);
        teamDto.setAbbreviation("DAL");
        teamDto.setFullName("Dallas Mavericks");
        teamDto.setName("Mavericks");

        BalldontliePlayerDTO dto = new BalldontliePlayerDTO();
        dto.setId(1641726L);
        dto.setFirstName("Dereck");
        dto.setLastName("Lively II");
        dto.setPosition("C");
        dto.setHeight("216");
        dto.setWeight("104");
        dto.setJerseyNumber("2");
        dto.setTeam(teamDto);

        BballTeam existingTeam = new BballTeam();
        existingTeam.setTeamId(21L);
        existingTeam.setTeamName("独行侠");

        BballPlayer existingPlayer = new BballPlayer();
        existingPlayer.setPlayerId(24L);
        existingPlayer.setPlayerName("德雷克·莱夫利二世");
        existingPlayer.setAvatarUrl("/avatars/lively.png");
        existingPlayer.setTeamId(21L);
        existingPlayer.setStatus("1");

        when(balldontlieClient.listPlayers()).thenReturn(Collections.singletonList(dto));
        when(balldontlieClient.getDataSource()).thenReturn("balldontlie");
        when(bballTeamMapper.selectActiveTeamByExternalId(6L)).thenReturn(existingTeam);
        when(bballPlayerMapper.selectActivePlayerByExternalId(1641726L)).thenReturn(null);
        when(bballPlayerMapper.selectActivePlayerByAliasAndTeam(21L, "Dereck Lively II")).thenReturn(null);
        when(bballPlayerMapper.selectActivePlayerByTeamAndJersey(21L, "2")).thenReturn(existingPlayer);

        Map<String, Object> result = service.syncPlayers();

        assertEquals(0, result.get("created"));
        assertEquals(1, result.get("updated"));

        ArgumentCaptor<BballPlayer> captor = ArgumentCaptor.forClass(BballPlayer.class);
        verify(bballPlayerMapper).updatePlayerExternalSnapshot(captor.capture());
        verify(bballPlayerMapper, never()).selectActivePlayerByName(any(String.class));
        verify(bballPlayerMapper, never()).insertBballPlayer(any(BballPlayer.class));

        BballPlayer updated = captor.getValue();
        assertEquals(24L, updated.getPlayerId());
        assertEquals("德雷克·莱夫利二世", updated.getPlayerName());
        assertEquals(1641726L, updated.getExternalPlayerId());
        assertEquals("1", updated.getStatus());
    }

    @Test
    void syncPlayers_shouldFallbackToTeamScopedCanonicalNameAfterAliasAndJerseyMiss()
    {
        BalldontlieTeamDTO teamDto = new BalldontlieTeamDTO();
        teamDto.setId(14L);
        teamDto.setAbbreviation("LAL");
        teamDto.setFullName("Los Angeles Lakers");
        teamDto.setName("Lakers");

        BalldontliePlayerDTO dto = new BalldontliePlayerDTO();
        dto.setId(2544L);
        dto.setFirstName("LeBron");
        dto.setLastName("James");
        dto.setPosition("SF");
        dto.setHeight("206");
        dto.setWeight("113");
        dto.setJerseyNumber("23");
        dto.setTeam(teamDto);

        BballTeam existingTeam = new BballTeam();
        existingTeam.setTeamId(1L);
        existingTeam.setTeamName("湖人");

        BballPlayer existingPlayer = new BballPlayer();
        existingPlayer.setPlayerId(1L);
        existingPlayer.setPlayerName("勒布朗·詹姆斯");
        existingPlayer.setAvatarUrl("/avatars/lebron.png");
        existingPlayer.setTeamId(1L);
        existingPlayer.setStatus("0");

        when(balldontlieClient.listPlayers()).thenReturn(Collections.singletonList(dto));
        when(balldontlieClient.getDataSource()).thenReturn("balldontlie");
        when(bballTeamMapper.selectActiveTeamByExternalId(14L)).thenReturn(existingTeam);
        when(bballPlayerMapper.selectActivePlayerByExternalId(2544L)).thenReturn(null);
        when(bballPlayerMapper.selectActivePlayerByAliasAndTeam(1L, "LeBron James")).thenReturn(null);
        when(bballPlayerMapper.selectActivePlayerByAliasAndTeam(1L, "勒布朗·詹姆斯")).thenReturn(null);
        when(bballPlayerMapper.selectActivePlayerByTeamAndJersey(1L, "23")).thenReturn(null);
        when(bballPlayerMapper.selectActivePlayerByNameAndTeam(1L, "勒布朗·詹姆斯")).thenReturn(existingPlayer);

        Map<String, Object> result = service.syncPlayers();

        assertEquals(0, result.get("created"));
        assertEquals(1, result.get("updated"));
        verify(bballPlayerMapper, never()).selectActivePlayerByName(any(String.class));
        verify(bballPlayerMapper, never()).insertBballPlayer(any(BballPlayer.class));
    }
}
