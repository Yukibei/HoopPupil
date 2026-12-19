package hoop.ballshow.ai.assistant.agent.guide;

import hoop.ballshow.ai.assistant.agent.AssistantActionPayload;
import hoop.ballshow.ai.assistant.agent.AssistantActionStep;
import hoop.ballshow.ai.assistant.agent.RestrictedAgentPlan;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.Collections;

@Component
public class RestrictedProjectGuideCatalog
{
    private static final String PAGE_HOME = "home-index";
    private static final String PAGE_PROFILE = "user-profile";
    private static final String PAGE_REID = "reid-video-search";
    private static final String PAGE_POSE = "pose-match";
    private static final String PAGE_SHOT_CHART = "shot-chart";
    private static final String PAGE_SHOOTING_LAB = "shooting-lab";
    private static final String PAGE_MARKET = "market";
    private static final String PAGE_COMMUNITY = "community-post";
    private static final String PAGE_TRAINING = "pose-training";
    private static final String PAGE_ANALYZE = "pose-analyze";

    private static final java.util.List<String> GUIDE_FOLLOW_UP = Arrays.asList(
        "试试演示视频检索",
        "试试演示姿态匹配"
    );

    private static final java.util.List<String> EXTENDED_FOLLOW_UP = Arrays.asList(
        "看看球鞋市场",
        "开始互动训练",
        "分析一个动作"
    );

    public RestrictedAgentPlan projectIntro()
    {
        return RestrictedAgentPlan.of(
            "project-intro",
            "我会先概括当前版本的产品能力和可直接演示的链路。",
            "## 这个项目现在能做什么\n"
                + "- **页面导览**：我可以直接带你逛首页和个人中心，逐块高亮重点区域。\n"
                + "- **页面演示与业务技能**：视频检索和姿态匹配保留页面演示；球员数据解读通过助手真实工具执行。\n"
                + "- **演示可视化**：演示过程中会配合虚拟光标、动作解说、Spotlight 聚焦和结果区引导。\n"
                + "- **结果解读**：演示跑完后，我会继续解释时间线、姿态匹配结果或报告评分，不只停在点完按钮。\n"
                + "- **下一步推荐**：当前链路结束后，我还会给你推荐下一条适合继续体验的功能。\n"
                + "- **兜底回放**：即使后端接口波动，核心演示也可以用预置结果回放，保证答辩不断链。\n\n"
                + "如果你要现场看效果，直接告诉我想先看哪条链路。",
            Collections.<AssistantActionStep>emptyList(),
            Arrays.asList(
                "带我逛逛首页",
                "演示视频检索",
                "演示姿态匹配",
                "查询球员赛季数据"
            )
        );
    }

    public RestrictedAgentPlan homeGuide()
    {
        return RestrictedAgentPlan.of(
            "home-guide",
            "我会先带你打开首页，后续可以继续补充首页重点区域导览。",
            "我先带你进入 BallShow 首页。这里是项目能力总览入口，后面我还可以继续带你看首页的快捷能力区、核心展示区和热门内容区。",
            Arrays.asList(
                navigate("home-nav", PAGE_HOME, "/index", "打开首页"),
                highlight("home-quick-keys-highlight", PAGE_HOME, "home-quick-keys", "高亮首页快捷入口"),
                highlight("home-showcase-highlight", PAGE_HOME, "home-showcase", "高亮首页核心展示区"),
                highlight("home-hot-post-highlight", PAGE_HOME, "home-hot-post-card", "高亮首页热门内容卡片")
            ),
            GUIDE_FOLLOW_UP
        );
    }

    public RestrictedAgentPlan profileGuide()
    {
        return RestrictedAgentPlan.of(
            "profile-guide",
            "我会先带你进入个人中心，后续可以继续补充卡片区导览。",
            "我先带你进入个人中心。这里集中展示基础资料、账号安全和第三方登录信息，后面我可以继续带你逐块查看。",
            Arrays.asList(
                navigate("profile-nav", PAGE_PROFILE, "/user/profile", "打开个人中心"),
                highlight("profile-backdrop-highlight", PAGE_PROFILE, "profile-liquid-backdrop", "高亮个人中心液态背景"),
                highlight("profile-main-highlight", PAGE_PROFILE, "profile-main-card", "高亮个人中心主卡片"),
                highlight("profile-security-highlight", PAGE_PROFILE, "profile-security-card", "高亮账号安全区"),
                highlight("profile-social-highlight", PAGE_PROFILE, "profile-social-card", "高亮第三方登录区域")
            ),
            GUIDE_FOLLOW_UP
        );
    }

