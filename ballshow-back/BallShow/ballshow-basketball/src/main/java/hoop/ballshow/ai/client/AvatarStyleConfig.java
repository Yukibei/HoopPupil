package hoop.ballshow.ai.client;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * AI头像风格配置：每种风格对应独立的 prompt 和 strength
 *
 * @author ballshow
 * @date 2026-03-18
 */
public final class AvatarStyleConfig
{
    private final String prompt;
    private final double strength;

    public AvatarStyleConfig(String prompt, double strength)
    {
        this.prompt = prompt;
        this.strength = strength;
    }

    public String getPrompt() { return prompt; }
    public double getStrength() { return strength; }

    /** 默认回退配置 */
    private static final AvatarStyleConfig DEFAULT = new AvatarStyleConfig(
            "保留人物五官与篮球身份感，转换成适合社交头像的篮球漫画风格头像。", 0.72);

    /** 全部风格配置（不可变） */
    private static final Map<String, AvatarStyleConfig> CONFIG_MAP;

    static
    {
        Map<String, AvatarStyleConfig> map = new LinkedHashMap<>();

        map.put("slam_dunk", new AvatarStyleConfig(
                "将这张人物照片转换为《灌篮高手》井上雄彦手绘漫画风格的篮球头像。"
                + "要求：保留人物的脸型轮廓、五官比例和发型特征，确保可辨识；"
                + "使用粗黑色线稿勾勒面部和身体轮廓，线条有力且流畅；"
                + "高饱和度赛璐璐上色，皮肤暖橘色调，头发保留原色但增加漫画光泽；"
                + "人物穿着红白配色篮球球衣；背景为球馆顶灯光晕的虚化暖光；"
                + "构图为肩部以上特写，微仰视角，眼神坚定自信；"
                + "整体质感接近 90 年代日本运动漫画封面印刷风格。",
                0.70));

        map.put("kuroko", new AvatarStyleConfig(
                "将这张人物照片转换为《黑子的篮球》风格的篮球头像。"
                + "要求：保留人物五官和发型特征，确保可辨识；"
                + "使用精致细腻的线稿，线条纤细锐利；"
                + "整体色调偏冷，以深蓝、靛青、冰白为主色调；"
                + "人物面部增加高光反射效果，眼睛有锐利光芒；"
                + "背景为深色球场，加入放射状速度线和聚光灯光柱；"
                + "人物穿着蓝白配色篮球球衣；"
                + "构图为半身特写，略带侧面角度，表情冷峻专注；"
                + "整体呈现竞技对决氛围，画面有紧张感和压迫感。",
                0.72));

        map.put("youth", new AvatarStyleConfig(
                "将这张人物照片转换为校园篮球青春风格的头像。"
                + "要求：保留人物面部特征和发型，面容更加阳光清爽；"
                + "画风接近日系轻小说插画或青春电影海报；"
                + "使用暖色胶片色调，略带柔焦光晕和镜头眩光；"
                + "人物穿着白绿配色的校队篮球服；"
                + "背景为阳光透过窗户洒入的体育馆，可见木地板纹理；"
                + "构图为肩部以上，微笑或自信表情；"
                + "整体氛围温暖、青春、充满活力。",
                0.68));

        map.put("nba_2k", new AvatarStyleConfig(
                "将这张人物照片转换为 NBA 2K 游戏宣传海报风格的篮球头像。"
                + "要求：保留人物面部辨识度和发型，但质感提升至商业摄影级别；"
                + "使用专业体育摄影布光：侧面主光 + 背部轮廓光 + 金属色边缘光；"
                + "皮肤质感细腻有光泽，高对比度，影调厚重；"
                + "人物穿着深色篮球球衣，面料纹理清晰可见；"
                + "背景为纯黑或深色渐变，带有微妙的烟雾或粒子效果；"
                + "构图为胸部以上特写，低角度仰拍，表情霸气；"
                + "整体呈现 AAA 级游戏封面或球星海报的商业大片质感。",
                0.65));

        map.put("chibi", new AvatarStyleConfig(
                "将这张人物照片转换为 Q 版赛璐璐风格的可爱篮球卡通头像。"
                + "要求：头身比例为 2:1 到 2.5:1 的大头娃娃比例，头部圆润饱满；"
                + "五官简化但保留原人物的发色、发型轮廓和肤色特征；"
                + "眼睛放大为圆润的卡通大眼，带有高光点；鼻子简化为小点，嘴巴小巧微笑；"
                + "身体缩小为短粗可爱的 Q 版比例，穿着篮球球衣，球衣颜色鲜艳；"
                + "双手持篮球或做投篮姿势；"
                + "使用清爽明亮的配色方案，无描边或极细描边；"
                + "背景为纯色或简单几何图案（星星、爱心、篮球元素）；"
                + "整体风格类似 LINE 贴纸或手机游戏角色立绘，适合做社交头像。",
                0.82));

        CONFIG_MAP = Collections.unmodifiableMap(map);
    }

    public static AvatarStyleConfig get(String style)
    {
        return CONFIG_MAP.getOrDefault(style, DEFAULT);
    }

    public static String getPromptByStyle(String style)
    {
        return get(style).getPrompt();
    }

    public static boolean isSupported(String style)
    {
        return CONFIG_MAP.containsKey(style);
    }

    /** 球队中文名映射 */
    private static final Map<String, String> TEAM_NAME_MAP;

    static
    {
        Map<String, String> tm = new LinkedHashMap<>();
        tm.put("lakers", "洛杉矶湖人队（紫金配色）");
        tm.put("celtics", "波士顿凯尔特人队（绿白配色）");
        tm.put("warriors", "金州勇士队（蓝黄配色）");
        tm.put("bulls", "芝加哥公牛队（红黑配色）");
        tm.put("nets", "布鲁克林篮网队（黑白配色）");
        tm.put("heat", "迈阿密热火队（红黑金配色）");
        TEAM_NAME_MAP = Collections.unmodifiableMap(tm);
    }

    /**
     * 构建球衣生成 prompt
     */
    public static AvatarStyleConfig buildJerseyConfig(String team, Integer number, String name)
    {
        String teamDesc = TEAM_NAME_MAP.getOrDefault(team, "NBA球队");
        String numStr = number != null ? String.valueOf(number) : "23";
        String nameStr = (name != null && !name.trim().isEmpty()) ? name.trim() : "PLAYER";

        String prompt = "在保持人物面部、发型和整体画风不变的前提下，"
                + "将人物的上身服装替换为" + teamDesc + "的官方篮球球衣。"
                + "球衣正面印有号码 " + numStr + "，字体为粗体运动字体；"
                + "球衣配色严格按照该球队的官方主场球衣颜色；"
                + "球衣面料呈现真实的网眼透气质感，有自然的衣物褶皱；"
                + "球衣领口为圆领或V领运动款式；"
                + "不改变人物的脸部、表情、发型和背景；"
                + "整体画面风格和色调与原图保持一致。";
        return new AvatarStyleConfig(prompt, 0.58);
    }

    public static boolean isSupportedTeam(String team)
    {
        return TEAM_NAME_MAP.containsKey(team);
    }

    private AvatarStyleConfig() { this("", 0); }
}
