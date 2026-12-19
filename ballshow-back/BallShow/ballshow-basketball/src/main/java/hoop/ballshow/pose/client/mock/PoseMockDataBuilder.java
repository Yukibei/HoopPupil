package hoop.ballshow.pose.client.mock;

import com.alibaba.fastjson2.JSONObject;
import hoop.ballshow.pose.vo.EnhancedAnalyzeVO;
import hoop.ballshow.pose.vo.PoseAnalyzeVO;
import hoop.ballshow.pose.vo.PoseMatchVO;
import hoop.ballshow.pose.vo.VideoAnalyzeVO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@Component
public class PoseMockDataBuilder
{
    private static final Logger log = LoggerFactory.getLogger(PoseMockDataBuilder.class);

    public PoseAnalyzeVO buildAnalyzeResult()
    {
        log.info("[Mock] 返回动作分析结果");
        PoseAnalyzeVO vo = new PoseAnalyzeVO();
        vo.setActionType("shoot");
        vo.setActionLabel("投篮");
        vo.setActionScore(new BigDecimal("85.5"));
        vo.setCostMs(120);
        vo.setKeypoints(buildMockKeypoints());
        vo.setActionSteps(Arrays.asList("准备姿势", "屈膝蓄力", "起跳出手", "压腕跟随"));
        return vo;
    }

    public PoseMatchVO buildMatchResult()
    {
        log.info("[Mock] 返回姿态匹配结果");
        PoseMatchVO vo = new PoseMatchVO();
        vo.setActionType("shoot");
        vo.setCostMs(150);
        vo.setUserKeypoints(buildMockKeypoints());

        List<PoseMatchVO.StarMatchItem> matches = new ArrayList<>();
        String[] stars = {"Stephen Curry", "Kobe Bryant", "Ray Allen"};
        double[] sims = {0.92, 0.87, 0.83};
        String[] imgs = {"/pose/stars/curry_shoot.jpg", "/pose/stars/kobe_shoot.jpg", "/pose/stars/allen_shoot.jpg"};
        for (int i = 0; i < stars.length; i++)
        {
            PoseMatchVO.StarMatchItem item = new PoseMatchVO.StarMatchItem();
            item.setRank(i + 1);
            item.setStarName(stars[i]);
            item.setSimilarity(sims[i]);
            item.setTemplateImg(imgs[i]);
            matches.add(item);
        }
        vo.setTopMatches(matches);
        return vo;
    }

    public EnhancedAnalyzeVO buildEnhancedResult()
    {
        log.info("[Mock] 返回增强分析结果");
        EnhancedAnalyzeVO vo = new EnhancedAnalyzeVO();
        vo.setActionType("shoot");
        vo.setActionLabel("投篮");
        vo.setActionScore(new BigDecimal("85.5"));
        vo.setTechScore(new BigDecimal("82.3"));
        vo.setSafetyScore(new BigDecimal("90.0"));
        vo.setFinalScore(new BigDecimal("85.6"));
        vo.setCostMs(350);
        vo.setKeypoints(buildMockKeypoints());
        vo.setActionSteps(Arrays.asList("准备姿势", "屈膝蓄力", "起跳出手", "压腕跟随"));
        vo.setStageAnalyses(buildMockStages());
        vo.setSafetyDiagnoses(buildMockDiagnoses());
        vo.setLlmAdvice("整体动作比较完整，建议继续提升屈膝深度与出手中轴稳定性。");
        vo.setLlmModel("mock-qwen-plus");
        return vo;
    }

