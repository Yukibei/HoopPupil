package hoop.ballshow.basketball.client;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import javax.annotation.Resource;
import java.util.ArrayList;
import java.util.List;

@Component
public class BalldontlieClient
{
    private static final Logger log = LoggerFactory.getLogger(BalldontlieClient.class);
    private static final String DATA_SOURCE = "balldontlie";

    @Value("${nba.api.base-url:https://api.balldontlie.io/v1}")
    private String baseUrl;

    @Value("${nba.api.key:}")
    private String apiKey;

    @Value("${nba.api.mock:false}")
    private boolean mockMode;

    @Resource
    private RestTemplate restTemplate;

    public List<BalldontlieTeamDTO> listTeams()
    {
        if (mockMode)
        {
            return new ArrayList<>();
        }
        String body = exchangeGet(baseUrl + "/teams");
        JSONArray data = JSON.parseObject(body).getJSONArray("data");
        List<BalldontlieTeamDTO> teams = new ArrayList<>();
        for (int i = 0; i < data.size(); i++)
        {
            JSONObject item = data.getJSONObject(i);
            BalldontlieTeamDTO team = new BalldontlieTeamDTO();
            team.setId(item.getLong("id"));
            team.setAbbreviation(item.getString("abbreviation"));
            team.setCity(item.getString("city"));
            team.setConference(item.getString("conference"));
            team.setDivision(item.getString("division"));
            team.setName(item.getString("name"));
            team.setFullName(item.getString("full_name"));
            teams.add(team);
        }
        return teams;
    }

    public List<BalldontliePlayerDTO> listPlayers()
    {
        List<BalldontliePlayerDTO> players = new ArrayList<>();
        if (mockMode)
        {
            return players;
        }

        int cursor = 0;
        while (true)
        {
            String url = baseUrl + "/players?per_page=100" + (cursor > 0 ? "&cursor=" + cursor : "");
            String body = exchangeGet(url);
            JSONObject json = JSON.parseObject(body);
            JSONArray data = json.getJSONArray("data");
            for (int i = 0; i < data.size(); i++)
            {
                JSONObject item = data.getJSONObject(i);
                BalldontliePlayerDTO player = new BalldontliePlayerDTO();
                player.setId(item.getLong("id"));
                player.setFirstName(item.getString("first_name"));
                player.setLastName(item.getString("last_name"));
                player.setPosition(item.getString("position"));
                player.setHeight(item.getString("height"));
                player.setWeight(item.getString("weight"));
                player.setJerseyNumber(item.getString("jersey_number"));
                JSONObject teamJson = item.getJSONObject("team");
                if (teamJson != null)
                {
                    BalldontlieTeamDTO team = new BalldontlieTeamDTO();
                    team.setId(teamJson.getLong("id"));
                    team.setAbbreviation(teamJson.getString("abbreviation"));
                    team.setCity(teamJson.getString("city"));
                    team.setConference(teamJson.getString("conference"));
                    team.setDivision(teamJson.getString("division"));
                    team.setName(teamJson.getString("name"));
                    team.setFullName(teamJson.getString("full_name"));
                    player.setTeam(team);
                }
                players.add(player);
            }

            JSONObject meta = json.getJSONObject("meta");
            if (meta == null || meta.getIntValue("next_cursor") <= 0)
            {
                break;
            }
            cursor = meta.getIntValue("next_cursor");
        }
        return players;
    }

    public String getDataSource()
    {
        return DATA_SOURCE;
    }

    private String exchangeGet(String url)
    {
        try
        {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            if (apiKey != null && !apiKey.trim().isEmpty())
            {
                headers.set("Authorization", apiKey.trim());
            }
            HttpEntity<Void> request = new HttpEntity<>(headers);
            ResponseEntity<String> response = restTemplate.exchange(url, HttpMethod.GET, request, String.class);
            return response.getBody();
        }
        catch (Exception e)
        {
            log.error("balldontlie 请求失败 url={}", url, e);
            throw new RuntimeException("balldontlie 请求失败: " + e.getMessage(), e);
        }
    }

    public static class BalldontlieTeamDTO
    {
        private Long id;
        private String abbreviation;
        private String city;
        private String conference;
        private String division;
        private String name;
        private String fullName;

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getAbbreviation() { return abbreviation; }
        public void setAbbreviation(String abbreviation) { this.abbreviation = abbreviation; }
        public String getCity() { return city; }
        public void setCity(String city) { this.city = city; }
        public String getConference() { return conference; }
        public void setConference(String conference) { this.conference = conference; }
        public String getDivision() { return division; }
        public void setDivision(String division) { this.division = division; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
    }

    public static class BalldontliePlayerDTO
    {
        private Long id;
        private String firstName;
        private String lastName;
        private String position;
        private String height;
        private String weight;
        private String jerseyNumber;
        private BalldontlieTeamDTO team;

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getFirstName() { return firstName; }
        public void setFirstName(String firstName) { this.firstName = firstName; }
        public String getLastName() { return lastName; }
        public void setLastName(String lastName) { this.lastName = lastName; }
        public String getPosition() { return position; }
        public void setPosition(String position) { this.position = position; }
        public String getHeight() { return height; }
        public void setHeight(String height) { this.height = height; }
        public String getWeight() { return weight; }
        public void setWeight(String weight) { this.weight = weight; }
        public String getJerseyNumber() { return jerseyNumber; }
        public void setJerseyNumber(String jerseyNumber) { this.jerseyNumber = jerseyNumber; }
        public BalldontlieTeamDTO getTeam() { return team; }
        public void setTeam(BalldontlieTeamDTO team) { this.team = team; }
    }
}
