package hoop.ballshow.ai.cache.support;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AiContentTextSupportTest
{
    @Test
    void calculateSimilarity_shouldRecognizeClosePrompts()
    {
        double similarity = AiContentTextSupport.calculateSimilarity(
            "生成一段热血篮球集锦视频",
            "请生成热血风格的篮球集锦视频"
        );

        assertTrue(similarity >= 0.45d);
    }

    @Test
    void calculateSimilarity_shouldSeparateDifferentPrompts()
    {
        double similarity = AiContentTextSupport.calculateSimilarity(
            "生成球员赛季球探报告",
            "上传照片生成二次元头像"
        );

        assertFalse(similarity >= 0.45d);
    }
}