    public VideoAnalyzeVO buildVideoResult()
    {
        log.info("[Mock] 返回视频分析结果");
        VideoAnalyzeVO vo = new VideoAnalyzeVO();
        vo.setActionType("layup");
        vo.setActionLabel("上篮");
        vo.setActionSteps(Arrays.asList("启动切入", "收球跨步", "近筐出手", "落地保护"));
        vo.setTechScore(new BigDecimal("78.5"));
        vo.setSafetyScore(new BigDecimal("85.0"));
        vo.setFinalScore(new BigDecimal("80.9"));
        vo.setVideoDuration(5);
        vo.setTotalFrames(150);
        vo.setCostMs(1200);
        vo.setKeyFrames(buildMockVideoFrames());
        vo.setStageAnalyses(buildMockStages());
        vo.setSafetyDiagnoses(buildMockDiagnoses());
        vo.setActionCandidates(buildMockActionCandidates());
        vo.setJointEvidence(buildMockJointEvidence());
        vo.setSpeedHeatmap(buildMockSpeedHeatmap());
        vo.setPostureMetrics(buildMockPostureMetrics());
        vo.setShootingCorrection(buildMockShootingCorrection());
        vo.setLlmAdvice("这段视频更接近上篮终结，近筐出手和节奏转换比较清晰。");
        vo.setLlmModel("mock-qwen-plus");
        return vo;
    }

    private List<PoseAnalyzeVO.KeypointItem> buildMockKeypoints()
    {
        List<PoseAnalyzeVO.KeypointItem> items = new ArrayList<>();
        String[] names = {
            "nose", "left_eye", "right_eye", "left_ear", "right_ear",
            "left_shoulder", "right_shoulder", "left_elbow", "right_elbow",
            "left_wrist", "right_wrist", "left_hip", "right_hip",
            "left_knee", "right_knee", "left_ankle", "right_ankle"
        };
        double[][] coords = {
            {0.52, 0.10}, {0.50, 0.09}, {0.54, 0.09}, {0.48, 0.11}, {0.56, 0.11},
            {0.46, 0.26}, {0.58, 0.25}, {0.43, 0.39}, {0.63, 0.36},
            {0.40, 0.50}, {0.68, 0.44}, {0.47, 0.48}, {0.58, 0.49},
            {0.45, 0.67}, {0.60, 0.69}, {0.43, 0.88}, {0.62, 0.90}
        };
        for (int i = 0; i < names.length; i++)
        {
            PoseAnalyzeVO.KeypointItem item = new PoseAnalyzeVO.KeypointItem();
            item.setName(names[i]);
            item.setX(coords[i][0]);
            item.setY(coords[i][1]);
            item.setConfidence(0.95 - (i * 0.01));
            items.add(item);
        }
        return items;
    }

    private List<VideoAnalyzeVO.KeyFrameItem> buildMockVideoFrames()
    {
        List<VideoAnalyzeVO.KeyFrameItem> frames = new ArrayList<>();
        double[] timestamps = {0.3, 0.9, 1.4, 2.2, 3.1};
        String[] keypointJson = {
            "[{\"name\":\"nose\",\"x\":0.50,\"y\":0.12},{\"name\":\"right_wrist\",\"x\":0.60,\"y\":0.40},{\"name\":\"right_ankle\",\"x\":0.62,\"y\":0.90}]",
            "[{\"name\":\"nose\",\"x\":0.52,\"y\":0.11},{\"name\":\"right_wrist\",\"x\":0.64,\"y\":0.36},{\"name\":\"right_ankle\",\"x\":0.64,\"y\":0.88}]",
            "[{\"name\":\"nose\",\"x\":0.54,\"y\":0.10},{\"name\":\"right_wrist\",\"x\":0.68,\"y\":0.30},{\"name\":\"right_ankle\",\"x\":0.66,\"y\":0.86}]",
            "[{\"name\":\"nose\",\"x\":0.56,\"y\":0.09},{\"name\":\"right_wrist\",\"x\":0.72,\"y\":0.26},{\"name\":\"right_ankle\",\"x\":0.67,\"y\":0.84}]",
            "[{\"name\":\"nose\",\"x\":0.57,\"y\":0.09},{\"name\":\"right_wrist\",\"x\":0.70,\"y\":0.34},{\"name\":\"right_ankle\",\"x\":0.66,\"y\":0.87}]"
        };

        for (int i = 0; i < timestamps.length; i++)
        {
            VideoAnalyzeVO.KeyFrameItem frame = new VideoAnalyzeVO.KeyFrameItem();
            frame.setFrameIndex(i * 12);
            frame.setTimestampSec(timestamps[i]);
            frame.setKeypoints(buildMockKeypoints());
            frame.setKeypointsJson(keypointJson[i]);
            frames.add(frame);
        }
        return frames;
    }

