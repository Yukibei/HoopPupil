package hoop.ballshow.ai.assistant.agent;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RestrictedDemoScenarioPlannerTest
{
    private final RestrictedDemoScenarioPlanner planner = new RestrictedDemoScenarioPlanner();

    @Test
    void plan_shouldMatchReidScenario()
    {
        RestrictedAgentPlan plan = planner.plan("show me a reid demo");

        assertNotNull(plan);
        assertEquals("reid-video-search", plan.getSceneKey());
        assertEquals(6, plan.getActions().size());
        assertEquals("navigate", plan.getActions().get(0).getKind());
        assertEquals("highlight", plan.getActions().get(2).getKind());
        assertEquals("upload-dropzone", plan.getActions().get(2).getPayload().getTargetKey());
        assertEquals("set_form_value", plan.getActions().get(4).getKind());
        assertEquals("frame-interval-select", plan.getActions().get(4).getPayload().getFieldKey());
        assertEquals("highlight", plan.getActions().get(5).getKind());
        assertEquals("submit-button", plan.getActions().get(5).getPayload().getTargetKey());
        assertTrue(plan.getAssistantReply().toLowerCase().contains("timeline"));
    }

    @Test
    void plan_shouldMatchPoseScenario()
    {
        RestrictedAgentPlan plan = planner.plan("pose demo");

        assertNotNull(plan);
        assertEquals("pose-match", plan.getSceneKey());
        assertEquals(4, plan.getActions().size());
        assertEquals("load_builtin_asset", plan.getActions().get(2).getKind());
        assertEquals("highlight", plan.getActions().get(3).getKind());
        assertEquals("submit-button", plan.getActions().get(3).getPayload().getTargetKey());
        assertTrue(plan.getAssistantReply().toLowerCase().contains("top"));
    }

    @Test
    void standaloneReportDemoIsNotAvailable()
    {
        assertNull(planner.plan("show me an ai scout report demo"));
        assertNull(planner.plan("演示球探报告"));
    }

    @Test
    void plan_shouldReturnNullForNormalQa()
    {
        assertNull(planner.plan("what can the assistant do"));
    }

    @Test
    void plan_shouldHandleUppercaseEnglishKeywords()
    {
        RestrictedAgentPlan plan = planner.plan("show me a REID DEMO");

        assertNotNull(plan);
        assertEquals("reid-video-search", plan.getSceneKey());
    }

    @Test
    void plan_shouldNotMatchGuideTeachingPromptWithoutDemoIntent()
    {
        assertNull(planner.plan("how to use reid search"));
    }

    @Test
    void plan_shouldReturnNullForBlankPrompt()
    {
        assertNull(planner.plan("   "));
    }

    @Test
    void plan_shouldKeepDeterministicPriorityWhenPromptContainsMultipleScenes()
    {
        RestrictedAgentPlan plan = planner.plan("first show pose demo, then show reid demo");

        assertNotNull(plan);
        assertEquals("reid-video-search", plan.getSceneKey());
    }

    @Test
    void reidPlanShouldHaveFollowUpPrompts()
    {
        RestrictedAgentPlan plan = planner.plan("演示视频检索");

        assertNotNull(plan);
        assertNotNull(plan.getFollowUpPrompts());
        assertTrue(!plan.getFollowUpPrompts().isEmpty());
        plan.getFollowUpPrompts().forEach(prompt -> assertTrue(!prompt.contains("视频检索")));
    }

    @Test
    void posePlanShouldHaveFollowUpPrompts()
    {
        RestrictedAgentPlan plan = planner.plan("演示姿态匹配");

        assertNotNull(plan);
        assertNotNull(plan.getFollowUpPrompts());
        assertTrue(!plan.getFollowUpPrompts().isEmpty());
        plan.getFollowUpPrompts().forEach(prompt -> assertTrue(!prompt.contains("姿态匹配")));
    }


}
