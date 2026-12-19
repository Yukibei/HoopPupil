package hoop.ballshow.ai.assistant.agent;

import hoop.ballshow.ai.assistant.agent.support.KeywordMatcher;
import hoop.ballshow.common.utils.StringUtils;
import org.springframework.stereotype.Component;

import java.util.Arrays;

@Component
public class RestrictedDemoScenarioPlanner
{
    private static final String PAGE_REID = "reid-video-search";
    private static final String PAGE_POSE = "pose-match";
    private static final String PAGE_MARKET = "market";
    private static final String PAGE_COMMUNITY = "community-post";
    private static final String PAGE_TRAINING = "pose-training";
    private static final String PAGE_ANALYZE = "pose-analyze";

    private static final String[] DEMO_KEYWORDS = {
        "演示", "demo", "体验", "演练"
    };
    private static final String[] PAGE_NAVIGATION_KEYWORDS = {
        "打开", "进入", "带我去", "导航到", "去看看", "逛逛"
    };
    private static final String[] DIRECT_RUN_KEYWORDS = {
        "生成", "生成一份", "来一份", "出一份", "跑一份", "做一份", "看一份"
    };
    private static final String[] REID_KEYWORDS = {
        "视频检索", "搜视频", "找视频", "reid", "视频找人"
    };
    private static final String[] POSE_KEYWORDS = {
        "姿态匹配", "动作匹配", "pose", "姿态对比", "匹配动作"
    };
    private static final String[] MARKET_KEYWORDS = {
        "球鞋市场", "看球鞋", "逛鞋", "买鞋", "球鞋商城"
    };
    private static final String[] COMMUNITY_KEYWORDS = {
        "看帖子", "社区动态", "最新动态", "有什么帖子", "热帖"
    };
    private static final String[] TRAINING_KEYWORDS = {
        "开始训练", "互动训练", "摄像头训练", "我要训练", "练一练"
    };
    private static final String[] ANALYZE_KEYWORDS = {
        "分析动作", "动作分析", "动作拆解", "分析投篮"
    };

    private static final java.util.List<String> FOLLOW_UP_REID = Arrays.asList(
        "试试姿态匹配演示", "查询球员赛季数据"
    );
    private static final java.util.List<String> FOLLOW_UP_POSE = Arrays.asList(
        "试试视频检索演示", "查询球员赛季数据"
    );
    private static final java.util.List<String> FOLLOW_UP_MARKET = Arrays.asList(
        "看看社区动态", "开始互动训练"
    );
    private static final java.util.List<String> FOLLOW_UP_COMMUNITY = Arrays.asList(
        "看看球鞋市场", "分析一个动作"
    );
    private static final java.util.List<String> FOLLOW_UP_TRAINING = Arrays.asList(
        "分析一个动作", "试试姿态匹配演示"
    );
    private static final java.util.List<String> FOLLOW_UP_ANALYZE = Arrays.asList(
        "开始互动训练", "试试姿态匹配演示"
    );

    public RestrictedAgentPlan plan(String userPrompt)
    {
        if (!StringUtils.hasText(userPrompt))
        {
            return null;
        }
        String normalized = KeywordMatcher.normalize(userPrompt);

        // 核心三链路
        if (KeywordMatcher.containsAny(normalized, REID_KEYWORDS)
            && KeywordMatcher.containsAny(normalized, DEMO_KEYWORDS))
        {
            return buildReidPlan();
        }
        if (KeywordMatcher.containsAny(normalized, POSE_KEYWORDS)
            && KeywordMatcher.containsAny(normalized, DEMO_KEYWORDS))
        {
            return buildPosePlan();
        }

        // 页面导览只处理明确的导航意图，业务操作交由 Agent 按页面字段规划
        if (KeywordMatcher.containsAny(normalized, MARKET_KEYWORDS)
            && KeywordMatcher.containsAny(normalized, PAGE_NAVIGATION_KEYWORDS))
        {
            return buildMarketPlan();
        }
        if (KeywordMatcher.containsAny(normalized, COMMUNITY_KEYWORDS)
            && KeywordMatcher.containsAny(normalized, PAGE_NAVIGATION_KEYWORDS))
        {
            return buildCommunityPlan();
        }
        if (KeywordMatcher.containsAny(normalized, TRAINING_KEYWORDS)
            && KeywordMatcher.containsAny(normalized, PAGE_NAVIGATION_KEYWORDS))
        {
            return buildTrainingPlan();
        }
        if (KeywordMatcher.containsAny(normalized, ANALYZE_KEYWORDS)
            && (KeywordMatcher.containsAny(normalized, DEMO_KEYWORDS) || KeywordMatcher.containsAny(normalized, DIRECT_RUN_KEYWORDS)))
        {
            return buildAnalyzePlan();
        }

        return null;
    }

