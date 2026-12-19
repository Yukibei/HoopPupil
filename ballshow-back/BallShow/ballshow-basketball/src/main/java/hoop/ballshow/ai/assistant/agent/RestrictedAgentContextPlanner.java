package hoop.ballshow.ai.assistant.agent;

import hoop.ballshow.ai.assistant.agent.support.RestrictedAgentActionFactory;
import hoop.ballshow.ai.assistant.dto.AssistantAgentContext;
import hoop.ballshow.ai.assistant.dto.AssistantAgentContext.AssistantAttachmentIntent;
import hoop.ballshow.ai.assistant.dto.AssistantAgentContext.AssistantUserAttachment;
import hoop.ballshow.ai.assistant.dto.AssistantSuggestedScript;
import hoop.ballshow.common.utils.StringUtils;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Locale;

@Component
public class RestrictedAgentContextPlanner
{
    private static final String IMAGE_SEARCH_CAPABILITY = "reid-image-search";
    private static final String VIDEO_SEARCH_CAPABILITY = "reid-video-search";
    private static final String SHOT_CHART_CAPABILITY = "shot-chart-view";
    private static final String POSE_ANALYZE_CAPABILITY = "pose-analyze";
    private static final String POSE_MATCH_CAPABILITY = "pose-match";
    private static final String SHOOTING_LAB_CAPABILITY = "shooting-lab";
    private static final String IMAGE_PLAYER_SEARCH_MODE = "image-player-search";
    private static final String POSE_ANALYZE_MODE = "pose-analyze";
    private static final String POSE_MATCH_MODE = "pose-match";
    private static final String SHOOTING_LAB_MODE = "shooting-lab";

    public RestrictedAgentPlan plan(AssistantAgentContext agentContext)
    {
        if (agentContext == null)
        {
            return null;
        }

        // 有用户附件时，优先走附件自动上传路由（不走 demo 剧本）
        if (hasAnyAttachment(agentContext))
        {
            RestrictedAgentPlan attachmentPlan = resolveAttachmentPlan(agentContext);
            if (attachmentPlan != null)
            {
                return attachmentPlan;
            }
        }

        // 无附件时，走 suggestedScript 剧本
        RestrictedAgentPlan scriptPlan = buildScriptPlan(agentContext);
        if (scriptPlan != null)
        {
            return scriptPlan;
        }

        // 兜底：投篮热图等无附件场景
        return buildShotChartFallbackPlan(agentContext);
    }

    /**
     * 统一附件路由入口：根据 matchedCapabilities 和附件类型决定目标页面。
     */
    private RestrictedAgentPlan resolveAttachmentPlan(AssistantAgentContext agentContext)
    {
        // 图搜（图片）
        RestrictedAgentPlan imageSearchPlan = buildImageSearchFallbackPlan(agentContext);
        if (imageSearchPlan != null)
        {
            return imageSearchPlan;
        }

        // 动作分析（图片或视频）
        RestrictedAgentPlan poseAnalyzePlan = buildPoseAnalyzeFallbackPlan(agentContext);
        if (poseAnalyzePlan != null)
        {
            return poseAnalyzePlan;
        }

        // 姿态匹配（图片）
        RestrictedAgentPlan poseMatchPlan = buildPoseMatchFallbackPlan(agentContext);
        if (poseMatchPlan != null)
        {
            return poseMatchPlan;
        }

        // 投篮实验室（视频）
        RestrictedAgentPlan shootingLabPlan = buildShootingLabFallbackPlan(agentContext);
        if (shootingLabPlan != null)
        {
            return shootingLabPlan;
        }

        return null;
    }

    private RestrictedAgentPlan buildScriptPlan(AssistantAgentContext agentContext)
    {
        AssistantSuggestedScript script = agentContext.getSuggestedScript();
        if (!hasValidScript(script))
        {
            return null;
        }

        AssistantUserAttachment imageAttachment = resolvePreferredImageAttachment(agentContext.getUserAttachments());
        if (shouldUseImageSearchScriptPlan(agentContext, script, imageAttachment))
        {
            return RestrictedAgentActionFactory.buildImageSearchPlan(
                trimToNull(script.getScriptKey()),
                trimToNull(script.getGoal()),
                imageAttachment
            );
        }

        List<AssistantActionStep> actions = RestrictedAgentActionFactory.buildActions(
            script.getSteps(), agentContext);
        if (actions.isEmpty())
        {
            return null;
        }

        return RestrictedAgentPlan.of(
            script.getScriptKey().trim(),
            script.getGoal().trim(),
            "我会按这个流程为你执行：" + script.getGoal().trim(),
            actions
        );
    }

