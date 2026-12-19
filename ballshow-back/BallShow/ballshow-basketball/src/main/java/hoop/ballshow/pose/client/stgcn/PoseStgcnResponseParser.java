package hoop.ballshow.pose.client.stgcn;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import hoop.ballshow.pose.vo.PoseAnalyzeVO;
import hoop.ballshow.pose.vo.stgcn.PoseStgcnAnalyzeVO;

import java.util.ArrayList;
import java.util.List;

class PoseStgcnResponseParser
{
    PoseStgcnAnalyzeVO parse(String responseBody)
    {
        JSONObject json = JSON.parseObject(responseBody);
        PoseStgcnAnalyzeVO vo = new PoseStgcnAnalyzeVO();
        vo.setActionType(json.getString("action_type"));
        vo.setActionLabel(json.getString("action_label"));
        vo.setConfidence(json.getBigDecimal("confidence"));
        vo.setNtuClassName(json.getString("ntu_class_name"));
        vo.setNtuConfidence(json.getBigDecimal("ntu_confidence"));
        vo.setMethod(json.getString("method"));
        vo.setSkeletonImageBase64(json.getString("skeleton_image_base64"));
        vo.setTotalFrames(json.getInteger("total_frames"));
        vo.setVideoDuration(json.getBigDecimal("video_duration"));
        vo.setCostMs(json.getInteger("cost_ms"));
        vo.setTop5Ntu(parseTopPredictions(json.getJSONArray("top5_ntu")));
        vo.setPlaybackFrames(parsePlaybackFrames(json.getJSONArray("playback_frames")));
        vo.setActionCandidates(parseActionCandidates(json.getJSONArray("action_candidates")));
        vo.setJointEvidence(parseJointEvidence(json.getJSONObject("joint_evidence")));
        return vo;
    }

    private List<PoseStgcnAnalyzeVO.TopPredictionItem> parseTopPredictions(JSONArray array)
    {
        List<PoseStgcnAnalyzeVO.TopPredictionItem> items = new ArrayList<>();
        if (array == null)
        {
            return items;
        }

        for (int i = 0; i < array.size(); i++)
        {
            Object rawItem = array.get(i);
            PoseStgcnAnalyzeVO.TopPredictionItem item = new PoseStgcnAnalyzeVO.TopPredictionItem();
            if (rawItem instanceof JSONArray)
            {
                JSONArray pair = (JSONArray) rawItem;
                item.setLabel(pair.getString(0));
                item.setConfidence(pair.getBigDecimal(1));
            }
            else if (rawItem instanceof JSONObject)
            {
                JSONObject json = (JSONObject) rawItem;
                item.setLabel(json.getString("label"));
                item.setConfidence(json.getBigDecimal("confidence"));
            }
            items.add(item);
        }
        return items;
    }

    private List<PoseStgcnAnalyzeVO.PlaybackFrameItem> parsePlaybackFrames(JSONArray array)
    {
        List<PoseStgcnAnalyzeVO.PlaybackFrameItem> frames = new ArrayList<>();
        if (array == null)
        {
            return frames;
        }

        for (int i = 0; i < array.size(); i++)
        {
            JSONObject json = array.getJSONObject(i);
            PoseStgcnAnalyzeVO.PlaybackFrameItem item = new PoseStgcnAnalyzeVO.PlaybackFrameItem();
            item.setFrameIndex(json.getInteger("frame_index"));
            item.setTimestampSec(json.getBigDecimal("timestamp_sec"));
            item.setKeypoints(parseKeypoints(json.getJSONArray("keypoints")));
            frames.add(item);
        }
        return frames;
    }

    private List<PoseAnalyzeVO.KeypointItem> parseKeypoints(JSONArray array)
    {
        List<PoseAnalyzeVO.KeypointItem> items = new ArrayList<>();
        if (array == null)
        {
            return items;
        }

        for (int i = 0; i < array.size(); i++)
        {
            JSONObject json = array.getJSONObject(i);
            PoseAnalyzeVO.KeypointItem item = new PoseAnalyzeVO.KeypointItem();
            item.setName(json.getString("name"));
            item.setX(json.getDouble("x"));
            item.setY(json.getDouble("y"));
            item.setConfidence(json.getDouble("confidence"));
            items.add(item);
        }
        return items;
    }

    private List<PoseStgcnAnalyzeVO.ActionCandidateItem> parseActionCandidates(JSONArray array)
    {
        List<PoseStgcnAnalyzeVO.ActionCandidateItem> items = new ArrayList<>();
        if (array == null)
        {
            return items;
        }

        for (int i = 0; i < array.size(); i++)
        {
            JSONObject json = array.getJSONObject(i);
            PoseStgcnAnalyzeVO.ActionCandidateItem item = new PoseStgcnAnalyzeVO.ActionCandidateItem();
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

    private PoseStgcnAnalyzeVO.JointEvidenceItem parseJointEvidence(JSONObject json)
    {
        if (json == null)
        {
            return null;
        }

        PoseStgcnAnalyzeVO.JointEvidenceItem item = new PoseStgcnAnalyzeVO.JointEvidenceItem();
        item.setDetectorEnabled(json.getBoolean("detector_enabled"));
        item.setPoseAction(json.getString("pose_action"));
        item.setPoseScore(json.getBigDecimal("pose_score"));
        item.setFinalAction(json.getString("final_action"));
        item.setFinalLabel(json.getString("final_label"));
        item.setSummary(json.getString("summary"));
        JSONArray notes = json.getJSONArray("key_notes");
        if (notes != null)
        {
            item.setKeyNotes(notes.toJavaList(String.class));
        }
        return item;
    }
}
