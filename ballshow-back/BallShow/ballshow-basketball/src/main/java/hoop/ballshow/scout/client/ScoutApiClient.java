package hoop.ballshow.scout.client;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import hoop.ballshow.scout.vo.NbaStarVO;
import hoop.ballshow.scout.vo.ScoutReportVO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

import javax.annotation.Resource;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * 球探匹配算法API客户端
 * 调用Python FastAPI服务的 /scout/* 端点
 *
 * @author ballshow
 * @date 2026-03-15
 */
@Component
public class ScoutApiClient
{
    private static final Logger log = LoggerFactory.getLogger(ScoutApiClient.class);

    @Value("${reid.api.url:http://localhost:8000/reid/query}")
    private String reidApiUrl;

    @Value("${reid.api.mock:true}")
    private boolean mockMode;

    @Resource(name = "scoutRestTemplate")
    private RestTemplate restTemplate;

    /**
     * 提交球探匹配 POST /scout/match
     */
    public ScoutReportVO submitMatch(byte[] imageBytes)
    {
        if (mockMode)
        {
            return buildMockReport();
        }

        String url = extractBaseUrl() + "/scout/match";
        try
        {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("file", new ByteArrayResource(imageBytes) {
                @Override public String getFilename() { return "upload.jpg"; }
            });

            HttpEntity<MultiValueMap<String, Object>> req = new HttpEntity<>(body, headers);
            ResponseEntity<String> resp = restTemplate.exchange(url, HttpMethod.POST, req, String.class);

            if (!resp.getStatusCode().is2xxSuccessful())
            {
                throw new RuntimeException("球探服务返回异常: " + resp.getStatusCode());
            }
            return parseReportResponse(resp.getBody());
        }
        catch (Exception e)
        {
            log.error("球探匹配API调用失败: {}", e.getMessage(), e);
            throw new RuntimeException("球探匹配服务调用失败: " + e.getMessage());
        }
    }

    /**
     * 获取球星列表 GET /scout/stars
     */
    public List<NbaStarVO> listStars()
    {
        if (mockMode)
        {
            return buildMockStars();
        }

        String url = extractBaseUrl() + "/scout/stars";
        try
        {
            ResponseEntity<String> resp = restTemplate.getForEntity(url, String.class);
            JSONArray arr = JSON.parseArray(resp.getBody());
            List<NbaStarVO> list = new ArrayList<>();
            for (int i = 0; i < arr.size(); i++)
            {
                list.add(arr.getObject(i, NbaStarVO.class));
            }
            return list;
        }
        catch (Exception e)
        {
            log.error("获取球星列表失败: {}", e.getMessage(), e);
            throw new RuntimeException("获取球星列表失败: " + e.getMessage());
        }
    }

    // ========== 响应解析 ==========

    private ScoutReportVO parseReportResponse(String body)
    {
        JSONObject json = JSON.parseObject(body);
        ScoutReportVO vo = new ScoutReportVO();
        vo.setBodyScore(json.getBigDecimal("body_score"));
        vo.setTechScore(json.getBigDecimal("tech_score"));
        vo.setStyleScore(json.getBigDecimal("style_score"));
        vo.setCourtScore(json.getBigDecimal("court_score"));
        vo.setFinalScore(json.getBigDecimal("final_score"));
        vo.setEstHeightCm(json.getBigDecimal("est_height_cm"));
        vo.setEstWingspanCm(json.getBigDecimal("est_wingspan_cm"));
        vo.setBodyType(json.getString("body_type"));
        vo.setLlmEvaluation(json.getString("llm_evaluation"));
        vo.setLlmModel(json.getString("llm_model"));
        vo.setCostMs(json.getInteger("cost_ms"));

        JSONArray tagsArr = json.getJSONArray("style_tags");
        if (tagsArr != null) vo.setStyleTags(tagsArr.toJavaList(String.class));
        JSONArray abilityArr = json.getJSONArray("ability_tags");
        if (abilityArr != null) vo.setAbilityTags(abilityArr.toJavaList(String.class));

        JSONArray starsArr = json.getJSONArray("top_stars");
        if (starsArr != null)
        {
            List<ScoutReportVO.StarMatchItem> stars = new ArrayList<>();
            for (int i = 0; i < starsArr.size(); i++)
            {
                JSONObject s = starsArr.getJSONObject(i);
                ScoutReportVO.StarMatchItem item = new ScoutReportVO.StarMatchItem();
                item.setRank(s.getInteger("rank"));
                item.setStarName(s.getString("star_name"));
                item.setStarNameZh(s.getString("star_name_zh"));
                item.setPosition(s.getString("position"));
                item.setTeam(s.getString("team"));
                item.setOverallSimilarity(s.getBigDecimal("overall_similarity"));
                item.setAvatarUrl(s.getString("avatar_url"));
                stars.add(item);
            }
            vo.setTopStars(stars);
        }
        return vo;
    }

    private String extractBaseUrl()
    {
        if (reidApiUrl == null) return "http://localhost:8000";
        int idx = reidApiUrl.indexOf("/reid");
        return idx > 0 ? reidApiUrl.substring(0, idx) : reidApiUrl;
    }

