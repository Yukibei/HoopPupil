from __future__ import annotations

import re
from dataclasses import dataclass
from difflib import SequenceMatcher
from typing import Mapping, Sequence, cast

from ground_truth import ElementSpec, SampleTruth


FIELD_NAMES = (
    "pageKey",
    "route",
    "title",
    "description",
    "intentTags",
    "parentPageKey",
    "setupSteps",
    "elements",
    "capabilities",
    "scripts",
    "inputSchema",
    "outputSchema",
    "riskAndConfirm",
)


@dataclass(frozen=True)
class SampleScore:
    sample_key: str
    scores: Mapping[str, float]
    notes: Mapping[str, str]

    @property
    def average(self) -> float:
        return round(sum(self.scores.values()) / len(self.scores), 4)


def text_of(value: object) -> str:
    return value if isinstance(value, str) else ""


def bool_of(value: object) -> bool:
    return value if isinstance(value, bool) else False


def mapping_of(value: object) -> Mapping[str, object]:
    return cast(Mapping[str, object], value) if isinstance(value, dict) else {}


def list_of(value: object) -> list[object]:
    return cast(list[object], value) if isinstance(value, list) else []


def normalize(value: str) -> str:
    return re.sub(r"[\s,，。！!？?、:：;；（）()\[\]【】\"'`]+", "", value.lower())


def text_similarity(left: str, right: str) -> float:
    left_norm = normalize(left)
    right_norm = normalize(right)
    if not left_norm and not right_norm:
        return 1.0
    if not left_norm or not right_norm:
        return 0.0
    if left_norm in right_norm or right_norm in left_norm:
        return round(min(len(left_norm), len(right_norm)) / max(len(left_norm), len(right_norm)), 4)
    return round(SequenceMatcher(None, left_norm, right_norm).ratio(), 4)


def best_item_score(expected: str, actual_items: Sequence[str]) -> float:
    if not expected and not actual_items:
        return 1.0
    return max((text_similarity(expected, item) for item in actual_items), default=0.0)


def list_recall(expected: Sequence[str], actual: Sequence[str]) -> float:
    if not expected:
        return 1.0
    return round(sum(best_item_score(item, actual) for item in expected) / len(expected), 4)


def list_precision(expected: Sequence[str], actual: Sequence[str]) -> float:
    if not actual:
        return 1.0 if not expected else 0.0
    return round(sum(best_item_score(item, expected) for item in actual) / len(actual), 4)


def list_f1(expected: Sequence[str], actual: Sequence[str]) -> float:
    recall = list_recall(expected, actual)
    precision = list_precision(expected, actual)
    if recall + precision == 0:
        return 0.0
    return round(2 * recall * precision / (recall + precision), 4)


def flat_strings(value: object) -> list[str]:
    return [text_of(item) for item in list_of(value) if text_of(item)]


def schema_values(schema: Mapping[str, object], key: str) -> list[str]:
    return flat_strings(schema.get(key))


def generated_elements(manifest: Mapping[str, object]) -> list[ElementSpec]:
    items: list[ElementSpec] = []
    for value in mapping_of(manifest.get("elements")).values():
        element = mapping_of(value)
        label = text_of(element.get("label"))
        role = text_of(element.get("role"))
        if role or label:
            items.append(ElementSpec(role=role, label=label))
    return items


def role_score(expected_role: str, actual_role: str) -> float:
    if expected_role == actual_role:
        return 1.0
    compatible = {
        "form": {"textbox", "combobox", "tabs"},
        "tabs": {"button", "tabs"},
        "result": {"result", "list", "display", "upload"},
        "upload": {"upload"},
        "button": {"button", "link"},
        "combobox": {"combobox", "textbox"},
    }
    return 0.65 if actual_role in compatible.get(expected_role, set()) else 0.0


def element_match_score(expected: ElementSpec, actual: ElementSpec) -> float:
    role = role_score(expected.role, actual.role)
    label = text_similarity(expected.label, actual.label)
    return round((role * 0.45) + (label * 0.55), 4)


