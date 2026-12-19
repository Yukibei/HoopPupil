package hoop.ballshow.ai.assistant.support;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class BallShowProjectKnowledgeTest
{
    @Test
    void knowledgeTextShouldNotBeEmpty()
    {
        String text = BallShowProjectKnowledge.getSystemKnowledge();
        assertNotNull(text);
        assertFalse(text.trim().isEmpty(), "知识文本不能为空");
    }

    @Test
    void knowledgeTextShouldNotExceedMaxLength()
    {
        String text = BallShowProjectKnowledge.getSystemKnowledge();
        assertTrue(text.length() <= 3000,
            "知识文本长度不应超过 3000 字符，当前长度: " + text.length());
    }

    @Test
    void knowledgeTextShouldContainProjectBranding()
    {
        String text = BallShowProjectKnowledge.getSystemKnowledge();
        assertTrue(text.contains("智瞳蓝途"), "缺少项目中文名: 智瞳蓝途");
        assertTrue(text.contains("HOOP PUPIL"), "缺少项目英文名: HOOP PUPIL");
    }

    @Test
    void knowledgeTextShouldContainCoreAlgorithmKeywords()
    {
        String text = BallShowProjectKnowledge.getSystemKnowledge();
        assertTrue(text.contains("TransReID"), "缺少关键词: TransReID");
        assertTrue(text.contains("ViT-Base"), "缺少关键词: ViT-Base");
        assertTrue(text.contains("OAA"), "缺少关键词: OAA");
        assertTrue(text.contains("JerseyLoss"), "缺少关键词: JerseyLoss");
        assertTrue(text.contains("MotionBlur"), "缺少关键词: MotionBlur");
    }

    @Test
    void knowledgeTextShouldContainAblationData()
    {
        String text = BallShowProjectKnowledge.getSystemKnowledge();
        assertTrue(text.contains("88.90%"), "缺少消融实验基线: 88.90%");
        assertTrue(text.contains("91.20%"), "缺少消融实验最终: 91.20%");
        assertTrue(text.contains("Overlapping Stride"), "缺少消融步骤: Overlapping Stride");
    }

    @Test
    void knowledgeTextShouldContainDatasetScale()
    {
        String text = BallShowProjectKnowledge.getSystemKnowledge();
        assertTrue(text.contains("3353"), "缺少数据集规模: 3353 IDs");
        assertTrue(text.contains("22655"), "缺少数据集规模: 22655 imgs");
    }

    @Test
    void knowledgeTextShouldContainPerformanceMetrics()
    {
        String text = BallShowProjectKnowledge.getSystemKnowledge();
        assertTrue(text.contains("91.61%"), "缺少性能指标: mAP 91.61%");
        assertTrue(text.contains("94.40%"), "缺少性能指标: Rank-1 94.40%");
    }

    @Test
    void knowledgeTextShouldContainAllModules()
    {
        String text = BallShowProjectKnowledge.getSystemKnowledge();
        assertTrue(text.contains("视频检索"), "缺少功能模块: 视频检索");
        assertTrue(text.contains("姿态匹配"), "缺少功能模块: 姿态匹配");
        assertTrue(text.contains("球员数据解读"), "缺少功能模块: 球员数据解读");
        assertTrue(text.contains("视频创作"), "缺少功能模块: AI 视频创作");
        assertTrue(text.contains("头像生成"), "缺少功能模块: AI 头像生成");
        assertTrue(text.contains("场地预约"), "缺少功能模块: 场地预约");
    }

    @Test
    void knowledgeTextShouldContainAssistantIdentity()
    {
        String text = BallShowProjectKnowledge.getSystemKnowledge();
        assertTrue(text.contains("小龙虾"), "缺少助手身份: 小龙虾");
    }

    @Test
    void knowledgeTextShouldContainPlatformVision()
    {
        String text = BallShowProjectKnowledge.getSystemKnowledge();
        assertTrue(text.contains("六大"), "缺少平台层次描述");
        assertTrue(text.contains("统一任务"), "缺少统一任务流描述");
        assertTrue(text.contains("uni-app"), "缺少移动端技术: uni-app");
    }

    @Test
    void knowledgeTextShouldContainFeatureDimension()
    {
        String text = BallShowProjectKnowledge.getSystemKnowledge();
        assertTrue(text.contains("3840"), "缺少特征维度: 3840");
        assertTrue(text.contains("256×128"), "缺少输入尺寸: 256×128");
    }

    @Test
    void knowledgeTextShouldContainTrainingEnvironment()
    {
        String text = BallShowProjectKnowledge.getSystemKnowledge();
        assertTrue(text.contains("RTX 4060"), "缺少训练环境: RTX 4060");
        assertTrue(text.contains("CUDA 13.0"), "缺少训练环境: CUDA 13.0");
        assertTrue(text.contains("PyTorch 2.9.1"), "缺少训练环境: PyTorch 2.9.1");
    }
}
