package hoop.ballshow.ai.assistant.agent.support;

import hoop.ballshow.ai.assistant.agent.AssistantActionPayload;
import hoop.ballshow.ai.assistant.agent.AssistantActionStep;
import hoop.ballshow.ai.assistant.agent.RestrictedAgentPlan;
import hoop.ballshow.ai.assistant.dto.AssistantAgentContext.AssistantUserAttachment;
import hoop.ballshow.ai.assistant.dto.AssistantAgentContext.AssistantCapabilitySummary;
import hoop.ballshow.ai.assistant.dto.AssistantAgentContext;
import hoop.ballshow.ai.assistant.dto.AssistantPageElementSummary;
import hoop.ballshow.ai.assistant.dto.AssistantSuggestedActionPayload;
import hoop.ballshow.ai.assistant.dto.AssistantSuggestedActionStep;
import hoop.ballshow.common.utils.StringUtils;

import java.util.ArrayList;
import java.util.List;

public final class RestrictedAgentActionFactory
{
    public static final String IMAGE_SEARCH_SCENE_KEY = "image-search-user";
    public static final String IMAGE_SEARCH_GOAL = "使用用户上传的图片检索球员";
    public static final String IMAGE_SEARCH_REPLY = "已将你上传的图片带入检索页。请检查图片和检索参数，再亲自点击“开始检索”提交任务。";
    public static final String SHOT_CHART_SCENE_KEY = "shot-chart-view";
    public static final String SHOT_CHART_GOAL = "查看投篮热图";
    public static final String SHOT_CHART_REPLY = "我会先打开投篮热图页，并帮你定位到热图和分区统计。";

    private static final String IMAGE_SEARCH_ROUTE = "/reid/smart-search";
    private static final String IMAGE_SEARCH_PAGE_KEY = "reid-image-search";
    private static final String SHOT_CHART_ROUTE = "/basketball/shot-chart";
    private static final String SHOT_CHART_PAGE_KEY = "shot-chart";

    private RestrictedAgentActionFactory()
    {
    }

    public static RestrictedAgentPlan buildImageSearchPlan(String sceneKey, String goal,
                                                           AssistantUserAttachment imageAttachment)
    {
        if (imageAttachment == null)
        {
            return null;
        }
        return RestrictedAgentPlan.of(
            StringUtils.hasText(sceneKey) ? sceneKey : IMAGE_SEARCH_SCENE_KEY,
            StringUtils.hasText(goal) ? goal : IMAGE_SEARCH_GOAL,
            IMAGE_SEARCH_REPLY,
            buildImageSearchActions(imageAttachment)
        );
    }


    public static RestrictedAgentPlan buildShotChartPlan()
    {
        return RestrictedAgentPlan.of(
            SHOT_CHART_SCENE_KEY,
            SHOT_CHART_GOAL,
            SHOT_CHART_REPLY,
            buildShotChartActions()
        );
    }

    public static List<AssistantActionStep> buildActions(List<AssistantSuggestedActionStep> steps,
                                                        AssistantAgentContext context)
    {
        List<AssistantActionStep> actions = new ArrayList<AssistantActionStep>();
        int nextIndex = 1;
        for (AssistantSuggestedActionStep step : steps)
        {
            if (step == null || !StringUtils.hasText(step.getAction()))
            {
                continue;
            }
            String action = step.getAction().trim();
            AssistantSuggestedActionPayload payload = step.getPayload();
            if ("trigger_button".equals(action) && !isAuthorizedButton(payload, context))
            {
                if (payload != null && StringUtils.hasText(payload.getPageKey())
                    && StringUtils.hasText(payload.getButtonKey()))
                {
                    actions.add(AssistantActionStep.of(
                        "act-" + nextIndex,
                        "highlight",
                        "请检查页面参数并手动点击按钮后继续",
                        AssistantActionPayload.target(payload.getPageKey().trim(), payload.getButtonKey().trim())
                    ));
                }
                break;
            }
            actions.add(AssistantActionStep.of(
                "act-" + nextIndex++,
                action,
                resolveSummary(step),
                buildPayload(payload)
            ));
        }
        return actions;
    }

    private static boolean isReadOnlyButton(AssistantSuggestedActionPayload payload)
    {
        return payload != null
            && SHOT_CHART_PAGE_KEY.equals(payload.getPageKey())
            && "load-heatmap-btn".equals(payload.getButtonKey());
    }

