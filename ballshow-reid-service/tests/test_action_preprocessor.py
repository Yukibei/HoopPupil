"""PP-TSM 视频预处理模块测试。"""
import unittest

import numpy as np

from app.action.video_preprocessor import (
    preprocess_for_tsm,
    preprocess_frame_array,
    sample_frames_tsm,
)


class SampleFramesTsmTest(unittest.TestCase):
    """TSM 分段采样逻辑测试。"""

    def test_empty_input(self) -> None:
        result = sample_frames_tsm([], num_segments=8)
        self.assertEqual(result, [])

    def test_exact_count(self) -> None:
        """帧数恰好等于 num_segments 时原样返回。"""
        frames = [np.zeros((100, 100, 3), dtype=np.uint8) for _ in range(8)]
        result = sample_frames_tsm(frames, num_segments=8)
        self.assertEqual(len(result), 8)

    def test_fewer_than_segments_pads(self) -> None:
        """帧数少于 num_segments 时重复填充到目标数量。"""
        frames = [np.zeros((100, 100, 3), dtype=np.uint8) for _ in range(3)]
        result = sample_frames_tsm(frames, num_segments=8)
        self.assertEqual(len(result), 8)

    def test_more_than_segments_samples(self) -> None:
        """帧数多于 num_segments 时均匀采样。"""
        frames = [np.full((100, 100, 3), i, dtype=np.uint8) for i in range(100)]
        result = sample_frames_tsm(frames, num_segments=8)
        self.assertEqual(len(result), 8)
        # 采样点不应全相同
        pixel_values = [int(f[0, 0, 0]) for f in result]
        self.assertGreater(len(set(pixel_values)), 1)

    def test_single_frame_repeats(self) -> None:
        """单帧输入重复到 num_segments。"""
        frames = [np.ones((50, 50, 3), dtype=np.uint8)]
        result = sample_frames_tsm(frames, num_segments=8)
        self.assertEqual(len(result), 8)
        for f in result:
            np.testing.assert_array_equal(f, frames[0])


class PreprocessForTsmTest(unittest.TestCase):
    """TSM 预处理张量格式测试。"""

    def test_output_shape(self) -> None:
        """输出张量形状应为 (1, num_segments*3, H, W)。"""
        frames = [np.random.randint(0, 255, (200, 300, 3), dtype=np.uint8) for _ in range(8)]
        tensor = preprocess_for_tsm(frames, target_size=(224, 224))
        self.assertEqual(tensor.shape, (1, 24, 224, 224))  # 8 * 3 = 24
        self.assertEqual(tensor.dtype, np.float32)

    def test_imagenet_normalization(self) -> None:
        """归一化后值域应在 [-3, 3] 左右（ImageNet 范围）。"""
        frames = [np.random.randint(0, 255, (100, 100, 3), dtype=np.uint8) for _ in range(4)]
        tensor = preprocess_for_tsm(frames, target_size=(224, 224))
        self.assertGreater(tensor.max(), -5)
        self.assertLess(tensor.max(), 5)

    def test_resize_applied(self) -> None:
        """不同尺寸的输入帧应被 resize 到目标大小。"""
        frames = [np.zeros((50, 80, 3), dtype=np.uint8)]
        tensor = preprocess_for_tsm(frames, target_size=(112, 112))
        self.assertEqual(tensor.shape[-2:], (112, 112))


class PreprocessFrameArrayTest(unittest.TestCase):
    """端到端预处理测试。"""

    def test_full_pipeline(self) -> None:
        """从原始帧到 TSM 输入张量的完整管道。"""
        frames = [np.random.randint(0, 255, (480, 640, 3), dtype=np.uint8) for _ in range(30)]
        tensor = preprocess_frame_array(frames, num_segments=8, target_size=(224, 224))
        self.assertEqual(tensor.shape, (1, 24, 224, 224))
        self.assertEqual(tensor.dtype, np.float32)


if __name__ == "__main__":
    unittest.main()
