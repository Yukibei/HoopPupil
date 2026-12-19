package hoop.ballshow.pose.client.parser;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import hoop.ballshow.pose.vo.EnhancedAnalyzeVO;
import hoop.ballshow.pose.vo.PoseAnalyzeVO;
import hoop.ballshow.pose.vo.PoseMatchVO;
import hoop.ballshow.pose.vo.VideoAnalyzeVO;
import hoop.ballshow.pose.vo.PoseShootingProfileVO;
import hoop.ballshow.pose.vo.PoseShootingAnalyzeVO;
import hoop.ballshow.pose.vo.PoseDynamicsVO;

import java.util.ArrayList;
import java.util.List;

public class PoseApiResponseParser
{
    public PoseAnalyzeVO parseAnalyzeResponse(String responseBody)
    {
        JSONObject json = JSON.parseObject(responseBody);
        PoseAnalyzeVO vo = new PoseAnalyzeVO();
        vo.setActionType(json.getString("action_type"));
        vo.setActionLabel(json.getString("action_label"));
        vo.setActionScore(json.getBigDecimal("action_score"));
        vo.setCostMs(json.getInteger("cost_ms"));
        vo.setKeypoints(parseKeypointsArray(json.getJSONArray("keypoints")));

        JSONArray stepsArray = json.getJSONArray("action_steps");
        if (stepsArray != null)
        {
            vo.setActionSteps(stepsArray.toJavaList(String.class));
        }
        return vo;
    }

    public PoseMatchVO parseMatchResponse(String responseBody, TemplateImageResolver templateImageResolver)
    {
        JSONObject json = JSON.parseObject(responseBody);
        PoseMatchVO vo = new PoseMatchVO();
        vo.setActionType(json.getString("action_type"));
        vo.setCostMs(json.getInteger("cost_ms"));
        vo.setUserKeypoints(parseKeypointsArray(json.getJSONArray("user_keypoints")));

        JSONArray matchArray = json.getJSONArray("top_matches");
        if (matchArray != null)
        {
            List<PoseMatchVO.StarMatchItem> matches = new ArrayList<>();
            for (int i = 0; i < matchArray.size(); i++)
            {
                JSONObject match = matchArray.getJSONObject(i);
                PoseMatchVO.StarMatchItem item = new PoseMatchVO.StarMatchItem();
                item.setRank(match.getInteger("rank"));
                item.setStarName(match.getString("star_name"));
                item.setSimilarity(parseSimilarity(match));
                item.setTemplateImg(
                    templateImageResolver.resolve(
                        match.getString("template_img"),
                        item.getStarName(),
                        vo.getActionType()
                    )
                );
                matches.add(item);
            }
            vo.setTopMatches(matches);
        }
        return vo;
    }

    public EnhancedAnalyzeVO parseEnhancedResponse(String responseBody)
    {
        JSONObject json = JSON.parseObject(responseBody);
        EnhancedAnalyzeVO vo = new EnhancedAnalyzeVO();
        vo.setActionType(json.getString("action_type"));
        vo.setActionLabel(json.getString("action_label"));
        vo.setActionScore(json.getBigDecimal("action_score"));
        vo.setTechScore(json.getBigDecimal("tech_score"));
        vo.setSafetyScore(json.getBigDecimal("safety_score"));
        vo.setFinalScore(json.getBigDecimal("final_score"));
        vo.setCostMs(json.getInteger("cost_ms"));
        vo.setKeypoints(parseKeypointsArray(json.getJSONArray("keypoints")));
        vo.setLlmAdvice(json.getString("llm_advice"));
        vo.setLlmModel(json.getString("llm_model"));

        JSONArray stepsArray = json.getJSONArray("action_steps");
        if (stepsArray != null)
        {
            vo.setActionSteps(stepsArray.toJavaList(String.class));
        }
        vo.setStageAnalyses(parseStages(json.getJSONArray("stage_analyses")));
        vo.setSafetyDiagnoses(parseDiagnoses(json.getJSONArray("safety_diagnoses")));
        return vo;
    }