    private RestrictedAgentPlan buildReidPlan()
    {
        return RestrictedAgentPlan.of(
            PAGE_REID,
            "我将打开视频检索页并准备演示视频和抽帧参数，提交前由你确认。",
            "已准备好演示视频和抽帧参数。请检查页面内容并亲自点击开始检索；任务提交后再查看时间片段、球员名称和命中置信度。",
            Arrays.asList(
                AssistantActionStep.of("reid-nav", "navigate", "打开视频检索页面",
                    AssistantActionPayload.navigate(PAGE_REID, "/reid/video-search")),
                AssistantActionStep.of("reid-scroll-upload", "scroll_into_view", "滚动到视频上传区",
                    AssistantActionPayload.target(PAGE_REID, "upload-dropzone")),
                AssistantActionStep.of("reid-highlight-upload", "highlight", "高亮视频上传区",
                    AssistantActionPayload.target(PAGE_REID, "upload-dropzone")),
                AssistantActionStep.of("reid-asset", "load_builtin_asset", "将演示视频放入上传区",
                    AssistantActionPayload.asset(PAGE_REID, "reid-demo-video")),
                AssistantActionStep.of("reid-frame", "set_form_value", "将抽帧间隔设置为 30 帧",
                    AssistantActionPayload.field(PAGE_REID, "frame-interval-select", "30")),
                AssistantActionStep.of("reid-confirm-submit", "highlight", "检查参数后手动点击开始检索",
                    AssistantActionPayload.target(PAGE_REID, "submit-button"))
            ),
            FOLLOW_UP_REID
        );
    }

    private RestrictedAgentPlan buildPosePlan()
    {
        return RestrictedAgentPlan.of(
            PAGE_POSE,
            "我将打开姿态匹配页并准备演示图片，匹配任务由你确认后提交。",
            "已准备好内置动作图片。请检查图片和页面参数，再亲自点击开始匹配；提交后可查看 Top 相似球员、相似度和关键点对齐效果。",
            Arrays.asList(
                AssistantActionStep.of("pose-nav", "navigate", "打开姿态匹配页面",
                    AssistantActionPayload.navigate(PAGE_POSE, "/ai-pose/match")),
                AssistantActionStep.of("pose-mode", "set_form_value", "切换为图片模式",
                    AssistantActionPayload.field(PAGE_POSE, "mode-toggle", "image")),
                AssistantActionStep.of("pose-asset", "load_builtin_asset", "加载内置姿态图片",
                    AssistantActionPayload.asset(PAGE_POSE, "pose-match-image")),
                AssistantActionStep.of("pose-confirm-submit", "highlight", "检查图片和参数后手动点击开始匹配",
                    AssistantActionPayload.target(PAGE_POSE, "submit-button"))
            ),
            FOLLOW_UP_POSE
        );
    }


    private RestrictedAgentPlan buildMarketPlan()
    {
        return RestrictedAgentPlan.of(
            PAGE_MARKET,
            "我将打开球鞋市场页，展示商城列表和功能导航。",
            "已进入球鞋市场。这里有五个功能区：球鞋商城、我的发布、我的交易、价格走势和 AI 鉴定。你可以浏览商城或发布自己的球鞋。",
            Arrays.asList(
                AssistantActionStep.of("market-nav", "navigate", "打开球鞋市场",
                    AssistantActionPayload.navigate(PAGE_MARKET, "/lifestyle/market")),
                AssistantActionStep.of("market-tabs", "highlight", "高亮功能导航",
                    AssistantActionPayload.target(PAGE_MARKET, "tab-bar")),
                AssistantActionStep.of("market-shop", "highlight", "高亮球鞋商城",
                    AssistantActionPayload.target(PAGE_MARKET, "shop-area"))
            ),
            FOLLOW_UP_MARKET
        );
    }

