package hoop.ballshow.pose.service.support;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.pose.domain.BballPoseTask;
import hoop.ballshow.pose.vo.EnhancedAnalyzeVO;
import hoop.ballshow.pose.vo.PoseAnalyzeVO;
import hoop.ballshow.pose.vo.PoseMatchVO;
import hoop.ballshow.pose.vo.VideoAnalyzeVO;

public final class PoseTaskResultSupport
{
    private PoseTaskResultSupport()
    {
    }

    public static void fillAnalyzeFields(BballPoseTask update, PoseAnalyzeVO result)
    {
        update.setActionType(result.getActionType());
        update.setActionScore(result.getActionScore());
        update.setKeypointsJson(JSON.toJSONString(result.getKeypoints()));
        update.setMatchResult(JSON.toJSONString(result));
        update.setCostMs(result.getCostMs());
    }

    public static void fillMatchFields(BballPoseTask update, PoseMatchVO result)
    {
        update.setActionType(result.getActionType());
        update.setKeypointsJson(JSON.toJSONString(result.getUserKeypoints()));
        update.setMatchResult(JSON.toJSONString(result));
        update.setCostMs(result.getCostMs());
    }

    public static void fillEnhancedFields(BballPoseTask update, EnhancedAnalyzeVO result)
    {
        update.setActionType(result.getActionType());
        update.setActionScore(result.getActionScore());
        update.setTechScore(result.getTechScore());
        update.setSafetyScore(result.getSafetyScore());
        update.setFinalScore(result.getFinalScore());
        update.setKeypointsJson(JSON.toJSONString(result.getKeypoints()));
        update.setStageAnalysisJson(JSON.toJSONString(result.getStageAnalyses()));
        update.setSafetyDiagnosisJson(JSON.toJSONString(result.getSafetyDiagnoses()));
        update.setLlmAdvice(result.getLlmAdvice());
        update.setLlmModel(result.getLlmModel());
        update.setMatchResult(JSON.toJSONString(result));
        update.setCostMs(result.getCostMs());
    }

    public static void fillVideoFields(BballPoseTask update, VideoAnalyzeVO result)
    {
        update.setActionType(result.getActionType());
        update.setActionScore(result.getFinalScore());
        update.setTechScore(result.getTechScore());
        update.setSafetyScore(result.getSafetyScore());
        update.setFinalScore(result.getFinalScore());
        update.setVideoDuration(result.getVideoDuration());
        update.setKeyFramesJson(JSON.toJSONString(result.getKeyFrames()));
        update.setStageAnalysisJson(JSON.toJSONString(result.getStageAnalyses()));
        update.setSafetyDiagnosisJson(JSON.toJSONString(result.getSafetyDiagnoses()));
        update.setLlmAdvice(result.getLlmAdvice());
        update.setLlmModel(result.getLlmModel());
        update.setMatchResult(JSON.toJSONString(result));
        update.setCostMs(result.getCostMs());
    }

    public static void backfillVideoSourceFileName(VideoAnalyzeVO result, String sourceFileName)
    {
        if (result == null)
        {
            return;
        }
        String currentSourceFileName = result.getSourceFileName();
        if ((currentSourceFileName == null || currentSourceFileName.trim().isEmpty())
            && sourceFileName != null && !sourceFileName.trim().isEmpty())
        {
            result.setSourceFileName(sourceFileName);
        }
    }
}