    public VideoAnalyzeVO parseVideoResponse(String responseBody)
    {
        JSONObject json = JSON.parseObject(responseBody);
        VideoAnalyzeVO vo = new VideoAnalyzeVO();
        vo.setActionType(json.getString("action_type"));
        vo.setActionLabel(json.getString("action_label"));
        JSONArray stepsArray = json.getJSONArray("action_steps");
        if (stepsArray != null)
        {
            vo.setActionSteps(stepsArray.toJavaList(String.class));
        }
        vo.setTechScore(json.getBigDecimal("tech_score"));
        vo.setSafetyScore(json.getBigDecimal("safety_score"));
        vo.setFinalScore(json.getBigDecimal("final_score"));
        vo.setVideoDuration(json.getInteger("video_duration"));
        vo.setTotalFrames(json.getInteger("total_frames"));
        vo.setCostMs(json.getInteger("cost_ms"));
        vo.setPostureMetrics(json.getJSONObject("posture_metrics"));
        vo.setShootingCorrection(json.getJSONObject("shooting_correction"));
        vo.setLlmAdvice(json.getString("llm_advice"));
        vo.setLlmModel(json.getString("llm_model"));
        vo.setKeyFrames(parseKeyFrames(json.getJSONArray("key_frames")));
        vo.setStageAnalyses(parseStages(json.getJSONArray("stage_analyses")));
        vo.setSafetyDiagnoses(parseDiagnoses(json.getJSONArray("safety_diagnoses")));
        vo.setActionCandidates(parseActionCandidates(json.getJSONArray("action_candidates")));
        vo.setJointEvidence(parseJointEvidence(json.getJSONObject("joint_evidence")));
        vo.setSpeedHeatmap(parseSpeedHeatmap(json.getJSONObject("speed_heatmap")));
        vo.setAdvancedFeatures(json.getJSONObject("advanced_features"));
        vo.setSourceFileName(json.getString("source_file_name"));
        return vo;
    }

    private List<VideoAnalyzeVO.KeyFrameItem> parseKeyFrames(JSONArray framesArray)
    {
        List<VideoAnalyzeVO.KeyFrameItem> frames = new ArrayList<>();
        if (framesArray == null)
        {
            return frames;
        }

        for (int i = 0; i < framesArray.size(); i++)
        {
            JSONObject frameJson = framesArray.getJSONObject(i);
            VideoAnalyzeVO.KeyFrameItem frame = new VideoAnalyzeVO.KeyFrameItem();
            frame.setFrameIndex(frameJson.getInteger("frame_index"));
            frame.setTimestampSec(frameJson.getDouble("timestamp_sec"));

            Object keypointsObj = frameJson.get("keypoints");
            JSONArray keypointsArray = keypointsObj instanceof JSONArray
                ? (JSONArray) keypointsObj
                : (keypointsObj == null ? null : JSON.parseArray(JSON.toJSONString(keypointsObj)));
            frame.setKeypoints(parseKeypointsArray(keypointsArray));

            String keypointsJson = frameJson.getString("keypoints_json");
            if ((keypointsJson == null || keypointsJson.isEmpty()) && keypointsObj != null)
            {
                keypointsJson = JSON.toJSONString(keypointsObj);
            }
            frame.setKeypointsJson(keypointsJson);
            frames.add(frame);
        }
        return frames;
    }

    private List<VideoAnalyzeVO.ActionCandidateItem> parseActionCandidates(JSONArray array)
    {
        List<VideoAnalyzeVO.ActionCandidateItem> items = new ArrayList<>();
        if (array == null)
        {
            return items;
        }

        for (int i = 0; i < array.size(); i++)
        {
            JSONObject json = array.getJSONObject(i);
            VideoAnalyzeVO.ActionCandidateItem item = new VideoAnalyzeVO.ActionCandidateItem();
            item.setActionType(json.getString("action_type"));
            item.setActionLabel(json.getString("action_label"));
            item.setScore(json.getBigDecimal("score"));
            item.setSource(json.getString("source"));
            JSONArray reasons = json.getJSONArray("reasons");
            if (reasons != null)
            {
                item.setReasons(reasons.toJavaList(String.class));
            }
            items.add(item);
        }
        return items;
    }

    private VideoAnalyzeVO.JointEvidenceItem parseJointEvidence(JSONObject json)
    {
        if (json == null)
        {
            return null;
        }

        VideoAnalyzeVO.JointEvidenceItem item = new VideoAnalyzeVO.JointEvidenceItem();
        item.setDetectorEnabled(json.getBoolean("detector_enabled"));
        item.setPoseAction(json.getString("pose_action"));
        item.setPoseScore(json.getBigDecimal("pose_score"));
        item.setFinalAction(json.getString("final_action"));
        item.setFinalLabel(json.getString("final_label"));
        item.setBallVisibleRatio(json.getBigDecimal("ball_visible_ratio"));
        item.setRimVisibleRatio(json.getBigDecimal("rim_visible_ratio"));
        item.setReleaseRatio(json.getBigDecimal("release_ratio"));
        item.setRimApproachRatio(json.getBigDecimal("rim_approach_ratio"));
        item.setFinishRatio(json.getBigDecimal("finish_ratio"));
        item.setSummary(json.getString("summary"));
        JSONArray notes = json.getJSONArray("key_notes");
        if (notes != null)
        {
            item.setKeyNotes(notes.toJavaList(String.class));
        }
        return item;
    }