    // ========== Mock 数据 ==========

    private ScoutReportVO buildMockReport()
    {
        log.info("[Mock模式] 返回模拟球探匹配报告");
        ScoutReportVO vo = new ScoutReportVO();
        vo.setBodyScore(bd("78.5"));
        vo.setTechScore(bd("82.0"));
        vo.setStyleScore(bd("85.0"));
        vo.setCourtScore(bd("80.0"));
        vo.setFinalScore(bd("81.4"));
        vo.setEstHeightCm(bd("188"));
        vo.setEstWingspanCm(bd("196"));
        vo.setBodyType("athletic");
        vo.setCostMs(800);
        vo.setStyleTags(Arrays.asList("速度型", "突破手", "外线射手"));
        vo.setAbilityTags(Arrays.asList("急停跳投", "突破分球", "快攻反击", "防守积极"));

        List<ScoutReportVO.StarMatchItem> stars = new ArrayList<>();
        String[][] data = {
            {"1", "Stephen Curry", "斯蒂芬-库里", "PG", "Golden State Warriors", "0.89",
                "https://cdn.nba.com/headshots/nba/latest/1040x760/201939.png"},
            {"2", "Damian Lillard", "达米安-利拉德", "PG", "Milwaukee Bucks", "0.84",
                "https://cdn.nba.com/headshots/nba/latest/1040x760/203081.png"},
            {"3", "Devin Booker", "德文-布克", "SG", "Phoenix Suns", "0.81",
                "https://cdn.nba.com/headshots/nba/latest/1040x760/1626164.png"}
        };
        for (String[] d : data)
        {
            ScoutReportVO.StarMatchItem item = new ScoutReportVO.StarMatchItem();
            item.setRank(Integer.parseInt(d[0]));
            item.setStarName(d[1]);
            item.setStarNameZh(d[2]);
            item.setPosition(d[3]);
            item.setTeam(d[4]);
            item.setOverallSimilarity(bd(d[5]));
            item.setAvatarUrl(d[6]);

            List<ScoutReportVO.DimensionMatchItem> dims = new ArrayList<>();
            String[][] dimData = {
                {"身体素质", "0.75", "0.25", "身高臂展比例相似"},
                {"技术能力", "0.85", "0.30", "投篮手型相似度高"},
                {"球风特征", "0.90", "0.25", "打法风格高度匹配"},
                {"场上表现", "0.82", "0.20", "攻防转换速度接近"}
            };
            for (String[] dd : dimData)
            {
                ScoutReportVO.DimensionMatchItem dim = new ScoutReportVO.DimensionMatchItem();
                dim.setDimension(dd[0]);
                dim.setScore(bd(dd[1]));
                dim.setWeight(bd(dd[2]));
                dim.setDetails(dd[3]);
                dims.add(dim);
            }
            item.setDimensionMatches(dims);
            stars.add(item);
        }
        vo.setTopStars(stars);

        vo.setLlmEvaluation("该用户展现出出色的后卫素质，速度和敏捷性突出，投篮手感稳定。" +
                "整体球风偏向外线型控球后卫，擅长利用速度创造进攻机会。" +
                "与库里的相似度最高，主要体现在投篮弧度和出手速度方面。" +
                "建议加强低位背身技术和体能分配能力。");
        vo.setLlmModel("mock-qwen-plus");
        return vo;
    }

    private List<NbaStarVO> buildMockStars()
    {
        log.info("[Mock模式] 返回模拟球星列表");
        List<NbaStarVO> list = new ArrayList<>();
        String[][] data = {
            {"1", "Stephen Curry", "斯蒂芬-库里", "PG", "Golden State Warriors"},
            {"2", "LeBron James", "勒布朗-詹姆斯", "SF", "Los Angeles Lakers"},
            {"3", "Kevin Durant", "凯文-杜兰特", "SF", "Houston Rockets"}
        };
        BigDecimal[][] stats = {
            {bd("191"), bd("86"), bd("192"), bd("26.4"), bd("4.5"), bd("6.1")},
            {bd("206"), bd("113"), bd("214"), bd("25.7"), bd("7.3"), bd("8.3")},
            {bd("208"), bd("109"), bd("223"), bd("27.1"), bd("6.6"), bd("5.2")}
        };
        for (int i = 0; i < data.length; i++)
        {
            NbaStarVO star = new NbaStarVO();
            star.setStarId(Long.parseLong(data[i][0]));
            star.setPlayerName(data[i][1]);
            star.setPlayerNameZh(data[i][2]);
            star.setPosition(data[i][3]);
            star.setTeam(data[i][4]);
            star.setHeightCm(stats[i][0]);
            star.setWeightKg(stats[i][1]);
            star.setWingspanCm(stats[i][2]);
            star.setPpg(stats[i][3]);
            star.setRpg(stats[i][4]);
            star.setApg(stats[i][5]);
            star.setStyleTags(Arrays.asList("投射", "控球", "领袖"));
            list.add(star);
        }
        return list;
    }

    private static BigDecimal bd(String v) { return new BigDecimal(v); }
}