    private RestrictedAgentPlan buildImageSearchFallbackPlan(AssistantAgentContext agentContext)
    {
        AssistantUserAttachment imageAttachment = resolvePreferredImageAttachment(agentContext.getUserAttachments());
        if (imageAttachment == null || !shouldUseImageSearchFallback(agentContext))
        {
            return null;
        }
        return RestrictedAgentActionFactory.buildImageSearchPlan(
            RestrictedAgentActionFactory.IMAGE_SEARCH_SCENE_KEY,
            RestrictedAgentActionFactory.IMAGE_SEARCH_GOAL,
            imageAttachment
        );
    }

    private RestrictedAgentPlan buildShotChartFallbackPlan(AssistantAgentContext agentContext)
    {
        if (!hasCapability(agentContext.getMatchedCapabilities(), SHOT_CHART_CAPABILITY) || hasAnyAttachment(agentContext))
        {
            return null;
        }
        return RestrictedAgentActionFactory.buildShotChartPlan();
    }

    private boolean hasValidScript(AssistantSuggestedScript script)
    {
        return script != null
            && StringUtils.hasText(script.getScriptKey())
            && StringUtils.hasText(script.getGoal())
            && script.getSteps() != null
            && !script.getSteps().isEmpty();
    }

    private boolean shouldUseImageSearchScriptPlan(AssistantAgentContext agentContext, AssistantSuggestedScript script,
                                                   AssistantUserAttachment imageAttachment)
    {
        return StringUtils.equalsIgnoreCase(
            RestrictedAgentActionFactory.IMAGE_SEARCH_SCENE_KEY,
            trimToNull(script.getScriptKey())
        ) && imageAttachment != null && shouldUseImageSearchFallback(agentContext);
    }


    private boolean shouldUseImageSearchFallback(AssistantAgentContext agentContext)
    {
        if (hasVideoAttachment(agentContext.getUserAttachments()))
        {
            return false;
        }
        if (isImagePlayerSearchIntent(agentContext.getAttachmentIntent()))
        {
            return true;
        }
        return hasCapability(agentContext.getMatchedCapabilities(), IMAGE_SEARCH_CAPABILITY)
            && !hasCapability(agentContext.getMatchedCapabilities(), VIDEO_SEARCH_CAPABILITY);
    }

    private AssistantUserAttachment resolvePreferredImageAttachment(List<AssistantUserAttachment> attachments)
    {
        if (attachments == null || attachments.isEmpty())
        {
            return null;
        }
        for (AssistantUserAttachment attachment : attachments)
        {
            if (isImageAttachment(attachment))
            {
                return attachment;
            }
        }
        return null;
    }

    private boolean isImagePlayerSearchIntent(AssistantAttachmentIntent attachmentIntent)
    {
        return attachmentIntent != null
            && StringUtils.equalsIgnoreCase(IMAGE_PLAYER_SEARCH_MODE, trimToNull(attachmentIntent.getMode()));
    }

    private boolean hasCapability(List<String> capabilityKeys, String capabilityKey)
    {
        if (capabilityKeys == null || capabilityKeys.isEmpty() || !StringUtils.hasText(capabilityKey))
        {
            return false;
        }
        for (String current : capabilityKeys)
        {
            if (StringUtils.equalsIgnoreCase(capabilityKey, trimToNull(current)))
            {
                return true;
            }
        }
        return false;
    }

    private boolean hasAnyAttachment(AssistantAgentContext agentContext)
    {
        return agentContext.getUserAttachments() != null && !agentContext.getUserAttachments().isEmpty();
    }

    private boolean hasVideoAttachment(List<AssistantUserAttachment> attachments)
    {
        if (attachments == null || attachments.isEmpty())
        {
            return false;
        }
        for (AssistantUserAttachment attachment : attachments)
        {
            if (hasMimeOrKind(attachment, "video"))
            {
                return true;
            }
        }
        return false;
    }

    private boolean isImageAttachment(AssistantUserAttachment attachment)
    {
        return hasMimeOrKind(attachment, "image");
    }

    private boolean hasMimeOrKind(AssistantUserAttachment attachment, String kind)
    {
        if (attachment == null || !StringUtils.hasText(kind))
        {
            return false;
        }
        String normalizedKind = kind.trim().toLowerCase(Locale.ROOT);
        String attachmentKind = trimToNull(attachment.getKind());
        if (StringUtils.equalsIgnoreCase(normalizedKind, attachmentKind))
        {
            return true;
        }
        String mimeType = trimToNull(attachment.getMimeType());
        return mimeType != null && mimeType.toLowerCase(Locale.ROOT).startsWith(normalizedKind + "/");
    }

    // ──────── 动作分析附件路由 ────────