    private VideoAnalyzeVO.SpeedHeatmapItem parseSpeedHeatmap(JSONObject json)
    {
        if (json == null)
        {
            return null;
        }

        VideoAnalyzeVO.SpeedHeatmapItem item = new VideoAnalyzeVO.SpeedHeatmapItem();
        item.setLayout(json.getString("layout"));
        item.setAvgSpeed(json.getBigDecimal("avg_speed"));
        item.setMaxSpeed(json.getBigDecimal("max_speed"));
        item.setTotalFrames(json.getInteger("total_frames"));
        item.setNote(json.getString("note"));
        item.setBodyHeatmap(parseBodyHeatmap(json.getJSONObject("body_heatmap")));
        item.setQuadrantIntensity(parseQuadrantIntensity(json.getJSONObject("quadrant_intensity")));
        item.setTimeline(parseTimeline(json.getJSONArray("timeline")));
        return item;
    }

    private VideoAnalyzeVO.BodyHeatmapItem parseBodyHeatmap(JSONObject json)
    {
        if (json == null)
        {
            return null;
        }

        VideoAnalyzeVO.BodyHeatmapItem item = new VideoAnalyzeVO.BodyHeatmapItem();
        item.setRows(json.getInteger("rows"));
        item.setCols(json.getInteger("cols"));
        item.setPeakLabel(json.getString("peak_label"));

        JSONArray peakRegion = json.getJSONArray("peak_region");
        if (peakRegion != null)
        {
            item.setPeakRegion(peakRegion.toJavaList(Integer.class));
        }

        JSONArray grid = json.getJSONArray("grid");
        if (grid != null)
        {
            List<List<java.math.BigDecimal>> rows = new ArrayList<>();
            for (int i = 0; i < grid.size(); i++)
            {
                JSONArray row = grid.getJSONArray(i);
                rows.add(row == null ? new ArrayList<>() : row.toJavaList(java.math.BigDecimal.class));
            }
            item.setGrid(rows);
        }
        return item;
    }

    private VideoAnalyzeVO.QuadrantIntensityItem parseQuadrantIntensity(JSONObject json)
    {
        if (json == null)
        {
            return null;
        }

        VideoAnalyzeVO.QuadrantIntensityItem item = new VideoAnalyzeVO.QuadrantIntensityItem();
        item.setUpperLeft(json.getBigDecimal("upper_left"));
        item.setUpperRight(json.getBigDecimal("upper_right"));
        item.setLowerLeft(json.getBigDecimal("lower_left"));
        item.setLowerRight(json.getBigDecimal("lower_right"));
        item.setDominant(json.getString("dominant"));
        return item;
    }

    private List<VideoAnalyzeVO.TimelineCueItem> parseTimeline(JSONArray array)
    {
        List<VideoAnalyzeVO.TimelineCueItem> items = new ArrayList<>();
        if (array == null)
        {
            return items;
        }

        for (int i = 0; i < array.size(); i++)
        {
            JSONObject json = array.getJSONObject(i);
            VideoAnalyzeVO.TimelineCueItem item = new VideoAnalyzeVO.TimelineCueItem();
            item.setFrameIndex(json.getInteger("frame_index"));
            item.setTimestampSec(json.getDouble("timestamp_sec"));
            item.setPoseEnergy(json.getBigDecimal("pose_energy"));
            item.setReleaseScore(json.getBigDecimal("release_score"));
            item.setRimScore(json.getBigDecimal("rim_score"));
            item.setControlScore(json.getBigDecimal("control_score"));
            item.setDominantQuadrant(json.getString("dominant_quadrant"));
            item.setPhase(json.getString("phase"));
            item.setBallVisible(json.getBoolean("ball_visible"));
            item.setRimVisible(json.getBoolean("rim_visible"));
            items.add(item);
        }
        return items;
    }

