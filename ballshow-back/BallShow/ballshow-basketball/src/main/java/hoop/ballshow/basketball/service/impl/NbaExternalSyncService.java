package hoop.ballshow.basketball.service.impl;

import hoop.ballshow.basketball.client.BalldontlieClient;
import hoop.ballshow.basketball.client.BalldontlieClient.BalldontliePlayerDTO;
import hoop.ballshow.basketball.client.BalldontlieClient.BalldontlieTeamDTO;
import hoop.ballshow.basketball.player.domain.BballPlayer;
import hoop.ballshow.basketball.player.domain.BballTeam;
import hoop.ballshow.basketball.player.mapper.BballPlayerMapper;
import hoop.ballshow.basketball.player.mapper.BballTeamMapper;
import hoop.ballshow.common.utils.DateUtils;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class NbaExternalSyncService
{
    private static final String UPDATE_USER = "balldontlie-sync";
    private static final String ALIAS_TYPE_EXTERNAL = "external";
    private static final Map<String, String> TEAM_NAME_TRANSLATION = buildTeamNameTranslation();
    private static final Map<String, String> PLAYER_NAME_TRANSLATION = buildPlayerNameTranslation();

    @Resource
    private BalldontlieClient balldontlieClient;

    @Resource
    private BballTeamMapper bballTeamMapper;

    @Resource
    private BballPlayerMapper bballPlayerMapper;

    public Map<String, Object> syncTeams()
    {
        List<BalldontlieTeamDTO> teams = balldontlieClient.listTeams();
        int created = 0;
        int updated = 0;
        int skipped = 0;
        List<String> changed = new ArrayList<>();
        Map<Long, Long> syncedTeamIdMap = new LinkedHashMap<>();
        Map<String, Long> syncedTeamNameMap = new LinkedHashMap<>();

        for (BalldontlieTeamDTO dto : teams)
        {
            if (dto.getId() == null)
            {
                skipped++;
                continue;
            }

            String fullName = dto.getFullName() == null || dto.getFullName().trim().isEmpty() ? dto.getName() : dto.getFullName();
            String normalizedTeamName = normalizeText(fullName);

            BballTeam existing = null;
            Long syncedTeamId = syncedTeamIdMap.get(dto.getId());
            if (syncedTeamId != null)
            {
                existing = bballTeamMapper.selectBballTeamByTeamId(syncedTeamId);
            }
            if (existing == null)
            {
                Long syncedByName = syncedTeamNameMap.get(normalizedTeamName);
                if (syncedByName != null)
                {
                    existing = bballTeamMapper.selectBballTeamByTeamId(syncedByName);
                }
            }
            if (existing == null)
            {
                existing = bballTeamMapper.selectActiveTeamByExternalId(dto.getId());
            }
            if (existing == null)
            {
                existing = findExistingTeamByAlias(dto);
            }
            if (existing == null && !normalizedTeamName.isEmpty())
            {
                String translatedName = translateTeamName(normalizedTeamName);
                existing = bballTeamMapper.selectActiveTeamByKeyword(translatedName);
            }
            if (existing == null)
            {
                BballTeam team = buildTeam(dto);
                team.setCreateBy(UPDATE_USER);
                team.setCreateTime(DateUtils.getNowDate());
                bballTeamMapper.insertBballTeam(team);
                upsertTeamAliases(team.getTeamId(), dto);
                created++;
                changed.add(team.getTeamName());
                syncedTeamIdMap.put(dto.getId(), team.getTeamId());
                syncedTeamNameMap.put(normalizedTeamName, team.getTeamId());
                continue;
            }

            BballTeam team = buildTeamSnapshot(dto, existing);
            team.setTeamId(existing.getTeamId());
            team.setUpdateBy(UPDATE_USER);
            team.setUpdateTime(DateUtils.getNowDate());
            bballTeamMapper.updateTeamExternalSnapshot(team);
            upsertTeamAliases(existing.getTeamId(), dto);
            updated++;
            changed.add(existing.getTeamName());
            syncedTeamIdMap.put(dto.getId(), existing.getTeamId());
            syncedTeamNameMap.put(normalizedTeamName, existing.getTeamId());
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("created", created);
        result.put("updated", updated);
        result.put("skipped", skipped);
        result.put("changed", changed);
        return result;
    }

    public Map<String, Object> syncPlayers()
    {
        List<BalldontliePlayerDTO> players = balldontlieClient.listPlayers();
        int created = 0;
        int updated = 0;
        int skipped = 0;
        List<String> changed = new ArrayList<>();

        for (BalldontliePlayerDTO dto : players)
        {
            if (dto.getId() == null || dto.getTeam() == null || dto.getTeam().getId() == null)
            {
                skipped++;
                continue;
            }

            BballTeam team = bballTeamMapper.selectActiveTeamByExternalId(dto.getTeam().getId());
            if (team == null)
            {
                team = findExistingTeamByAlias(dto.getTeam());
            }
            if (team == null)
            {
                skipped++;
                continue;
            }

            BballPlayer existing = bballPlayerMapper.selectActivePlayerByExternalId(dto.getId());
            if (existing == null)
            {
                existing = findExistingPlayerByAlias(dto, team.getTeamId());
            }
            if (existing == null && hasText(dto.getJerseyNumber()))
            {
                existing = bballPlayerMapper.selectActivePlayerByTeamAndJersey(team.getTeamId(), dto.getJerseyNumber().trim());
            }
            if (existing == null)
            {
                existing = bballPlayerMapper.selectActivePlayerByNameAndTeam(team.getTeamId(), resolveCanonicalPlayerName(dto));
            }

            BballPlayer player = buildPlayerSnapshot(dto, team.getTeamId(), team.getTeamName(), existing);
            if (existing == null)
            {
                player.setCreateBy(UPDATE_USER);
                player.setCreateTime(DateUtils.getNowDate());
                bballPlayerMapper.insertBballPlayer(player);
                upsertPlayerAliases(player.getPlayerId(), dto);
                created++;
                changed.add(player.getPlayerName() + " -> " + player.getTeamName());
                continue;
            }

            player.setPlayerId(existing.getPlayerId());
            player.setUpdateBy(UPDATE_USER);
            player.setUpdateTime(DateUtils.getNowDate());
            bballPlayerMapper.updatePlayerExternalSnapshot(player);
            upsertPlayerAliases(existing.getPlayerId(), dto);
            updated++;
            changed.add(player.getPlayerName() + " -> " + player.getTeamName());
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("created", created);
        result.put("updated", updated);
        result.put("skipped", skipped);
        result.put("changed", changed);
        return result;
    }

    public Map<String, Object> syncAll()
    {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("teams", syncTeams());
        result.put("players", syncPlayers());
        return result;
    }

    private BballTeam buildTeam(BalldontlieTeamDTO dto)
    {
        BballTeam team = new BballTeam();
        team.setExternalTeamId(dto.getId());
        team.setTeamName(resolveCanonicalTeamName(dto));
        team.setHomeVenue(dto.getCity());
        team.setDescription(buildTeamDescription(dto));
        team.setTeamColor("");
        team.setTeamLogo("");
        team.setStatus("0");
        team.setDataSource(balldontlieClient.getDataSource());
        team.setLastSyncTime(DateUtils.getNowDate());
        return team;
    }

    private BballTeam buildTeamSnapshot(BalldontlieTeamDTO dto, BballTeam existing)
    {
        BballTeam team = new BballTeam();
        team.setExternalTeamId(dto.getId());
        team.setTeamName(existing.getTeamName());
        team.setHomeVenue(dto.getCity());
        team.setDescription(buildTeamDescription(dto));
        team.setTeamColor(existing.getTeamColor());
        team.setTeamLogo(existing.getTeamLogo());
        team.setStatus(resolveExistingStatus(existing.getStatus()));
        team.setDataSource(balldontlieClient.getDataSource());
        team.setLastSyncTime(DateUtils.getNowDate());
        return team;
    }

    private BballPlayer buildPlayerSnapshot(BalldontliePlayerDTO dto, Long teamId, String teamName, BballPlayer existing)
    {
        BballPlayer player = new BballPlayer();
        player.setExternalPlayerId(dto.getId());
        player.setPlayerName(existing != null && normalizeText(existing.getPlayerName()).length() > 0
            ? existing.getPlayerName() : resolveCanonicalPlayerName(dto));
        player.setTeamId(teamId);
        player.setTeamName(teamName);
        player.setJerseyNumber(dto.getJerseyNumber());
        player.setPosition(dto.getPosition());
        player.setHeight(parseDecimal(dto.getHeight()));
        player.setWeight(parseDecimal(dto.getWeight()));
        player.setAvatarUrl(existing != null ? existing.getAvatarUrl() : "");
        player.setStatus(existing != null ? resolveExistingStatus(existing.getStatus()) : "0");
        player.setDataSource(balldontlieClient.getDataSource());
        player.setLastSyncTime(DateUtils.getNowDate());
        return player;
    }

    private String buildPlayerName(BalldontliePlayerDTO dto)
    {
        String firstName = dto.getFirstName() == null ? "" : dto.getFirstName().trim();
        String lastName = dto.getLastName() == null ? "" : dto.getLastName().trim();
        return (firstName + " " + lastName).trim();
    }

    private String buildTeamDescription(BalldontlieTeamDTO dto)
    {
        String conference = dto.getConference() == null ? "" : dto.getConference().trim();
        String division = dto.getDivision() == null ? "" : dto.getDivision().trim();
        String city = dto.getCity() == null ? "" : dto.getCity().trim();
        return (city + " " + conference + " / " + division).trim();
    }

    private BigDecimal parseDecimal(String raw)
    {
        if (raw == null || raw.trim().isEmpty())
        {
            return null;
        }
        try
        {
            return new BigDecimal(raw.trim());
        }
        catch (Exception e)
        {
            return null;
        }
    }

    private BballTeam findExistingTeamByAlias(BalldontlieTeamDTO dto)
    {
        for (String alias : buildTeamAliases(dto))
        {
            if (alias.isEmpty())
            {
                continue;
            }
            BballTeam team = bballTeamMapper.selectActiveTeamByAlias(alias);
            if (team != null)
            {
                return team;
            }
        }
        return null;
    }

    private BballPlayer findExistingPlayerByAlias(BalldontliePlayerDTO dto, Long teamId)
    {
        for (String alias : buildPlayerAliases(dto))
        {
            if (alias.isEmpty())
            {
                continue;
            }
            BballPlayer player = bballPlayerMapper.selectActivePlayerByAliasAndTeam(teamId, alias);
            if (player != null)
            {
                return player;
            }
        }
        return null;
    }

    private void upsertTeamAliases(Long teamId, BalldontlieTeamDTO dto)
    {
        if (teamId == null)
        {
            return;
        }
        for (String alias : buildTeamAliases(dto))
        {
            if (!alias.isEmpty())
            {
                bballTeamMapper.insertIgnoreTeamAlias(teamId, alias, ALIAS_TYPE_EXTERNAL, UPDATE_USER);
            }
        }
    }

    private void upsertPlayerAliases(Long playerId, BalldontliePlayerDTO dto)
    {
        if (playerId == null)
        {
            return;
        }
        for (String alias : buildPlayerAliases(dto))
        {
            if (!alias.isEmpty())
            {
                bballPlayerMapper.insertIgnorePlayerAlias(playerId, alias, ALIAS_TYPE_EXTERNAL, UPDATE_USER);
            }
        }
    }

    private List<String> buildTeamAliases(BalldontlieTeamDTO dto)
    {
        Set<String> aliases = new LinkedHashSet<>();
        aliases.add(normalizeText(dto.getFullName()));
        aliases.add(normalizeText(dto.getName()));
        aliases.add(normalizeText(dto.getAbbreviation()));
        aliases.add(translateTeamName(dto.getFullName()));
        aliases.add(translateTeamName(dto.getName()));
        return new ArrayList<>(aliases);
    }

    private List<String> buildPlayerAliases(BalldontliePlayerDTO dto)
    {
        Set<String> aliases = new LinkedHashSet<>();
        aliases.add(normalizeText(buildPlayerName(dto)));
        aliases.add(resolveCanonicalPlayerName(dto));
        return new ArrayList<>(aliases);
    }

    private String resolveCanonicalTeamName(BalldontlieTeamDTO dto)
    {
        String fullName = normalizeText(dto.getFullName());
        if (!fullName.isEmpty())
        {
            return translateTeamName(fullName);
        }
        return translateTeamName(dto.getName());
    }

    private String translateTeamName(String raw)
    {
        String normalized = normalizeText(raw);
        if (normalized.isEmpty())
        {
            return normalized;
        }
        String translated = TEAM_NAME_TRANSLATION.get(normalized);
        return translated != null ? translated : normalized;
    }

    private String resolveCanonicalPlayerName(BalldontliePlayerDTO dto)
    {
        String englishName = normalizeText(buildPlayerName(dto));
        if (englishName.isEmpty())
        {
            return englishName;
        }
        String translated = PLAYER_NAME_TRANSLATION.get(englishName);
        return translated != null ? translated : englishName;
    }

    private String normalizeText(String raw)
    {
        return raw == null ? "" : raw.trim();
    }

    private boolean hasText(String raw)
    {
        return raw != null && !raw.trim().isEmpty();
    }

    private String resolveExistingStatus(String status)
    {
        return hasText(status) ? status : "0";
    }

    private static Map<String, String> buildTeamNameTranslation()
    {
        Map<String, String> translation = new LinkedHashMap<>();
        translation.put("Atlanta Hawks", "老鹰");
        translation.put("Boston Celtics", "凯尔特人");
        translation.put("Brooklyn Nets", "篮网");
        translation.put("Charlotte Hornets", "黄蜂");
        translation.put("Chicago Bulls", "公牛");
        translation.put("Cleveland Cavaliers", "骑士");
        translation.put("Dallas Mavericks", "独行侠");
        translation.put("Denver Nuggets", "掘金");
        translation.put("Detroit Pistons", "活塞");
        translation.put("Golden State Warriors", "勇士");
        translation.put("Houston Rockets", "火箭");
        translation.put("Indiana Pacers", "步行者");
        translation.put("LA Clippers", "快船");
        translation.put("Los Angeles Clippers", "快船");
        translation.put("Los Angeles Lakers", "湖人");
        translation.put("Memphis Grizzlies", "灰熊");
        translation.put("Miami Heat", "热火");
        translation.put("Milwaukee Bucks", "雄鹿");
        translation.put("Minnesota Timberwolves", "森林狼");
        translation.put("New Orleans Pelicans", "鹈鹕");
        translation.put("New York Knicks", "尼克斯");
        translation.put("Oklahoma City Thunder", "雷霆");
        translation.put("Orlando Magic", "魔术");
        translation.put("Philadelphia 76ers", "76人");
        translation.put("Phoenix Suns", "太阳");
        translation.put("Portland Trail Blazers", "开拓者");
        translation.put("Sacramento Kings", "国王");
        translation.put("San Antonio Spurs", "马刺");
        translation.put("Toronto Raptors", "猛龙");
        translation.put("Utah Jazz", "爵士");
        translation.put("Washington Wizards", "奇才");
        translation.put("Nuggets", "掘金");
        translation.put("Mavericks", "独行侠");
        translation.put("Suns", "太阳");
        translation.put("Lakers", "湖人");
        translation.put("Clippers", "快船");
        translation.put("DEN", "掘金");
        translation.put("DAL", "独行侠");
        translation.put("PHX", "太阳");
        translation.put("LAL", "湖人");
        translation.put("LAC", "快船");
        return translation;
    }

    private static Map<String, String> buildPlayerNameTranslation()
    {
        Map<String, String> translation = new LinkedHashMap<>();
        translation.put("LeBron James", "勒布朗·詹姆斯");
        translation.put("Kevin Durant", "凯文·杜兰特");
        translation.put("Luka Doncic", "卢卡·东契奇");
        translation.put("James Harden", "詹姆斯·哈登");
        translation.put("Kyrie Irving", "凯里·欧文");
        translation.put("Nikola Jokic", "尼古拉·约基奇");
        translation.put("Devin Booker", "德文·布克");
        translation.put("Kawhi Leonard", "科怀·伦纳德");
        translation.put("Stephen Curry", "斯蒂芬·库里");
        translation.put("Anthony Davis", "安东尼·戴维斯");
        translation.put("Giannis Antetokounmpo", "扬尼斯·阿德托昆博");
        translation.put("Jayson Tatum", "杰森·塔图姆");
        translation.put("Joel Embiid", "乔尔·恩比德");
        translation.put("Shai Gilgeous-Alexander", "谢伊·吉尔杰斯-亚历山大");
        translation.put("Victor Wembanyama", "维克托·文班亚马");
        return translation;
    }
}