def element_score(expected: Sequence[ElementSpec], actual: Sequence[ElementSpec]) -> float:
    if not expected:
        return 1.0
    recall = sum(max((element_match_score(item, generated) for generated in actual), default=0.0) for item in expected)
    return round(recall / len(expected), 4)


def capability_groups(manifest: Mapping[str, object]) -> list[str]:
    groups: list[str] = []
    caps = mapping_of(manifest.get("capabilities"))
    for group in ("upload", "forms", "buttons", "results"):
        if list_of(caps.get(group)):
            groups.append(group)
    return groups


def script_actions(manifest: Mapping[str, object]) -> list[str]:
    actions: list[str] = []
    for script in list_of(manifest.get("scripts")):
        for step in list_of(mapping_of(script).get("steps")):
            action = text_of(mapping_of(step).get("action"))
            if action:
                actions.append(action)
    return actions


def trigger_labels(manifest: Mapping[str, object]) -> list[str]:
    labels: list[str] = []
    elements = mapping_of(manifest.get("elements"))
    for script in list_of(manifest.get("scripts")):
        for step in list_of(mapping_of(script).get("steps")):
            step_map = mapping_of(step)
            if text_of(step_map.get("action")) != "trigger_button":
                continue
            payload = mapping_of(step_map.get("payload"))
            button_key = text_of(payload.get("buttonKey"))
            label = text_of(mapping_of(elements.get(button_key)).get("label"))
            labels.append(label or text_of(step_map.get("summary")) or button_key)
    return labels


def setup_actions(manifest: Mapping[str, object]) -> list[str]:
    return [text_of(mapping_of(step).get("action")) for step in list_of(manifest.get("setupSteps"))]


def exact_score(expected: object, actual: object) -> float:
    return 1.0 if expected == actual else 0.0


def schema_score(expected_required: Sequence[str], expected_optional: Sequence[str], actual_schema: Mapping[str, object]) -> float:
    required_score = list_recall(expected_required, schema_values(actual_schema, "required"))
    optional_score = list_recall(expected_optional, schema_values(actual_schema, "optional"))
    return round((required_score * 0.65) + (optional_score * 0.35), 4)


def score_sample(truth: SampleTruth, manifest: Mapping[str, object]) -> SampleScore:
    actual_elements = generated_elements(manifest)
    input_schema = mapping_of(manifest.get("inputSchema"))
    output_schema = mapping_of(manifest.get("outputSchema"))
    scores = {
        "pageKey": exact_score(truth.page_key, text_of(manifest.get("pageKey"))),
        "route": exact_score(truth.route, text_of(manifest.get("route"))),
        "title": text_similarity(truth.title, text_of(manifest.get("title"))),
        "description": text_similarity(truth.description, text_of(manifest.get("description"))),
        "intentTags": list_f1(truth.intent_tags, flat_strings(manifest.get("intentTags"))),
        "parentPageKey": exact_score(truth.parent_page_key, text_of(manifest.get("parentPageKey"))),
        "setupSteps": list_recall(truth.setup_actions, setup_actions(manifest)),
        "elements": element_score(truth.elements, actual_elements),
        "capabilities": list_f1(truth.capability_groups, capability_groups(manifest)),
        "scripts": round(
            (list_recall(truth.script_actions, script_actions(manifest)) * 0.65)
            + (list_recall(truth.trigger_labels, trigger_labels(manifest)) * 0.35),
            4,
        ),
        "inputSchema": schema_score(truth.input_required, truth.input_optional, input_schema),
        "outputSchema": list_recall(truth.output_fields, schema_values(output_schema, "fields")),
        "riskAndConfirm": round(
            (
                exact_score(truth.risk_level, text_of(manifest.get("riskLevel")))
                + exact_score(truth.requires_confirm, bool_of(manifest.get("requiresConfirm")))
            )
            / 2,
            4,
        ),
    }
    notes = {
        "trigger": ", ".join(trigger_labels(manifest)) or "无 trigger_button",
        "actions": " > ".join(script_actions(manifest)),
        "source": truth.source_path,
    }
    return SampleScore(sample_key=truth.sample_key, scores=scores, notes=notes)