    public PoseDynamicsVO parseDynamicsResponse(String responseBody)
    {
        return JSON.parseObject(responseBody, PoseDynamicsVO.class);
    }

    public PoseShootingAnalyzeVO parseShootingAnalyzeResponse(String responseBody)
    {
        return JSON.parseObject(responseBody, PoseShootingAnalyzeVO.class);
    }

    public PoseShootingProfileVO parseShootingProfileResponse(String responseBody)
    {
        return JSON.parseObject(responseBody, PoseShootingProfileVO.class);
    }

    private Double parseSimilarity(JSONObject item)
    {
        if (item == null)
        {
            return 0D;
        }

        Double similarity = item.getDouble("similarity");
        if (similarity == null)
        {
            similarity = item.getDouble("score");
        }
        if (similarity == null)
        {
            similarity = item.getDouble("overall_similarity");
        }
        if (similarity == null)
        {
            similarity = item.getDouble("overallSimilarity");
        }
        if (similarity == null)
        {
            return 0D;
        }

        double normalized = similarity;
        if (normalized > 1D && normalized <= 100D)
        {
            normalized = normalized / 100D;
        }
        if (normalized < 0D)
        {
            normalized = 0D;
        }
        if (normalized > 1D)
        {
            normalized = 1D;
        }
        return normalized;
    }

    public List<PoseAnalyzeVO.KeypointItem> parseKeypointsArray(JSONArray keypointsArray)
    {
        List<PoseAnalyzeVO.KeypointItem> keypoints = new ArrayList<>();
        if (keypointsArray == null)
        {
            return keypoints;
        }

        for (int i = 0; i < keypointsArray.size(); i++)
        {
            JSONObject keypoint = keypointsArray.getJSONObject(i);
            PoseAnalyzeVO.KeypointItem item = new PoseAnalyzeVO.KeypointItem();
            item.setName(keypoint.getString("name"));
            item.setX(keypoint.getDouble("x"));
            item.setY(keypoint.getDouble("y"));
            item.setConfidence(keypoint.getDouble("confidence"));
            keypoints.add(item);
        }
        return keypoints;
    }

    private List<EnhancedAnalyzeVO.StageItem> parseStages(JSONArray stagesArray)
    {
        List<EnhancedAnalyzeVO.StageItem> stages = new ArrayList<>();
        if (stagesArray == null)
        {
            return stages;
        }

        for (int i = 0; i < stagesArray.size(); i++)
        {
            JSONObject stageJson = stagesArray.getJSONObject(i);
            EnhancedAnalyzeVO.StageItem item = new EnhancedAnalyzeVO.StageItem();
            item.setStageName(stageJson.getString("stage_name"));
            item.setStageIndex(stageJson.getInteger("stage_index"));
            item.setUserScore(stageJson.getBigDecimal("user_score"));
            item.setStandardScore(stageJson.getBigDecimal("standard_score"));
            item.setDeviation(stageJson.getString("deviation"));
            item.setSuggestion(stageJson.getString("suggestion"));
            stages.add(item);
        }
        return stages;
    }

    private List<EnhancedAnalyzeVO.DiagnosisItem> parseDiagnoses(JSONArray diagnosesArray)
    {
        List<EnhancedAnalyzeVO.DiagnosisItem> diagnoses = new ArrayList<>();
        if (diagnosesArray == null)
        {
            return diagnoses;
        }

        for (int i = 0; i < diagnosesArray.size(); i++)
        {
            JSONObject diagnosisJson = diagnosesArray.getJSONObject(i);
            EnhancedAnalyzeVO.DiagnosisItem item = new EnhancedAnalyzeVO.DiagnosisItem();
            item.setJointName(diagnosisJson.getString("joint_name"));
            item.setCurrentAngle(diagnosisJson.getBigDecimal("current_angle"));

            JSONArray range = diagnosisJson.getJSONArray("safe_range");
            if (range != null && range.size() >= 2)
            {
                item.setSafeRangeMin(range.getBigDecimal(0));
                item.setSafeRangeMax(range.getBigDecimal(1));
            }
            item.setRiskLevel(diagnosisJson.getString("risk_level"));
            item.setInjuryType(diagnosisJson.getString("injury_type"));
            item.setSuggestion(diagnosisJson.getString("suggestion"));
            diagnoses.add(item);
        }
        return diagnoses;
    }

    @FunctionalInterface
    public interface TemplateImageResolver
    {
        String resolve(String templateImg, String starName, String actionType);
    }
}
