# 篮球检测模型

当前默认使用自训练模型 `basketball_detector_full_e5.tflite`。

## 来源

- 训练方式：MediaPipe Model Maker Object Detector
- 模型结构：MobileNetV2 I320 RetinaNet
- 训练轮数：5
- 验证集指标：AP 0.443，AP50 0.621

## 接入说明

- `camera2BallDetector.uts` 默认加载 `basketball_detector_full_e5.tflite`
- 模型类别名必须匹配 `Ball`
- 当前默认置信度阈值为 `0.25`
- 历史备用模型 `efficientdet_lite0.tflite` 已移除，避免 App 云打包资源超过 60 MB
