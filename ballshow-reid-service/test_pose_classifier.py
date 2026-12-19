import unittest

from app.pose.classifier import ActionClassifier
from app.pose.matcher import StarMatcher
from app.pose.schemas import Keypoint
from app.pose.schemas import StarTemplate


def make_keypoints(values: dict[str, tuple[float, float, float]]) -> list[Keypoint]:
    order = [
        "nose", "left_eye", "right_eye", "left_ear", "right_ear",
        "left_shoulder", "right_shoulder", "left_elbow", "right_elbow",
        "left_wrist", "right_wrist", "left_hip", "right_hip",
        "left_knee", "right_knee", "left_ankle", "right_ankle",
    ]
    return [
        Keypoint(name=name, x=values[name][0], y=values[name][1], confidence=values[name][2])
        for name in order
    ]


POSE_MATCHER_KEYPOINT_ORDER = [
    "nose", "left_eye", "right_eye", "left_ear", "right_ear",
    "left_shoulder", "right_shoulder", "left_elbow", "right_elbow",
    "left_wrist", "right_wrist", "left_hip", "right_hip",
    "left_knee", "right_knee", "left_ankle", "right_ankle",
]

POSE_A = [
    (0.50, 0.10), (0.47, 0.09), (0.53, 0.09), (0.44, 0.10), (0.56, 0.10),
    (0.42, 0.24), (0.58, 0.24), (0.36, 0.16), (0.66, 0.19), (0.31, 0.12),
    (0.74, 0.11), (0.45, 0.48), (0.55, 0.48), (0.43, 0.72), (0.57, 0.68),
    (0.40, 0.94), (0.60, 0.90),
]

POSE_B = [
    (0.50, 0.10), (0.47, 0.09), (0.53, 0.09), (0.44, 0.10), (0.56, 0.10),
    (0.42, 0.24), (0.58, 0.24), (0.38, 0.35), (0.62, 0.35), (0.36, 0.52),
    (0.64, 0.52), (0.45, 0.48), (0.55, 0.48), (0.43, 0.72), (0.57, 0.72),
    (0.41, 0.95), (0.59, 0.95),
]


def make_pose_keypoints(points: list[tuple[float, float]]) -> list[Keypoint]:
    return [
        Keypoint(name=POSE_MATCHER_KEYPOINT_ORDER[idx], x=x, y=y, confidence=1.0)
        for idx, (x, y) in enumerate(points)
    ]


def transform_pose(points: list[tuple[float, float]], scale: float, dx: float, dy: float) -> list[tuple[float, float]]:
    return [(x * scale + dx, y * scale + dy) for x, y in points]