    public RestrictedAgentPlan videoSearchGuide()
    {
        return RestrictedAgentPlan.of(
            "video-search-guide",
            "我会打开视频检索页，并依次标出上传区、抽帧设置和检索按钮。",
            "视频检索的使用顺序很简单：先上传比赛视频，再设置抽帧间隔，最后点击开始检索。等结果生成后，你可以继续查看时间线和识别片段。",
            Arrays.asList(
                navigate("guide-reid-nav", PAGE_REID, "/reid/video-search", "打开视频检索页面"),
                scroll("guide-reid-upload-scroll", PAGE_REID, "upload-dropzone", "滚动到视频上传区"),
                highlight("guide-reid-upload-highlight", PAGE_REID, "upload-dropzone", "高亮视频上传区"),
                highlight("guide-reid-frame-highlight", PAGE_REID, "frame-interval-select", "高亮抽帧设置"),
                highlight("guide-reid-submit-highlight", PAGE_REID, "submit-button", "高亮开始检索按钮")
            ),
            GUIDE_FOLLOW_UP
        );
    }

    public RestrictedAgentPlan poseMatchGuide()
    {
        return RestrictedAgentPlan.of(
            "pose-match-guide",
            "我会打开姿态匹配页，并依次标出模式切换、上传区和匹配按钮。",
            "姿态匹配支持图片和视频两种输入。你先确认输入模式，再上传动作素材，最后点击开始匹配，右侧会给出最相近的球星动作结果。",
            Arrays.asList(
                navigate("guide-pose-nav", PAGE_POSE, "/ai-pose/match", "打开姿态匹配页面"),
                scroll("guide-pose-upload-scroll", PAGE_POSE, "upload-dropzone", "滚动到姿态上传区"),
                highlight("guide-pose-mode-highlight", PAGE_POSE, "mode-toggle", "高亮输入模式切换"),
                highlight("guide-pose-upload-highlight", PAGE_POSE, "upload-dropzone", "高亮姿态上传区"),
                highlight("guide-pose-submit-highlight", PAGE_POSE, "submit-button", "高亮开始匹配按钮")
            ),
            GUIDE_FOLLOW_UP
        );
    }


    public RestrictedAgentPlan shotChartGuide()
    {
        return RestrictedAgentPlan.of(
            "shot-chart-guide",
            "我会打开投篮热图页，依次标出筛选面板、热图舞台和分区统计。",
            "投篮热图的操作流程：先在筛选面板选择球员/赛季/比赛，点击读取后热图会渲染出投篮分布。下方的分区统计表展示各区域命中率。",
            Arrays.asList(
                navigate("guide-shot-nav", PAGE_SHOT_CHART, "/basketball/shot-chart", "打开投篮热图页"),
                highlight("guide-shot-filter", PAGE_SHOT_CHART, "filter-panel", "高亮筛选面板"),
                highlight("guide-shot-load-btn", PAGE_SHOT_CHART, "load-heatmap-btn", "高亮读取热图按钮"),
                highlight("guide-shot-stage", PAGE_SHOT_CHART, "heatmap-stage", "高亮热图主舞台"),
                scroll("guide-shot-zone-scroll", PAGE_SHOT_CHART, "zone-stats", "滚动到分区统计"),
                highlight("guide-shot-zone", PAGE_SHOT_CHART, "zone-stats", "高亮分区命中率数据")
            ),
            GUIDE_FOLLOW_UP
        );
    }

    public RestrictedAgentPlan shootingLabGuide()
    {
        return RestrictedAgentPlan.of(
            "shooting-lab-guide",
            "我会打开投篮实验室页，依次标出上传区、分析按钮和结果区。",
            "投篮实验室基于 ST-GCN 骨骼分析：先上传投篮视频，系统会抽取骨架关键点并评估动作质量，给出评分和改进建议。",
            Arrays.asList(
                navigate("guide-lab-nav", PAGE_SHOOTING_LAB, "/ai-pose/stgcn", "打开投篮实验室"),
                highlight("guide-lab-upload", PAGE_SHOOTING_LAB, "upload-panel", "高亮视频上传区"),
                highlight("guide-lab-analyze", PAGE_SHOOTING_LAB, "analyze-button", "高亮分析按钮"),
                highlight("guide-lab-result", PAGE_SHOOTING_LAB, "result-panel", "高亮结果展示区")
            ),
            GUIDE_FOLLOW_UP
        );
    }

