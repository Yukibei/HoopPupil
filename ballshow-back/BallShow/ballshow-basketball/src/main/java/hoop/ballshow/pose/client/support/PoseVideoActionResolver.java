package hoop.ballshow.pose.client.support;

import hoop.ballshow.pose.vo.EnhancedAnalyzeVO;
import hoop.ballshow.pose.vo.VideoAnalyzeVO;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

public class PoseVideoActionResolver
{
    private static final List<String> TERMINAL_ACTIONS = Arrays.asList("layup", "shoot", "dunk");
    private static final List<String> LAYUP_KEYWORDS = Arrays.asList("layup", "上篮", "挑篮", "抛投");
    private static final List<String> SHOOT_KEYWORDS = Arrays.asList("shoot", "投篮", "出手", "跳投", "中投", "三分");
    private static final List<String> DUNK_KEYWORDS = Arrays.asList("dunk", "扣篮", "暴扣");
    private static final List<String> FINISH_KEYWORDS = Arrays.asList("终结", "收球", "攻框", "近筐", "篮下", "finish", "release");

    public VideoAnalyzeVO resolve(VideoAnalyzeVO video)
    {
        if (video == null)
        {
            return null;
        }

        ActionDecision decision = resolveFromJointEvidence(video.getJointEvidence());
        if (decision == null && shouldOverrideTopAction(video.getActionType()))
        {
            decision = resolveFromStagesAndCandidates(video.getStageAnalyses(), video.getActionCandidates());
        }
        if (decision != null)
        {
            video.setActionType(decision.actionType);
            video.setActionLabel(decision.actionLabel);
        }
        return video;
    }

    private ActionDecision resolveFromJointEvidence(VideoAnalyzeVO.JointEvidenceItem jointEvidence)
    {
        if (jointEvidence == null)
        {
            return null;
        }
        String actionType = normalizeActionType(jointEvidence.getFinalAction(), jointEvidence.getFinalLabel());
        if (actionType == null)
        {
            return null;
        }
        return new ActionDecision(actionType, firstNonBlank(jointEvidence.getFinalLabel(), defaultLabel(actionType)));
    }

    private boolean shouldOverrideTopAction(String actionType)
    {
        String normalized = normalizeActionType(actionType, null);
        return normalized == null || !TERMINAL_ACTIONS.contains(normalized);
    }

    private ActionDecision resolveFromStagesAndCandidates(
        List<EnhancedAnalyzeVO.StageItem> stages,
        List<VideoAnalyzeVO.ActionCandidateItem> candidates
    )
    {
        String stageAction = inferActionFromStages(stages);
        if (stageAction != null)
        {
            VideoAnalyzeVO.ActionCandidateItem candidate = findCandidate(candidates, stageAction);
            String label = candidate != null ? firstNonBlank(candidate.getActionLabel(), defaultLabel(stageAction)) : defaultLabel(stageAction);
            return new ActionDecision(stageAction, label);
        }

        if (hasFinishSignal(stages))
        {
            VideoAnalyzeVO.ActionCandidateItem candidate = findBestTerminalCandidate(candidates);
            if (candidate != null)
            {
                String actionType = normalizeActionType(candidate.getActionType(), candidate.getActionLabel());
                if (actionType != null)
                {
                    return new ActionDecision(actionType, firstNonBlank(candidate.getActionLabel(), defaultLabel(actionType)));
                }
            }
        }
        return null;
    }

    private String inferActionFromStages(List<EnhancedAnalyzeVO.StageItem> stages)
    {
        List<EnhancedAnalyzeVO.StageItem> safeStages = stages == null ? Collections.emptyList() : stages;
        for (int i = safeStages.size() - 1; i >= 0 && i >= safeStages.size() - 2; i--)
        {
            String stageText = safeText(safeStages.get(i).getStageName());
            if (containsAny(stageText, LAYUP_KEYWORDS))
            {
                return "layup";
            }
            if (containsAny(stageText, DUNK_KEYWORDS))
            {
                return "dunk";
            }
            if (containsAny(stageText, SHOOT_KEYWORDS))
            {
                return "shoot";
            }
        }
        return null;
    }

