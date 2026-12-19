package hoop.ballshow.dashboard.client;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 调用 Python ReID 服务获取 NBA 比赛技术统计（球员得分等）
 */
@Component
public class NbaBoxScoreClient
{
    private static final Logger log = LoggerFactory.getLogger(NbaBoxScoreClient.class);

    @Value("${ballshow.reid-service-url:http://localhost:8000}")
    private String reidServiceUrl;

    private final RestTemplate restTemplate = new RestTemplate();

    /**
     * 获取比赛技术统计（上场球员及得分、篮板、助攻等）
     */
    public Map<String, Object> getBoxScore(String gameId)
    {
        if (gameId == null || gameId.trim().isEmpty())
        {
            return new HashMap<>();
        }
        try
        {
            String url = reidServiceUrl + "/nba/boxscore/" + gameId.trim();
            ResponseEntity<String> response = restTemplate.exchange(
                    url,
                    HttpMethod.GET,
                    null,
                    String.class
            );
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null)
            {
                JSONObject json = JSON.parseObject(response.getBody());
                Map<String, Object> result = new HashMap<>();
                result.put("gameId", json.getString("gameId"));
                JSONArray arr = json.getJSONArray("players");
                List<Map<String, Object>> players = new ArrayList<>();
                if (arr != null)
                {
                    for (int i = 0; i < arr.size(); i++)
                    {
                        JSONObject p = arr.getJSONObject(i);
                        Map<String, Object> player = new HashMap<>();
                        player.put("playerId", p.getString("playerId"));
                        player.put("playerName", p.getString("playerName"));
                        String nameZh = p.getString("playerNameZh");
                        player.put("playerNameZh", nameZh != null ? nameZh : p.getString("playerName"));
                        player.put("teamId", p.getIntValue("teamId"));
                        player.put("teamAbbr", p.getString("teamAbbr"));
                        player.put("min", p.getString("min"));
                        player.put("pts", p.getIntValue("pts"));
                        player.put("reb", p.getIntValue("reb"));
                        player.put("ast", p.getIntValue("ast"));
                        player.put("stl", p.getIntValue("stl"));
                        player.put("blk", p.getIntValue("blk"));
                        players.add(player);
                    }
                }
                result.put("players", players);
                return result;
            }
        }
        catch (Exception e)
        {
            log.warn("获取 NBA 技术统计失败 gameId={}: {}", gameId, e.getMessage());
        }
        return new HashMap<>();
    }
}
