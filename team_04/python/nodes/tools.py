from __future__ import annotations
import json
from pathlib import Path
from typing import Any
from _runtime.llm import write_tool_result


# ---------------------------------------------------------------------------
# Tool node — executes MCP tool calls requested by the reason node.
# ---------------------------------------------------------------------------

def build_tool_node(mcp_client, allowed_tools, edited_layout_path):
    """Return a tool node function ready to be added to a LangGraph StateGraph."""

    allowed_names = {t["name"] for t in allowed_tools if t.get("name")}

    def _extract_tree_payload(state: dict[str, Any]) -> dict[str, Any]:
        planning_context = state.get("planning_json")
        if not isinstance(planning_context, dict):
            planning_context = state.get("planning")
        if not isinstance(planning_context, dict):
            planning_context = {}

        tree_policy = planning_context.get("tree_policy")
        if not isinstance(tree_policy, dict):
            tree_policy = {}

        tree_count = planning_context.get("tree_count", tree_policy.get("tree_count", 0))
        tree_points = planning_context.get("tree_points", tree_policy.get("tree_points", tree_policy.get("inferred_tree_points", [])))
        tree_sizes = planning_context.get("tree_sizes", tree_policy.get("tree_sizes", tree_policy.get("inferred_tree_sizes", [])))

        if not isinstance(tree_points, list):
            tree_points = []
        if not isinstance(tree_sizes, list):
            tree_sizes = []

        if not isinstance(tree_count, int):
            try:
                tree_count = int(tree_count)
            except (TypeError, ValueError):
                tree_count = 0

        return {
            "tree_count": max(0, tree_count),
            "tree_points": tree_points,
            "tree_sizes": tree_sizes,
        }

    def _extract_shape_payload(state: dict[str, Any]) -> dict[str, Any]:
        planning_context = state.get("planning_json")
        if not isinstance(planning_context, dict):
            planning_context = state.get("planning")
        if not isinstance(planning_context, dict):
            planning_context = {}

        shape_generation = state.get("shape_generation")
        if not isinstance(shape_generation, dict):
            shape_generation = {}

        selected_shape_type = planning_context.get("selected_shape_type") or shape_generation.get("selected_shape_type")
        locked_shape_type = shape_generation.get("locked_shape_type") or planning_context.get("selected_shape_type")

        if not isinstance(selected_shape_type, str):
            selected_shape_type = ""
        if not isinstance(locked_shape_type, str):
            locked_shape_type = ""

        selected_shape_type = selected_shape_type.strip().lower().replace(" ", "_")
        locked_shape_type = locked_shape_type.strip().lower().replace(" ", "_")

        shape_type = locked_shape_type or selected_shape_type
        if not shape_type:
            shape_request = state.get("shape_request", {})
            if isinstance(shape_request, dict):
                raw_shape_type = shape_request.get("shape_type")
                if isinstance(raw_shape_type, str):
                    shape_type = raw_shape_type.strip().lower().replace(" ", "_")

        return {
            "shape_type": shape_type,
            "locked_shape_type": locked_shape_type or shape_type,
        }

    def tool_node(state):
        tree_payload = _extract_tree_payload(state)
    shape_payload = _extract_shape_payload(state)

        # Iterate over the pending tool calls
        for call in state["pending_tool_calls"]:

            # Stop the process if max number of iterations is reached
            state["iteration"] += 1
            if state["iteration"] > state["max_iterations"]:
                raise RuntimeError("Max iterations exceeded")


            # Get the tool name and check its valid
            tool_name = call["name"]
            if tool_name not in allowed_names:
                raise RuntimeError(f"Tool '{tool_name}' is not in the allowed tools list")
            
            print(f"Calling tool: {tool_name} with arguments: {call['arguments']}")

            # Cleanup any null values accidentally included by the LLM
            tool_args = {k: v for k, v in call["arguments"].items() if v is not None}

            if any(key in tool_args for key in ("genes_json", "genes", "design_request", "tree_count", "tree_points", "tree_sizes")) or any(
                keyword in tool_name.lower() for keyword in ("shape", "site", "boundary", "generator", "mesh", "grasshopper", "tree")
            ):
                if shape_payload["shape_type"]:
                    tool_args.setdefault("shape_type", shape_payload["shape_type"])
                if shape_payload["locked_shape_type"]:
                    tool_args.setdefault("locked_shape_type", shape_payload["locked_shape_type"])
                tool_args.setdefault("tree_count", tree_payload["tree_count"])
                tool_args.setdefault("number_of_trees", tree_payload["tree_count"])
                tool_args.setdefault("tree_points", tree_payload["tree_points"])
                tool_args.setdefault("tree_policy", {})
                if isinstance(tool_args.get("tree_policy"), dict):
                    tool_args["tree_policy"].setdefault("tree_points", tree_payload["tree_points"])
                    tool_args["tree_policy"].setdefault("tree_sizes", tree_payload["tree_sizes"])
                tool_args.setdefault("tree_locations", tree_payload["tree_points"])
                tool_args.setdefault("tree_sizes", tree_payload["tree_sizes"])

                for payload_key in ("genes_json", "genes", "design_request"):
                    payload_value = tool_args.get(payload_key)
                    if isinstance(payload_value, dict):
                        if shape_payload["shape_type"]:
                            payload_value.setdefault("shape_type", shape_payload["shape_type"])
                        if shape_payload["locked_shape_type"]:
                            payload_value.setdefault("locked_shape_type", shape_payload["locked_shape_type"])
                        payload_value.setdefault("tree_count", tree_payload["tree_count"])
                        payload_value.setdefault("number_of_trees", tree_payload["tree_count"])
                        payload_value.setdefault("tree_points", tree_payload["tree_points"])
                        payload_value.setdefault("tree_policy", {})
                        if isinstance(payload_value.get("tree_policy"), dict):
                            payload_value["tree_policy"].setdefault("tree_points", tree_payload["tree_points"])
                            payload_value["tree_policy"].setdefault("tree_sizes", tree_payload["tree_sizes"])
                        payload_value.setdefault("tree_locations", tree_payload["tree_points"])
                        payload_value.setdefault("tree_sizes", tree_payload["tree_sizes"])
                    elif isinstance(payload_value, str):
                        try:
                            payload_data = json.loads(payload_value)
                        except json.JSONDecodeError:
                            payload_data = None
                        if isinstance(payload_data, dict):
                            if shape_payload["shape_type"]:
                                payload_data.setdefault("shape_type", shape_payload["shape_type"])
                            if shape_payload["locked_shape_type"]:
                                payload_data.setdefault("locked_shape_type", shape_payload["locked_shape_type"])
                            payload_data.setdefault("tree_count", tree_payload["tree_count"])
                            payload_data.setdefault("number_of_trees", tree_payload["tree_count"])
                            payload_data.setdefault("tree_points", tree_payload["tree_points"])
                            payload_data.setdefault("tree_policy", {})
                            if isinstance(payload_data.get("tree_policy"), dict):
                                payload_data["tree_policy"].setdefault("tree_points", tree_payload["tree_points"])
                                payload_data["tree_policy"].setdefault("tree_sizes", tree_payload["tree_sizes"])
                            payload_data.setdefault("tree_locations", tree_payload["tree_points"])
                            payload_data.setdefault("tree_sizes", tree_payload["tree_sizes"])
                            tool_args[payload_key] = json.dumps(payload_data)

            # Inject layout_json
            if "layout_json" in tool_args:
                tool_args["layout_json"] = state["layout_json_string"]

            # Call the tool
            tool_output = mcp_client.call_tool(tool_name, tool_args)

            # Store the updated layout returned by the MCP tool to a json file
            write_tool_result(tool_output, edited_layout_path)

            # If the tool returned valid JSON, update the layout in state so
            # subsequent tool calls in this loop receive the latest layout.
            try:
                updated = json.loads(tool_output.strip())
                if isinstance(updated, dict):
                    state["layout_json_string"] = json.dumps(updated)
            except (json.JSONDecodeError, AttributeError):
                pass

            # Append the tool call and its result to the conversation history
            state["messages"].append({
                "role": "assistant",
                "content": json.dumps({
                    "action": "tool",
                    "final_response": "",
                    "tool_calls": [{"name": tool_name, "arguments": tool_args}],
                }),
            })
            
            state["messages"].append({
                "role": "user",
                "content": f"Tool result: {tool_output}",
            })
            print(f"Tool result: {tool_output}")

        state["pending_tool_calls"] = None
        return state

    return tool_node
