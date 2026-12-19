package hoop.ballshow.ai.assistant.agent.guide;

import hoop.ballshow.ai.assistant.agent.RestrictedAgentPlan;
import hoop.ballshow.ai.assistant.agent.support.KeywordMatcher;
import hoop.ballshow.common.utils.StringUtils;
import org.springframework.stereotype.Component;

@Component
public class RestrictedGuideScenarioPlanner
{
    private static final String[] PROJECT_INTENT_KEYWORDS = {
        "介绍", "介绍一下", "能做什么", "做什么", "项目介绍"
    };
    private static final String[] PROJECT_FEATURE_KEYWORDS = {
        "项目", "ballshow", "这个"
    };

    private static final String[] PAGE_GUIDE_INTENT_KEYWORDS = {
        "带我", "逛逛", "导览", "介绍", "有什么功能", "页面功能"
    };
    private static final String[] HOME_FEATURE_KEYWORDS = {
        "首页", "主页", "home"
    };
    private static final String[] PROFILE_FEATURE_KEYWORDS = {
        "个人中心", "profile", "资料页", "我的主页"
    };

    private static final String[] HOW_TO_INTENT_KEYWORDS = {
        "教我", "怎么用", "怎么使用", "如何使用", "如何用", "怎么操作", "如何操作", "使用教学", "教学", "使用方法"
    };
    private static final String[] VIDEO_FEATURE_KEYWORDS = {
        "视频检索", "reid", "搜视频", "视频找人"
    };
    private static final String[] POSE_FEATURE_KEYWORDS = {
        "姿态匹配", "动作匹配", "pose"
    };
    private static final String[] SHOT_CHART_FEATURE_KEYWORDS = {
        "投篮热图", "热图", "热区", "命中率分布"
    };
    private static final String[] SHOOTING_LAB_FEATURE_KEYWORDS = {
        "投篮实验室", "stgcn", "骨骼分析", "投篮分析"
    };
    private static final String[] MARKET_FEATURE_KEYWORDS = {
        "球鞋市场", "球鞋", "买鞋", "卖鞋", "鞋子"
    };
    private static final String[] COMMUNITY_FEATURE_KEYWORDS = {
        "社区", "帖子", "动态", "发帖"
    };
    private static final String[] TRAINING_FEATURE_KEYWORDS = {
        "互动训练", "训练", "摄像头训练", "实时训练"
    };
    private static final String[] ANALYZE_FEATURE_KEYWORDS = {
        "动作分析", "动作拆解", "分析动作"
    };

    private final RestrictedProjectGuideCatalog guideCatalog;

    public RestrictedGuideScenarioPlanner(RestrictedProjectGuideCatalog guideCatalog)
    {
        this.guideCatalog = guideCatalog;
    }

    public RestrictedAgentPlan plan(String userPrompt)
    {
        if (!StringUtils.hasText(userPrompt))
        {
            return null;
        }
        String normalized = KeywordMatcher.normalize(userPrompt);

        // 项目级介绍
        if (KeywordMatcher.matchesAll(normalized, PROJECT_INTENT_KEYWORDS, PROJECT_FEATURE_KEYWORDS))
        {
            return guideCatalog.projectIntro();
        }

        // 页面导览
        if (KeywordMatcher.matchesAll(normalized, PAGE_GUIDE_INTENT_KEYWORDS, HOME_FEATURE_KEYWORDS))
        {
            return guideCatalog.homeGuide();
        }
        if (KeywordMatcher.matchesAll(normalized, PAGE_GUIDE_INTENT_KEYWORDS, PROFILE_FEATURE_KEYWORDS))
        {
            return guideCatalog.profileGuide();
        }
        if (KeywordMatcher.matchesAll(normalized, PAGE_GUIDE_INTENT_KEYWORDS, MARKET_FEATURE_KEYWORDS))
        {
            return guideCatalog.marketGuide();
        }
        if (KeywordMatcher.matchesAll(normalized, PAGE_GUIDE_INTENT_KEYWORDS, COMMUNITY_FEATURE_KEYWORDS))
        {
            return guideCatalog.communityGuide();
        }
        if (KeywordMatcher.matchesAll(normalized, PAGE_GUIDE_INTENT_KEYWORDS, TRAINING_FEATURE_KEYWORDS))
        {
            return guideCatalog.trainingGuide();
        }
        if (KeywordMatcher.matchesAll(normalized, PAGE_GUIDE_INTENT_KEYWORDS, ANALYZE_FEATURE_KEYWORDS))
        {
            return guideCatalog.analyzeGuide();
        }

        // How-to 教学
        if (KeywordMatcher.matchesAll(normalized, HOW_TO_INTENT_KEYWORDS, VIDEO_FEATURE_KEYWORDS))
        {
            return guideCatalog.videoSearchGuide();
        }
        if (KeywordMatcher.matchesAll(normalized, HOW_TO_INTENT_KEYWORDS, POSE_FEATURE_KEYWORDS))
        {
            return guideCatalog.poseMatchGuide();
        }
        if (KeywordMatcher.matchesAll(normalized, HOW_TO_INTENT_KEYWORDS, SHOT_CHART_FEATURE_KEYWORDS))
        {
            return guideCatalog.shotChartGuide();
        }
        if (KeywordMatcher.matchesAll(normalized, HOW_TO_INTENT_KEYWORDS, SHOOTING_LAB_FEATURE_KEYWORDS))
        {
            return guideCatalog.shootingLabGuide();
        }
        if (KeywordMatcher.matchesAll(normalized, HOW_TO_INTENT_KEYWORDS, MARKET_FEATURE_KEYWORDS))
        {
            return guideCatalog.marketGuide();
        }
        if (KeywordMatcher.matchesAll(normalized, HOW_TO_INTENT_KEYWORDS, COMMUNITY_FEATURE_KEYWORDS))
        {
            return guideCatalog.communityGuide();
        }
        if (KeywordMatcher.matchesAll(normalized, HOW_TO_INTENT_KEYWORDS, TRAINING_FEATURE_KEYWORDS))
        {
            return guideCatalog.trainingGuide();
        }
        if (KeywordMatcher.matchesAll(normalized, HOW_TO_INTENT_KEYWORDS, ANALYZE_FEATURE_KEYWORDS))
        {
            return guideCatalog.analyzeGuide();
        }

        return null;
    }
}