    private boolean hasFinishSignal(List<EnhancedAnalyzeVO.StageItem> stages)
    {
        List<EnhancedAnalyzeVO.StageItem> safeStages = stages == null ? Collections.emptyList() : stages;
        for (int i = safeStages.size() - 1; i >= 0 && i >= safeStages.size() - 2; i--)
        {
            if (containsAny(safeText(safeStages.get(i).getStageName()), FINISH_KEYWORDS))
            {
                return true;
            }
        }
        return false;
    }

    private VideoAnalyzeVO.ActionCandidateItem findCandidate(
        List<VideoAnalyzeVO.ActionCandidateItem> candidates,
        String actionType
    )
    {
        if (candidates == null)
        {
            return null;
        }
        for (VideoAnalyzeVO.ActionCandidateItem candidate : candidates)
        {
            if (actionType.equals(normalizeActionType(candidate.getActionType(), candidate.getActionLabel())))
            {
                return candidate;
            }
        }
        return null;
    }

    private VideoAnalyzeVO.ActionCandidateItem findBestTerminalCandidate(List<VideoAnalyzeVO.ActionCandidateItem> candidates)
    {
        if (candidates == null)
        {
            return null;
        }
        VideoAnalyzeVO.ActionCandidateItem best = null;
        BigDecimal bestScore = null;
        for (VideoAnalyzeVO.ActionCandidateItem candidate : candidates)
        {
            String actionType = normalizeActionType(candidate.getActionType(), candidate.getActionLabel());
            if (actionType == null || !TERMINAL_ACTIONS.contains(actionType))
            {
                continue;
            }
            if (best == null || compareScore(candidate.getScore(), bestScore) > 0)
            {
                best = candidate;
                bestScore = candidate.getScore();
            }
        }
        return best;
    }

    private int compareScore(BigDecimal current, BigDecimal best)
    {
        BigDecimal currentScore = current == null ? BigDecimal.ZERO : current;
        BigDecimal bestCandidateScore = best == null ? BigDecimal.ZERO : best;
        return currentScore.compareTo(bestCandidateScore);
    }

    private boolean containsAny(String source, List<String> keywords)
    {
        for (String keyword : keywords)
        {
            if (source.contains(keyword))
            {
                return true;
            }
        }
        return false;
    }

    private String normalizeActionType(String actionTypeLike, String actionLabelLike)
    {
        String raw = safeText(firstNonBlank(actionTypeLike, actionLabelLike));
        if (raw.isEmpty())
        {
            return null;
        }
        if (raw.contains("dribble") || raw.contains("运球"))
        {
            return "dribble";
        }
        if (raw.contains("pass") || raw.contains("传球"))
        {
            return "pass";
        }
        if (raw.contains("defend") || raw.contains("防守"))
        {
            return "defend";
        }
        if (containsAny(raw, DUNK_KEYWORDS))
        {
            return "dunk";
        }
        if (containsAny(raw, LAYUP_KEYWORDS))
        {
            return "layup";
        }
        if (containsAny(raw, SHOOT_KEYWORDS))
        {
            return "shoot";
        }
        return raw;
    }

    private String defaultLabel(String actionType)
    {
        if ("layup".equals(actionType))
        {
            return "上篮";
        }
        if ("shoot".equals(actionType))
        {
            return "投篮";
        }
        if ("dunk".equals(actionType))
        {
            return "扣篮";
        }
        if ("dribble".equals(actionType))
        {
            return "运球";
        }
        if ("pass".equals(actionType))
        {
            return "传球";
        }
        if ("defend".equals(actionType))
        {
            return "防守";
        }
        return actionType;
    }

    private String safeText(String value)
    {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }

    private String firstNonBlank(String... values)
    {
        for (String value : values)
        {
            if (value != null && !value.trim().isEmpty())
            {
                return value.trim();
            }
        }
        return null;
    }

    private static final class ActionDecision
    {
        private final String actionType;
        private final String actionLabel;

        private ActionDecision(String actionType, String actionLabel)
        {
            this.actionType = actionType;
            this.actionLabel = actionLabel;
        }
    }
}