    public static boolean isAuthorizedButton(AssistantSuggestedActionPayload payload,
                                             AssistantAgentContext context)
    {
        if (isReadOnlyButton(payload))
        {
            return true;
        }
        if (payload == null || !StringUtils.hasText(payload.getPageKey())
            || !StringUtils.hasText(payload.getButtonKey()) || context == null)
        {
            return false;
        }
        if ("browser-page".equals(payload.getPageKey()))
        {
            List<AssistantPageElementSummary> elements = context.getPageElements();
            if (elements == null) return false;
            String buttonKey = payload.getButtonKey().trim();
            return elements.stream().filter(java.util.Objects::nonNull)
                .anyMatch(element -> buttonKey.equals(element.getKey())
                    && ("button".equals(element.getControlType()) || "link".equals(element.getControlType())
                        || "tab".equals(element.getControlType())));
        }
        List<AssistantCapabilitySummary> capabilities = context.getCapabilities();
        if (capabilities == null) return false;
        String actionKey = payload.getPageKey().trim() + ":" + payload.getButtonKey().trim();
        return capabilities.stream().filter(java.util.Objects::nonNull)
            .anyMatch(capability -> capability.getSafeButtons() != null
                && capability.getSafeButtons().contains(actionKey));
    }

    private static List<AssistantActionStep> buildImageSearchActions(AssistantUserAttachment imageAttachment)
    {
        List<AssistantActionStep> actions = new ArrayList<AssistantActionStep>();
        actions.add(AssistantActionStep.of(
            "act-1",
            "navigate",
            "智能检索页",
            AssistantActionPayload.navigate(null, IMAGE_SEARCH_ROUTE)
        ));
        actions.add(AssistantActionStep.of(
            "act-2",
            "highlight",
            "上传区域",
            AssistantActionPayload.target(IMAGE_SEARCH_PAGE_KEY, "upload-dropzone")
        ));
        actions.add(AssistantActionStep.of(
            "act-3",
            "upload_user_asset",
            resolveUploadSummary(imageAttachment),
            AssistantActionPayload.uploadUserAsset(
                IMAGE_SEARCH_PAGE_KEY,
                trimToNull(imageAttachment.getAttachmentId()),
                trimToNull(imageAttachment.getName())
            )
        ));
        actions.add(AssistantActionStep.of(
            "act-4",
            "highlight",
            "请检查图片后手动点击开始检索",
            AssistantActionPayload.target(IMAGE_SEARCH_PAGE_KEY, "search-button")
        ));
        return actions;
    }

    private static List<AssistantActionStep> buildShotChartActions()
    {
        List<AssistantActionStep> actions = new ArrayList<AssistantActionStep>();
        actions.add(AssistantActionStep.of(
            "act-1",
            "navigate",
            "投篮热图页",
            AssistantActionPayload.navigate(null, SHOT_CHART_ROUTE)
        ));
        actions.add(AssistantActionStep.of(
            "act-2",
            "highlight",
            "筛选面板",
            AssistantActionPayload.target(SHOT_CHART_PAGE_KEY, "filter-panel")
        ));
        actions.add(AssistantActionStep.of(
            "act-3",
            "trigger_button",
            "读取热图按钮",
            AssistantActionPayload.button(SHOT_CHART_PAGE_KEY, "load-heatmap-btn")
        ));
        actions.add(AssistantActionStep.of(
            "act-4",
            "highlight",
            "热图主舞台",
            AssistantActionPayload.target(SHOT_CHART_PAGE_KEY, "heatmap-stage")
        ));
        actions.add(AssistantActionStep.of(
            "act-5",
            "scroll_into_view",
            "分区统计",
            AssistantActionPayload.target(SHOT_CHART_PAGE_KEY, "zone-stats")
        ));
        actions.add(AssistantActionStep.of(
            "act-6",
            "highlight",
            "分区命中率数据",
            AssistantActionPayload.target(SHOT_CHART_PAGE_KEY, "zone-stats")
        ));
        return actions;
    }

    private static String resolveSummary(AssistantSuggestedActionStep step)
    {
        return StringUtils.hasText(step.getSummary()) ? step.getSummary().trim() : step.getAction().trim();
    }

    private static AssistantActionPayload buildPayload(AssistantSuggestedActionPayload payload)
    {
        if (payload == null)
        {
            return null;
        }
        return AssistantActionPayload.of(
            trimToNull(payload.getPageKey()),
            trimToNull(payload.getRoute()),
            trimToNull(payload.getTargetKey()),
            trimToNull(payload.getFieldKey()),
            trimToNull(payload.getValue()),
            trimToNull(payload.getAssetKey()),
            trimToNull(payload.getButtonKey()),
            trimToNull(payload.getAttachmentId()),
            trimToNull(payload.getFileName())
        );
    }

    private static String resolveUploadSummary(AssistantUserAttachment attachment)
    {
        String fileName = trimToNull(attachment == null ? null : attachment.getName());
        return fileName == null ? "上传用户图片" : fileName;
    }

    private static String trimToNull(String value)
    {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