    private List<EnhancedAnalyzeVO.StageItem> buildMockStages()
    {
        List<EnhancedAnalyzeVO.StageItem> stages = new ArrayList<>();
        String[] names = {"准备姿势", "屈膝蓄力", "近筐出手", "落地保护"};
        BigDecimal[] userScores = {bd("86"), bd("79"), bd("82"), bd("88")};
        BigDecimal[] standardScores = {bd("90"), bd("85"), bd("88"), bd("90")};
        String[] deviations = {"启动站位稳定", "蓄力深度略浅", "靠筐时机较好", "落地姿态稳定"};
        String[] suggestions = {"保持启动节奏", "适当增加膝部屈曲", "继续保持近筐终结节奏", "落地后保持重心前送"};

        for (int i = 0; i < names.length; i++)
        {
            EnhancedAnalyzeVO.StageItem item = new EnhancedAnalyzeVO.StageItem();
            item.setStageName(names[i]);
            item.setStageIndex(i + 1);
            item.setUserScore(userScores[i]);
            item.setStandardScore(standardScores[i]);
            item.setDeviation(deviations[i]);
            item.setSuggestion(suggestions[i]);
            stages.add(item);
        }
        return stages;
    }

    private List<EnhancedAnalyzeVO.DiagnosisItem> buildMockDiagnoses()
    {
        List<EnhancedAnalyzeVO.DiagnosisItem> items = new ArrayList<>();

        EnhancedAnalyzeVO.DiagnosisItem knee = new EnhancedAnalyzeVO.DiagnosisItem();
        knee.setJointName("左膝关节");
        knee.setCurrentAngle(bd("165"));
        knee.setSafeRangeMin(bd("170"));
        knee.setSafeRangeMax(bd("180"));
        knee.setRiskLevel("medium");
        knee.setInjuryType("ACL 风险");
        knee.setSuggestion("起跳时注意膝盖不要内扣，保持与脚尖同向。");
        items.add(knee);

        EnhancedAnalyzeVO.DiagnosisItem ankle = new EnhancedAnalyzeVO.DiagnosisItem();
        ankle.setJointName("右踝关节");
        ankle.setCurrentAngle(bd("95"));
        ankle.setSafeRangeMin(bd("85"));
        ankle.setSafeRangeMax(bd("100"));
        ankle.setRiskLevel("low");
        ankle.setInjuryType("踝部劳损");
        ankle.setSuggestion("踝部角度处于安全区间，继续保持。");
        items.add(ankle);

        return items;
    }

    private List<VideoAnalyzeVO.ActionCandidateItem> buildMockActionCandidates()
    {
        List<VideoAnalyzeVO.ActionCandidateItem> items = new ArrayList<>();
        items.add(candidate("layup", "上篮", "84.6", "pose+ball+rim", "近筐终结窗口 72%", "靠筐轨迹 68%"));
        items.add(candidate("shoot", "投篮", "71.4", "pose+ball+rim", "出手窗口 66%", "向筐收束 59%"));
        items.add(candidate("pass", "传球", "38.9", "pose+ball+rim", "胸前出球窗口 31%", "远离篮筐占比 18%"));
        return items;
    }

    private VideoAnalyzeVO.ActionCandidateItem candidate(
        String actionType,
        String actionLabel,
        String score,
        String source,
        String... reasons
    )
    {
        VideoAnalyzeVO.ActionCandidateItem item = new VideoAnalyzeVO.ActionCandidateItem();
        item.setActionType(actionType);
        item.setActionLabel(actionLabel);
        item.setScore(bd(score));
        item.setSource(source);
        item.setReasons(Arrays.asList(reasons));
        return item;
    }

