package hoop.ballshow.ai.assistant.agent;

import hoop.ballshow.ai.assistant.dto.AssistantAgentContext;
import hoop.ballshow.ai.assistant.dto.AssistantAgentContext.AssistantAttachmentIntent;
import hoop.ballshow.ai.assistant.dto.AssistantAgentContext.AssistantUserAttachment;
import hoop.ballshow.ai.assistant.dto.AssistantSuggestedActionPayload;
import hoop.ballshow.ai.assistant.dto.AssistantSuggestedActionStep;
import hoop.ballshow.ai.assistant.dto.AssistantSuggestedScript;
import org.junit.jupiter.api.Test;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RestrictedAgentContextPlannerTest
{
    private final RestrictedAgentContextPlanner planner = new RestrictedAgentContextPlanner();

    @Test
    void plan_shouldBuildRestrictedPlanFromSuggestedScript()
    {
        AssistantAgentContext context = new AssistantAgentContext();
        context.setSuggestedScript(buildScript(
            "image-search-demo",
            "使用演示图片检索球员",
            Arrays.asList(
                buildStep("navigate", "智能检索页", buildPayload(null, "/reid/smart-search", null, null, null, null, null)),
                buildStep("load_builtin_asset", "演示球员图片", buildPayload("reid-image-search", null, null, null, null, "reid-demo-image", null)),
                buildStep("trigger_button", "开始检索按钮", buildPayload("reid-image-search", null, null, null, null, null, "search-button")),
                buildStep("navigate", "不应继续的页面跳转", buildPayload(null, "/basketball/shot-chart", null, null, null, null, null))
            )
        ));

        RestrictedAgentPlan plan = planner.plan(context);

        assertNotNull(plan);
        assertEquals("image-search-demo", plan.getSceneKey());
        assertEquals("使用演示图片检索球员", plan.getSummary());
        assertEquals(3, plan.getActions().size());
        assertEquals("act-1", plan.getActions().get(0).getActionId());
        assertEquals("navigate", plan.getActions().get(0).getKind());
        assertEquals("/reid/smart-search", plan.getActions().get(0).getPayload().getRoute());
        assertEquals("load_builtin_asset", plan.getActions().get(1).getKind());
        assertEquals("reid-demo-image", plan.getActions().get(1).getPayload().getAssetKey());
        assertEquals("highlight", plan.getActions().get(2).getKind());
        assertEquals("search-button", plan.getActions().get(2).getPayload().getTargetKey());
        assertTrue(plan.getActions().get(2).getSummary().contains("手动点击"));
    }

    @Test
    void plan_shouldKeepWhitelistedReadOnlyButtonAction()
    {
        AssistantAgentContext context = new AssistantAgentContext();
        context.setSuggestedScript(buildScript(
            "shot-chart-view",
            "查看投篮热图",
            Collections.singletonList(buildStep("trigger_button", "读取热图",
                buildPayload("shot-chart", null, null, null, null, null, "load-heatmap-btn")))
        ));

        RestrictedAgentPlan plan = planner.plan(context);

        assertNotNull(plan);
        assertEquals(1, plan.getActions().size());
        assertEquals("trigger_button", plan.getActions().get(0).getKind());
        assertEquals("load-heatmap-btn", plan.getActions().get(0).getPayload().getButtonKey());
    }

    @Test
    void plan_shouldBuildImageSearchFallbackPlanFromAttachmentIntent()
    {
        AssistantAgentContext context = new AssistantAgentContext();
        context.setUserAttachments(Collections.singletonList(buildImageAttachment()));
        context.setMatchedCapabilities(Collections.singletonList("reid-image-search"));
        context.setAttachmentIntent(buildAttachmentIntent("image-player-search"));

        RestrictedAgentPlan plan = planner.plan(context);

        assertNotNull(plan);
        assertEquals("image-search-user", plan.getSceneKey());
        assertEquals("使用用户上传的图片检索球员", plan.getSummary());
        assertEquals(4, plan.getActions().size());
        assertEquals("upload_user_asset", plan.getActions().get(2).getKind());
        assertEquals("player.png", plan.getActions().get(2).getPayload().getFileName());
        assertEquals("attachment-image-1", plan.getActions().get(2).getPayload().getAttachmentId());
        assertEquals("search-button", plan.getActions().get(3).getPayload().getTargetKey());
    }

    @Test
    void plan_shouldAugmentImageSearchUserScriptWithUploadAction()
    {
        AssistantAgentContext context = new AssistantAgentContext();
        context.setSuggestedScript(buildScript(
            "image-search-user",
            "使用用户上传的图片检索球员",
            Arrays.asList(
                buildStep("navigate", "智能检索页", buildPayload(null, "/reid/smart-search", null, null, null, null, null)),
                buildStep("highlight", "上传区域", buildPayload("reid-image-search", null, "upload-dropzone", null, null, null, null)),
                buildStep("trigger_button", "开始检索按钮", buildPayload("reid-image-search", null, null, null, null, null, "search-button")),
                buildStep("scroll_into_view", "结果区域", buildPayload("reid-image-search", null, "result-panel", null, null, null, null)),
                buildStep("highlight", "Top 1 匹配结果", buildPayload("reid-image-search", null, "result-top1", null, null, null, null))
            )
        ));
        context.setUserAttachments(Collections.singletonList(buildImageAttachment()));
        context.setMatchedCapabilities(Collections.singletonList("reid-image-search"));
        context.setAttachmentIntent(buildAttachmentIntent("image-player-search"));

        RestrictedAgentPlan plan = planner.plan(context);

        assertNotNull(plan);
        assertEquals("image-search-user", plan.getSceneKey());
        assertEquals(4, plan.getActions().size());
        assertEquals("upload_user_asset", plan.getActions().get(2).getKind());
        assertEquals("attachment-image-1", plan.getActions().get(2).getPayload().getAttachmentId());
        assertEquals("player.png", plan.getActions().get(2).getPayload().getFileName());
    }



    @Test
    void plan_shouldBuildShotChartFallbackPlanFromMatchedCapability()
    {
        AssistantAgentContext context = new AssistantAgentContext();
        context.setMatchedCapabilities(Collections.singletonList("shot-chart-view"));

        RestrictedAgentPlan plan = planner.plan(context);

        assertNotNull(plan);
        assertEquals("shot-chart-view", plan.getSceneKey());
        assertEquals(6, plan.getActions().size());
        assertEquals("navigate", plan.getActions().get(0).getKind());
        assertEquals("/basketball/shot-chart", plan.getActions().get(0).getPayload().getRoute());
        assertEquals("load-heatmap-btn", plan.getActions().get(2).getPayload().getButtonKey());
    }

    @Test
    void plan_shouldReturnNullWhenSuggestedScriptAndFallbackSignalsMissing()
    {
        assertNull(planner.plan(new AssistantAgentContext()));
    }

    private AssistantSuggestedScript buildScript(String scriptKey, String goal, List<AssistantSuggestedActionStep> steps)
    {
        AssistantSuggestedScript script = new AssistantSuggestedScript();
        script.setScriptKey(scriptKey);
        script.setGoal(goal);
        script.setSteps(steps);
        return script;
    }

    private AssistantSuggestedActionStep buildStep(String action, String summary, AssistantSuggestedActionPayload payload)
    {
        AssistantSuggestedActionStep step = new AssistantSuggestedActionStep();
        step.setAction(action);
        step.setSummary(summary);
        step.setPayload(payload);
        return step;
    }

    private AssistantSuggestedActionPayload buildPayload(String pageKey, String route, String targetKey,
                                                         String fieldKey, String value, String assetKey,
                                                         String buttonKey)
    {
        AssistantSuggestedActionPayload payload = new AssistantSuggestedActionPayload();
        payload.setPageKey(pageKey);
        payload.setRoute(route);
        payload.setTargetKey(targetKey);
        payload.setFieldKey(fieldKey);
        payload.setValue(value);
        payload.setAssetKey(assetKey);
        payload.setButtonKey(buttonKey);
        return payload;
    }

    private AssistantUserAttachment buildImageAttachment()
    {
        AssistantUserAttachment attachment = new AssistantUserAttachment();
        attachment.setAttachmentId("attachment-image-1");
        attachment.setName("player.png");
        attachment.setKind("image");
        attachment.setMimeType("image/png");
        attachment.setSize(1024L);
        return attachment;
    }

    private AssistantAttachmentIntent buildAttachmentIntent(String mode)
    {
        AssistantAttachmentIntent intent = new AssistantAttachmentIntent();
        intent.setMode(mode);
        intent.setReason("用户已上传图片并直接要求搜索球员");
        intent.setGuidance("优先执行单图搜球员");
        return intent;
    }

    private boolean hasBuiltinAsset(List<AssistantActionStep> actions, String assetKey)
    {
        for (AssistantActionStep action : actions)
        {
            if (action != null
                && action.getPayload() != null
                && assetKey.equals(action.getPayload().getAssetKey()))
            {
                return true;
            }
        }
        return false;
    }
}