class PoseClassifierTest(unittest.TestCase):
    def test_layup_pose_is_not_misclassified_as_pass(self) -> None:
        classifier = ActionClassifier()
        keypoints = make_keypoints({
            "nose": (0.4020, 0.5319, 0.9961),
            "left_eye": (0.4151, 0.5263, 0.9968),
            "right_eye": (0.4155, 0.5257, 0.9987),
            "left_ear": (0.4308, 0.5337, 0.9981),
            "right_ear": (0.4326, 0.5341, 0.9981),
            "left_shoulder": (0.4211, 0.5713, 0.9997),
            "right_shoulder": (0.4313, 0.5747, 0.9977),
            "left_elbow": (0.3249, 0.5736, 0.9700),
            "right_elbow": (0.4388, 0.6316, 0.0046),
            "left_wrist": (0.2729, 0.5367, 0.9719),
            "right_wrist": (0.4169, 0.6792, 0.0093),
            "left_hip": (0.4544, 0.6970, 1.0000),
            "right_hip": (0.4419, 0.6865, 0.9999),
            "left_knee": (0.4790, 0.7810, 0.9444),
            "right_knee": (0.3176, 0.6898, 0.3741),
            "left_ankle": (0.5249, 0.8600, 0.9623),
            "right_ankle": (0.3970, 0.7308, 0.3661),
        })

        result = classifier.classify(keypoints)

        self.assertEqual("layup", result.action_type)

    def test_pass_pose_is_not_misclassified_as_layup(self) -> None:
        classifier = ActionClassifier()
        keypoints = make_keypoints({
            "nose": (0.5, 0.3, 0.95),
            "left_eye": (0.48, 0.28, 0.95),
            "right_eye": (0.52, 0.28, 0.95),
            "left_ear": (0.45, 0.32, 0.95),
            "right_ear": (0.55, 0.32, 0.95),
            "left_shoulder": (0.42, 0.45, 0.98),
            "right_shoulder": (0.58, 0.45, 0.98),
            "left_elbow": (0.35, 0.55, 0.95),
            "right_elbow": (0.65, 0.55, 0.95),
            "left_wrist": (0.40, 0.60, 0.95),
            "right_wrist": (0.60, 0.60, 0.95),
            "left_hip": (0.45, 0.75, 0.98),
            "right_hip": (0.55, 0.75, 0.98),
            "left_knee": (0.45, 0.88, 0.95),
            "right_knee": (0.55, 0.88, 0.95),
            "left_ankle": (0.45, 1.0, 0.95),
            "right_ankle": (0.55, 1.0, 0.95),
        })

        result = classifier.classify(keypoints)

        self.assertEqual("pass", result.action_type)

    def test_shoot_pose_is_not_misclassified_as_layup(self) -> None:
        classifier = ActionClassifier()
        keypoints = make_keypoints({
            "nose": (0.5, 0.35, 0.95),
            "left_eye": (0.48, 0.33, 0.95),
            "right_eye": (0.52, 0.33, 0.95),
            "left_ear": (0.45, 0.37, 0.95),
            "right_ear": (0.55, 0.37, 0.95),
            "left_shoulder": (0.42, 0.50, 0.98),
            "right_shoulder": (0.58, 0.50, 0.98),
            "left_elbow": (0.40, 0.42, 0.95),
            "right_elbow": (0.60, 0.42, 0.95),
            "left_wrist": (0.42, 0.38, 0.95),
            "right_wrist": (0.58, 0.38, 0.95),
            "left_hip": (0.45, 0.75, 0.98),
            "right_hip": (0.55, 0.75, 0.98),
            "left_knee": (0.45, 0.88, 0.95),
            "right_knee": (0.55, 0.88, 0.95),
            "left_ankle": (0.45, 1.0, 0.95),
            "right_ankle": (0.55, 1.0, 0.95),
        })

        result = classifier.classify(keypoints)

        self.assertEqual("shoot", result.action_type)


class PoseMatcherSimilarityTest(unittest.TestCase):
    def test_matcher_is_robust_to_translation_and_scale(self) -> None:
        matcher = StarMatcher(top_k=1)
        template = StarTemplate(
            star_name="Stephen Curry",
            action_type="shoot",
            template_img="",
            keypoints=make_pose_keypoints(POSE_A),
        )
        user_keypoints = make_pose_keypoints(transform_pose(POSE_A, scale=0.34, dx=0.18, dy=0.22))

        result = matcher.match(user_keypoints, [template], action_type="shoot")[0]

        self.assertGreater(result.similarity, 0.9)

    def test_matcher_prefers_pose_shape_over_screen_position(self) -> None:
        matcher = StarMatcher(top_k=2)
        templates = [
            StarTemplate(
                star_name="Stephen Curry",
                action_type="shoot",
                template_img="",
                keypoints=make_pose_keypoints(POSE_A),
            ),
            StarTemplate(
                star_name="LeBron James",
                action_type="shoot",
                template_img="",
                keypoints=make_pose_keypoints(POSE_B),
            ),
        ]
        user_keypoints = make_pose_keypoints(transform_pose(POSE_A, scale=0.28, dx=0.26, dy=0.30))

        results = matcher.match(user_keypoints, templates, action_type="shoot")

        self.assertEqual("Stephen Curry", results[0].star_name)
        self.assertGreater(results[0].similarity, results[1].similarity)

    def test_matcher_should_dedupe_identical_templates_with_same_action(self) -> None:
        matcher = StarMatcher(top_k=3)
        templates = [
            StarTemplate(
                star_name="Stephen Curry",
                action_type="shoot",
                template_img="/a.png",
                keypoints=make_pose_keypoints(POSE_A),
            ),
            StarTemplate(
                star_name="Kobe Bryant",
                action_type="shoot",
                template_img="/b.png",
                keypoints=make_pose_keypoints(POSE_A),
            ),
            StarTemplate(
                star_name="LeBron James",
                action_type="shoot",
                template_img="/c.png",
                keypoints=make_pose_keypoints(POSE_B),
            ),
        ]
        user_keypoints = make_pose_keypoints(transform_pose(POSE_A, scale=0.3, dx=0.2, dy=0.2))

        results = matcher.match(user_keypoints, templates, action_type="shoot")

        self.assertEqual(2, len(results))
        self.assertEqual("Stephen Curry", results[0].star_name)
        self.assertEqual("LeBron James", results[1].star_name)


if __name__ == "__main__":
    unittest.main()