    private VideoAnalyzeVO.JointEvidenceItem buildMockJointEvidence()
    {
        VideoAnalyzeVO.JointEvidenceItem item = new VideoAnalyzeVO.JointEvidenceItem();
        item.setDetectorEnabled(Boolean.TRUE);
        item.setPoseAction("layup");
        item.setPoseScore(bd("81.2"));
        item.setFinalAction("layup");
        item.setFinalLabel("上篮");
        item.setBallVisibleRatio(bd("0.84"));
        item.setRimVisibleRatio(bd("0.73"));
        item.setReleaseRatio(bd("0.65"));
        item.setRimApproachRatio(bd("0.68"));
        item.setFinishRatio(bd("0.59"));
        item.setSummary("已结合人、球、篮筐三类信息复核，这段视频更接近上篮终结。");
        item.setKeyNotes(Arrays.asList("球可见占比 84%", "篮筐可见占比 73%", "近筐终结窗口 59%", "靠筐轨迹 68%"));
        return item;
    }

    private VideoAnalyzeVO.SpeedHeatmapItem buildMockSpeedHeatmap()
    {
        VideoAnalyzeVO.SpeedHeatmapItem item = new VideoAnalyzeVO.SpeedHeatmapItem();
        item.setLayout("joint-overview");
        item.setAvgSpeed(bd("0.42"));
        item.setMaxSpeed(bd("0.93"));
        item.setTotalFrames(150);
        item.setNote("上肢右侧参与最活跃，出手到靠筐的衔接相对完整。");
        item.setBodyHeatmap(buildMockBodyHeatmap());
        item.setQuadrantIntensity(buildMockQuadrantIntensity());
        item.setTimeline(buildMockTimeline());
        return item;
    }

    private VideoAnalyzeVO.BodyHeatmapItem buildMockBodyHeatmap()
    {
        VideoAnalyzeVO.BodyHeatmapItem item = new VideoAnalyzeVO.BodyHeatmapItem();
        item.setRows(16);
        item.setCols(10);
        item.setPeakRegion(Arrays.asList(5, 7));
        item.setPeakLabel("上肢右侧");

        List<List<BigDecimal>> grid = new ArrayList<>();
        for (int row = 0; row < 16; row++)
        {
            List<BigDecimal> line = new ArrayList<>();
            for (int col = 0; col < 10; col++)
            {
                double value = 0.04;
                if (row >= 4 && row <= 7 && col >= 6 && col <= 8)
                {
                    value = 0.72 - ((row - 5) * 0.08) - ((col - 7) * 0.05);
                }
                else if (row >= 8 && row <= 12 && col >= 4 && col <= 6)
                {
                    value = 0.22;
                }
                line.add(bd(String.format("%.2f", Math.max(value, 0.0))));
            }
            grid.add(line);
        }
        item.setGrid(grid);
        return item;
    }

    private VideoAnalyzeVO.QuadrantIntensityItem buildMockQuadrantIntensity()
    {
        VideoAnalyzeVO.QuadrantIntensityItem item = new VideoAnalyzeVO.QuadrantIntensityItem();
        item.setUpperLeft(bd("16.5"));
        item.setUpperRight(bd("42.8"));
        item.setLowerLeft(bd("14.3"));
        item.setLowerRight(bd("26.4"));
        item.setDominant("upper_right");
        return item;
    }

    private List<VideoAnalyzeVO.TimelineCueItem> buildMockTimeline()
    {
        List<VideoAnalyzeVO.TimelineCueItem> items = new ArrayList<>();
        String[] phases = {"蓄力", "蓄力", "出手", "出手", "终结", "终结"};
        double[] energy = {0.18, 0.31, 0.56, 0.73, 0.62, 0.41};
        double[] release = {0.12, 0.24, 0.68, 0.84, 0.55, 0.21};
        double[] rim = {0.10, 0.19, 0.33, 0.58, 0.78, 0.71};
        for (int i = 0; i < phases.length; i++)
        {
            VideoAnalyzeVO.TimelineCueItem item = new VideoAnalyzeVO.TimelineCueItem();
            item.setFrameIndex(i * 20);
            item.setTimestampSec(0.35 + (i * 0.55));
            item.setPoseEnergy(bd(String.format("%.2f", energy[i])));
            item.setReleaseScore(bd(String.format("%.2f", release[i])));
            item.setRimScore(bd(String.format("%.2f", rim[i])));
            item.setControlScore(bd("0.42"));
            item.setDominantQuadrant(i < 2 ? "lower_right" : "upper_right");
            item.setPhase(phases[i]);
            item.setBallVisible(Boolean.TRUE);
            item.setRimVisible(i >= 2);
            items.add(item);
        }
        return items;
    }

