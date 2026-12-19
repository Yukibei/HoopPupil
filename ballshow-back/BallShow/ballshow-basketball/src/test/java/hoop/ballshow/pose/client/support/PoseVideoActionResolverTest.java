package hoop.ballshow.pose.client.support;

import hoop.ballshow.pose.vo.EnhancedAnalyzeVO;
import hoop.ballshow.pose.vo.VideoAnalyzeVO;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Arrays;

import static org.junit.jupiter.api.Assertions.assertEquals;

class PoseVideoActionResolverTest
{
    private final PoseVideoActionResolver resolver = new PoseVideoActionResolver();

    @Test
    void shouldPreferJointEvidenceFinalActionOverTopLevelDribbleLabel()
    {
        VideoAnalyzeVO video = new VideoAnalyzeVO();
        video.setActionType("dribble");
        video.setActionLabel("运球");

        VideoAnalyzeVO.JointEvidenceItem jointEvidence = new VideoAnalyzeVO.JointEvidenceItem();
        jointEvidence.setFinalAction("layup");
        jointEvidence.setFinalLabel("上篮");
        video.setJointEvidence(jointEvidence);

        VideoAnalyzeVO resolved = resolver.resolve(video);

        assertEquals("layup", resolved.getActionType());
        assertEquals("上篮", resolved.getActionLabel());
    }

    @Test
    void shouldPreferTerminalStageSignalWhenVideoEndsWithLayup()
    {
        VideoAnalyzeVO video = new VideoAnalyzeVO();
        video.setActionType("dribble");
        video.setActionLabel("运球");
        video.setActionCandidates(Arrays.asList(
            candidate("dribble", "运球", "0.91"),
            candidate("layup", "上篮", "0.66")
        ));
        video.setStageAnalyses(Arrays.asList(
            stage("运球推进", 1),
            stage("近筐上篮终结", 2)
        ));

        VideoAnalyzeVO resolved = resolver.resolve(video);

        assertEquals("layup", resolved.getActionType());
        assertEquals("上篮", resolved.getActionLabel());
    }

    private VideoAnalyzeVO.ActionCandidateItem candidate(String actionType, String actionLabel, String score)
    {
        VideoAnalyzeVO.ActionCandidateItem item = new VideoAnalyzeVO.ActionCandidateItem();
        item.setActionType(actionType);
        item.setActionLabel(actionLabel);
        item.setScore(new BigDecimal(score));
        return item;
    }

    private EnhancedAnalyzeVO.StageItem stage(String stageName, int stageIndex)
    {
        EnhancedAnalyzeVO.StageItem item = new EnhancedAnalyzeVO.StageItem();
        item.setStageName(stageName);
        item.setStageIndex(stageIndex);
        return item;
    }
}
