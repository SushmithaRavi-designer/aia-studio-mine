#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Quick test of Reason Node functionality."""

import sys
import os
from pathlib import Path

# Set UTF-8 encoding
if sys.stdout.encoding != 'utf-8':
    sys.stdout.reconfigure(encoding='utf-8')

# Add PY directory to path
py_dir = Path(__file__).parent / "PY"
sys.path.insert(0, str(py_dir))

from connection.notebook_logic import reason_node as rn

def test_reason_node():
    """Test reason node with various feedback examples."""

    print("=" * 80)
    print("REASON NODE TEST")
    print("=" * 80)

    test_cases = [
        "I want more daylight in the building",
        "Make it taller and add a courtyard",
        "Move the building toward the north edge",
        "It feels too dense and compact",
        "Better ventilation and natural light",
        "Convert to H shape with three wings",
    ]

    for i, feedback in enumerate(test_cases, 1):
        print(f"\n{'-' * 80}")
        print(f"Test {i}: {feedback}")
        print(f"{'-' * 80}")

        # Analyze feedback
        reasoning = rn.reason_about_feedback(feedback)

        # Display results
        print(f"\nPrimary Intent: {reasoning.primary_intent_name}")
        print(f"Confidence: {reasoning.confidence:.0%}")

        if reasoning.all_intents:
            print(f"\nIntent Classification:")
            for intent in reasoning.all_intents[:3]:
                print(f"  • {intent.intent_name}: {intent.confidence:.0%}")
                if intent.matched_keywords:
                    print(f"    Keywords: {', '.join(intent.matched_keywords)}")
                if intent.matched_synonyms:
                    print(f"    Matched phrase: '{intent.matched_synonyms[0]}'")

        if reasoning.architectural_goals:
            print(f"\nArchitectural Goals:")
            for goal in reasoning.architectural_goals[:3]:
                print(f"  • {goal}")

        if reasoning.recommended_actions:
            print(f"\nRecommended Actions:")
            for action in reasoning.recommended_actions[:5]:
                print(f"  • {action.action_id}: {action.priority:.0%}")

        if reasoning.warnings:
            print(f"\nWarnings:")
            for warning in reasoning.warnings:
                print(f"  WARNING: {warning}")

        print(f"\nCan Execute: {reasoning.can_execute}")
        print(f"Summary: {reasoning.reasoning_summary}")

    # Test intent listing
    print(f"\n{'=' * 80}")
    print("AVAILABLE INTENTS")
    print(f"{'=' * 80}\n")

    print(f"Total Intents: {len(rn.INTENT_DEFINITIONS)}\n")

    for intent_id, intent_def in list(rn.INTENT_DEFINITIONS.items())[:3]:
        print(f"{intent_def.name} ({intent_id})")
        print(f"  Description: {intent_def.description}")
        print(f"  Keywords: {', '.join(intent_def.keywords[:5])}...")
        print(f"  Actions: {', '.join(intent_def.actions[:5])}...")
        print()

    # Test JSON output
    print(f"\n{'=' * 80}")
    print("JSON OUTPUT EXAMPLE")
    print(f"{'=' * 80}\n")

    reasoning = rn.reason_about_feedback("I want more daylight and move it near the street")
    json_output = rn.to_json(reasoning)

    print("Primary Intent:", json_output["primary_intent"])
    print("Confidence:", json_output["confidence"])
    print("Number of Actions Recommended:", len(json_output["recommended_actions"]))
    print("Top 3 Actions:")
    for action in json_output["recommended_actions"][:3]:
        print(f"  • {action['action_id']}: {action['priority']:.0%}")

    print(f"\n{'=' * 80}")
    print("[OK] All tests completed successfully!")
    print(f"{'=' * 80}\n")


if __name__ == "__main__":
    test_reason_node()