    private JSONObject buildMockPostureMetrics()
    {
        JSONObject root = new JSONObject();
        root.put("overall_score", 82);

        List<JSONObject> metrics = new ArrayList<>();
        metrics.add(metric("elbow_angle", "肘部角度", 96.0, 84, "良好", "建议 80° - 110°", "肘部出手路径稳定。"));
        metrics.add(metric("knee_angle", "膝部角度", 134.0, 76, "良好", "建议 120° - 155°", "蓄力深度还可进一步释放。"));
        metrics.add(metric("center_height", "重心高度", 0.48, 79, "良好", "建议 0.40 - 0.58", "重心控制较稳定。"));
        metrics.add(metric("arm_spread", "手臂伸展", 0.31, 80, "良好", "建议 0.20 - 0.38", "持球侧伸展较完整。"));
        metrics.add(metric("trunk_tilt", "躯干稳定", 0.04, 88, "优秀", "建议 < 0.06", "躯干中轴保持较好。"));
        metrics.add(metric("symmetry", "身体对称", 0.15, 82, "良好", "建议 < 0.18", "两侧发力相对均衡。"));
        root.put("metrics", metrics);
        return root;
    }

    private JSONObject metric(
        String name,
        String label,
        double value,
        int score,
        String level,
        String reference,
        String suggestion
    )
    {
        JSONObject item = new JSONObject();
        item.put("name", name);
        item.put("label", label);
        item.put("value", value);
        item.put("score", score);
        item.put("level", level);
        item.put("reference", reference);
        item.put("suggestion", suggestion);
        return item;
    }

    private JSONObject buildMockShootingCorrection()
    {
        JSONObject root = new JSONObject();
        root.put("overall_grade", "A");
        root.put("form_score", 81);
        root.put("summary", "近筐终结的节奏比较完整，建议继续优化最后一步的重心前送。");

        List<JSONObject> items = new ArrayList<>();
        items.add(correction("video-fallback-knee", "膝部", "power", "warning", "最后一步蓄力略浅", "134.0°", "建议 120° - 155°", "最后一步收球时可再多给一点屈膝蓄力。", "原地跨步上篮收球练习 3 组，每组 10 次。"));
        items.add(correction("video-fallback-center", "重心", "balance", "info", "重心前送还可更坚决", "0.48", "建议 0.40 - 0.58", "落地前保持身体继续向前送，减少空中停顿。", "上篮后一脚落地连续推进练习 2 组，每组 8 次。"));
        items.add(correction("video-fallback-elbow", "肘部", "form", "good", "出手肘部路径稳定", "96.0°", "建议 80° - 110°", "保持当前出手中轴。", ""));
        root.put("items", items);
        return root;
    }

    private JSONObject correction(
        String ruleId,
        String joint,
        String category,
        String severity,
        String title,
        String currentValue,
        String idealRange,
        String correction,
        String drill
    )
    {
        JSONObject item = new JSONObject();
        item.put("rule_id", ruleId);
        item.put("joint", joint);
        item.put("category", category);
        item.put("severity", severity);
        item.put("title", title);
        item.put("current_value", currentValue);
        item.put("ideal_range", idealRange);
        item.put("correction", correction);
        item.put("drill", drill);
        return item;
    }

    private static BigDecimal bd(String value)
    {
        return new BigDecimal(value);
    }
}