    private RestrictedAgentPlan buildPoseAnalyzeFallbackPlan(AssistantAgentContext agentContext)
    {
        if (!hasCapability(agentContext.getMatchedCapabilities(), POSE_ANALYZE_CAPABILITY))
        {
            if (!isAttachmentMode(agentContext.getAttachmentIntent(), POSE_ANALYZE_MODE))
            {
                return null;
            }
        }
        // 有视频 → 视频分析
        AssistantUserAttachment videoAttachment = resolvePreferredVideoAttachment(agentContext.getUserAttachments());
        if (videoAttachment != null)
        {
            return buildAttachmentUploadPlan(
                "pose-analyze", "/ai-pose/analyze", "pose-analyze",
                "upload_user_asset", videoAttachment,
                "analyze-button",
                "已将视频带入动作分析页，准备查看动作评分、阶段拆解和训练建议。"
            );
        }
        // 有图片 → 图片分析
        AssistantUserAttachment imageAttachment = resolvePreferredImageAttachment(agentContext.getUserAttachments());
        if (imageAttachment != null)
        {
            return buildAttachmentUploadPlan(
                "pose-analyze", "/ai-pose/analyze", "pose-analyze",
                "upload_user_asset", imageAttachment,
                "analyze-button",
                "已将图片带入动作分析页，准备查看评分和改进建议。"
            );
        }
        return null;
    }

    private RestrictedAgentPlan buildPoseMatchFallbackPlan(AssistantAgentContext agentContext)
    {
        if (!hasCapability(agentContext.getMatchedCapabilities(), POSE_MATCH_CAPABILITY))
        {
            if (!isAttachmentMode(agentContext.getAttachmentIntent(), POSE_MATCH_MODE))
            {
                return null;
            }
        }
        AssistantUserAttachment imageAttachment = resolvePreferredImageAttachment(agentContext.getUserAttachments());
        if (imageAttachment == null)
        {
            return null;
        }
        return buildAttachmentUploadPlan(
            "pose-match", "/ai-pose/match", "pose-match",
            "upload_user_asset", imageAttachment,
            "submit-button",
            "已将图片带入动作匹配页，准备查看最相似的球星动作。"
        );
    }

    private RestrictedAgentPlan buildShootingLabFallbackPlan(AssistantAgentContext agentContext)
    {
        if (!hasCapability(agentContext.getMatchedCapabilities(), SHOOTING_LAB_CAPABILITY))
        {
            if (!isAttachmentMode(agentContext.getAttachmentIntent(), SHOOTING_LAB_MODE))
            {
                return null;
            }
        }
        AssistantUserAttachment videoAttachment = resolvePreferredVideoAttachment(agentContext.getUserAttachments());
        if (videoAttachment == null)
        {
            return null;
        }
        return buildAttachmentUploadPlan(
            "shooting-lab", "/ai-pose/stgcn", "shooting-lab",
            "upload_user_asset", videoAttachment,
            "analyze-button",
            "已将视频带入 ST-GCN 页面，准备进行骨骼动作分析并评估投篮质量。"
        );
    }

    private RestrictedAgentPlan buildAttachmentUploadPlan(
        String pageKey, String route, String sceneKey,
        String uploadKind, AssistantUserAttachment attachment,
        String triggerButtonKey,
        String assistantReply)
    {
        java.util.List<AssistantActionStep> actions = new java.util.ArrayList<AssistantActionStep>();
        actions.add(AssistantActionStep.of("act-1", "navigate", "打开目标页面",
            AssistantActionPayload.navigate(pageKey, route)));
        actions.add(AssistantActionStep.of("act-2", uploadKind,
            resolveUploadSummary(attachment),
            AssistantActionPayload.uploadUserAsset(pageKey,
                trimToNull(attachment.getAttachmentId()), trimToNull(attachment.getName()))));
        actions.add(AssistantActionStep.of("act-3", "highlight", "请检查参数后手动点击开始按钮",
            AssistantActionPayload.target(pageKey, triggerButtonKey)));
        return RestrictedAgentPlan.of(sceneKey, assistantReply,
            assistantReply + " 任务尚未提交，请检查页面参数后亲自点击开始按钮。", actions);
    }

    private AssistantUserAttachment resolvePreferredVideoAttachment(List<AssistantUserAttachment> attachments)
    {
        if (attachments == null || attachments.isEmpty())
        {
            return null;
        }
        for (AssistantUserAttachment attachment : attachments)
        {
            if (hasMimeOrKind(attachment, "video"))
            {
                return attachment;
            }
        }
        return null;
    }

    private boolean isAttachmentMode(AssistantAttachmentIntent intent, String mode)
    {
        return intent != null && StringUtils.equalsIgnoreCase(mode, trimToNull(intent.getMode()));
    }

    private static String resolveUploadSummary(AssistantUserAttachment attachment)
    {
        String fileName = attachment == null ? null : attachment.getName();
        return StringUtils.hasText(fileName) ? fileName.trim() : "上传用户素材";
    }

    private String trimToNull(String value)
    {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