    private RestrictedAgentPlan buildCommunityPlan()
    {
        return RestrictedAgentPlan.of(
            PAGE_COMMUNITY,
            "我将打开社区帖子页，展示实时动态和热搜排行。",
            "已进入社区帖子。中间列是实时动态，右侧有实时比分和热搜排行，左侧是深度专栏。你可以按类型筛选或搜索关键词。",
            Arrays.asList(
                AssistantActionStep.of("community-nav", "navigate", "打开社区帖子页",
                    AssistantActionPayload.navigate(PAGE_COMMUNITY, "/community/post")),
                AssistantActionStep.of("community-feed", "highlight", "高亮实时动态",
                    AssistantActionPayload.target(PAGE_COMMUNITY, "feed-card")),
                AssistantActionStep.of("community-list", "scroll_into_view", "滚动到帖子列表",
                    AssistantActionPayload.target(PAGE_COMMUNITY, "post-list")),
                AssistantActionStep.of("community-trending", "highlight", "高亮热搜排行",
                    AssistantActionPayload.target(PAGE_COMMUNITY, "trending-list"))
            ),
            FOLLOW_UP_COMMUNITY
        );
    }

    private RestrictedAgentPlan buildTrainingPlan()
    {
        return RestrictedAgentPlan.of(
            PAGE_TRAINING,
            "我将打开互动训练页，展示训练模式选择和操作面板。",
            "已进入互动训练。这里有四种训练模式：运球触点、投篮训练、防守脚步、自由练习。选好模式后点击开始，系统会通过摄像头实时捕捉你的骨架进行互动训练。",
            Arrays.asList(
                AssistantActionStep.of("training-nav", "navigate", "打开互动训练页",
                    AssistantActionPayload.navigate(PAGE_TRAINING, "/ai-pose/training")),
                AssistantActionStep.of("training-config", "highlight", "高亮训练配置面板",
                    AssistantActionPayload.target(PAGE_TRAINING, "config-panel")),
                AssistantActionStep.of("training-modes", "highlight", "高亮训练模式选择",
                    AssistantActionPayload.target(PAGE_TRAINING, "mode-grid")),
                AssistantActionStep.of("training-start", "highlight", "高亮开始训练按钮",
                    AssistantActionPayload.target(PAGE_TRAINING, "start-button"))
            ),
            FOLLOW_UP_TRAINING
        );
    }

    private RestrictedAgentPlan buildAnalyzePlan()
    {
        return RestrictedAgentPlan.of(
            PAGE_ANALYZE,
            "我将打开动作分析页并准备演示素材，分析任务由你确认后提交。",
            "已准备好内置动作图片。请检查素材和参数，再亲自点击开始分析；提交后可查看动作评分、阶段拆解和训练建议。",
            Arrays.asList(
                AssistantActionStep.of("analyze-nav", "navigate", "打开动作分析页",
                    AssistantActionPayload.navigate(PAGE_ANALYZE, "/ai-pose/analyze")),
                AssistantActionStep.of("analyze-upload", "highlight", "高亮上传区域",
                    AssistantActionPayload.target(PAGE_ANALYZE, "upload-panel")),
                AssistantActionStep.of("analyze-asset", "load_builtin_asset", "加载演示动作图片",
                    AssistantActionPayload.asset(PAGE_ANALYZE, "pose-analyze-demo-image")),
                AssistantActionStep.of("analyze-confirm-submit", "highlight", "检查素材和参数后手动点击开始分析",
                    AssistantActionPayload.target(PAGE_ANALYZE, "analyze-button"))
            ),
            FOLLOW_UP_ANALYZE
        );
    }
}
