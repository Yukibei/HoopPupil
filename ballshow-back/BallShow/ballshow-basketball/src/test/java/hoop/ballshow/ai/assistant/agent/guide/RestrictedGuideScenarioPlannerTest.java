package hoop.ballshow.ai.assistant.agent.guide;

import hoop.ballshow.ai.assistant.agent.RestrictedAgentPlan;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

class RestrictedGuideScenarioPlannerTest
{
    private final RestrictedGuideScenarioPlanner planner =
        new RestrictedGuideScenarioPlanner(new RestrictedProjectGuideCatalog());

    @Test
    void plan_shouldMatchProjectIntro()
    {
        RestrictedAgentPlan plan = planner.plan("这个项目能做什么");

        assertNotNull(plan);
        assertEquals("project-intro", plan.getSceneKey());
        assertEquals(0, plan.getActions().size());
    }

    @Test
    void plan_shouldMatchHomeGuide()
    {
        RestrictedAgentPlan plan = planner.plan("带我逛逛首页");

        assertNotNull(plan);
        assertEquals("home-guide", plan.getSceneKey());
        assertEquals("/index", plan.getActions().get(0).getPayload().getRoute());
        assertEquals(4, plan.getActions().size());
        assertEquals("home-quick-keys", plan.getActions().get(1).getPayload().getTargetKey());
        assertEquals("home-hot-post-card", plan.getActions().get(3).getPayload().getTargetKey());
    }

    @Test
    void plan_shouldMatchProfileGuide()
    {
        RestrictedAgentPlan plan = planner.plan("带我看个人中心");

        assertNotNull(plan);
        assertEquals("profile-guide", plan.getSceneKey());
        assertEquals("/user/profile", plan.getActions().get(0).getPayload().getRoute());
        assertEquals(5, plan.getActions().size());
        assertEquals("profile-liquid-backdrop", plan.getActions().get(1).getPayload().getTargetKey());
        assertEquals("profile-social-card", plan.getActions().get(4).getPayload().getTargetKey());
    }

    @Test
    void plan_shouldMatchVideoGuide()
    {
        RestrictedAgentPlan plan = planner.plan("教我怎么用视频检索");

        assertNotNull(plan);
        assertEquals("video-search-guide", plan.getSceneKey());
        assertEquals("upload-dropzone", plan.getActions().get(1).getPayload().getTargetKey());
    }

    @Test
    void plan_shouldMatchVideoGuideForNaturalLanguagePrompt()
    {
        RestrictedAgentPlan plan = planner.plan("怎么使用视频检索功能");

        assertNotNull(plan);
        assertEquals("video-search-guide", plan.getSceneKey());
    }

    @Test
    void plan_shouldMatchPoseGuide()
    {
        RestrictedAgentPlan plan = planner.plan("姿态匹配怎么用");

        assertNotNull(plan);
        assertEquals("pose-match-guide", plan.getSceneKey());
        assertEquals("mode-toggle", plan.getActions().get(2).getPayload().getTargetKey());
    }

    @Test
    void plan_shouldMatchPoseGuideForNaturalLanguagePrompt()
    {
        RestrictedAgentPlan plan = planner.plan("如何操作 pose 匹配功能");

        assertNotNull(plan);
        assertEquals("pose-match-guide", plan.getSceneKey());
    }

    @Test
    void standaloneReportGuideIsNotAvailable()
    {
        assertNull(planner.plan("教我怎么生成球探报告"));
        assertNull(planner.plan("球探报告怎么操作"));
    }

    @Test
    void plan_shouldReturnNullForUnknownPrompt()
    {
        assertNull(planner.plan("帮我写一段普通聊天回答"));
    }
}