    public RestrictedAgentPlan marketGuide()
    {
        return RestrictedAgentPlan.of(
            "market-guide",
            "我会打开球鞋市场页，依次标出 Tab 导航、商城列表和发布入口。",
            "球鞋市场包含五个 Tab：商城浏览、我的发布、我的交易、价格走势和 AI 鉴定。在商城 Tab 可以按品牌筛选，发布 Tab 支持上架自己的球鞋。",
            Arrays.asList(
                navigate("guide-market-nav", PAGE_MARKET, "/lifestyle/market", "打开球鞋市场"),
                highlight("guide-market-tabs", PAGE_MARKET, "tab-bar", "高亮功能导航 Tab"),
                highlight("guide-market-shop", PAGE_MARKET, "shop-area", "高亮球鞋商城列表"),
                highlight("guide-market-publish-btn", PAGE_MARKET, "publish-button", "高亮发布球鞋入口")
            ),
            EXTENDED_FOLLOW_UP
        );
    }

    public RestrictedAgentPlan communityGuide()
    {
        return RestrictedAgentPlan.of(
            "community-guide",
            "我会打开社区帖子页，依次标出动态列表、筛选区、热搜榜和专栏区。",
            "社区帖子页分三栏布局：左侧深度专栏、中间实时动态（支持按类型筛选和关注过滤）、右侧实时比分和热搜排行。",
            Arrays.asList(
                navigate("guide-community-nav", PAGE_COMMUNITY, "/community/post", "打开社区帖子页"),
                highlight("guide-community-feed", PAGE_COMMUNITY, "feed-card", "高亮实时动态区"),
                highlight("guide-community-filter", PAGE_COMMUNITY, "filter-panel", "高亮筛选面板"),
                highlight("guide-community-article", PAGE_COMMUNITY, "article-column", "高亮深度专栏"),
                scroll("guide-community-trending-scroll", PAGE_COMMUNITY, "trending-list", "滚动到热搜榜"),
                highlight("guide-community-trending", PAGE_COMMUNITY, "trending-list", "高亮热搜排行")
            ),
            EXTENDED_FOLLOW_UP
        );
    }

    public RestrictedAgentPlan trainingGuide()
    {
        return RestrictedAgentPlan.of(
            "training-guide",
            "我会打开互动训练页，依次标出模式选择、训练画布和控制按钮。",
            "互动训练通过摄像头实时捕捉骨架，支持四种训练模式：运球触点、投篮训练、防守脚步和自由练习。选好模式后点击开始，训练结束会生成评分和连击数据。",
            Arrays.asList(
                navigate("guide-training-nav", PAGE_TRAINING, "/ai-pose/training", "打开互动训练页"),
                highlight("guide-training-config", PAGE_TRAINING, "config-panel", "高亮训练配置面板"),
                highlight("guide-training-modes", PAGE_TRAINING, "mode-grid", "高亮训练模式选择"),
                highlight("guide-training-start", PAGE_TRAINING, "start-button", "高亮开始训练按钮"),
                highlight("guide-training-canvas", PAGE_TRAINING, "training-canvas", "高亮训练画布")
            ),
            EXTENDED_FOLLOW_UP
        );
    }

    public RestrictedAgentPlan analyzeGuide()
    {
        return RestrictedAgentPlan.of(
            "analyze-guide",
            "我会打开动作分析页，依次标出上传区、模式切换和分析按钮。",
            "动作分析支持三种模式：基础分析（单图评分）、增强分析（含生物力学）和视频分析（多帧拆解）。上传素材后点击分析，会输出动作评分、阶段拆解和训练建议。",
            Arrays.asList(
                navigate("guide-analyze-nav", PAGE_ANALYZE, "/ai-pose/analyze", "打开动作分析页"),
                highlight("guide-analyze-mode", PAGE_ANALYZE, "mode-tabs", "高亮分析模式切换"),
                highlight("guide-analyze-upload", PAGE_ANALYZE, "upload-panel", "高亮素材上传区"),
                highlight("guide-analyze-btn", PAGE_ANALYZE, "analyze-button", "高亮开始分析按钮"),
                highlight("guide-analyze-result", PAGE_ANALYZE, "result-panel", "高亮分析结果区")
            ),
            EXTENDED_FOLLOW_UP
        );
    }

    private AssistantActionStep navigate(String actionId, String pageKey, String route, String summary)
    {
        return AssistantActionStep.of(actionId, "navigate", summary, AssistantActionPayload.navigate(pageKey, route));
    }

    private AssistantActionStep highlight(String actionId, String pageKey, String targetKey, String summary)
    {
        return AssistantActionStep.of(actionId, "highlight", summary, AssistantActionPayload.target(pageKey, targetKey));
    }

    private AssistantActionStep scroll(String actionId, String pageKey, String targetKey, String summary)
    {
        return AssistantActionStep.of(actionId, "scroll_into_view", summary, AssistantActionPayload.target(pageKey, targetKey));
    }
}
