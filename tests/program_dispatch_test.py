"""Offline execution of the generated action tree with fictitious responses."""
import ast
import re
import sys
import unittest
from functools import lru_cache
from pathlib import Path
from types import SimpleNamespace

from jinja2 import Environment, StrictUndefined

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from program_dispatch import STORE, actions  # noqa: E402


class States(dict):
    def __init__(self, initial):
        super().__init__(initial)
        self.changes = {}

    def __call__(self, entity):
        return self.get(entity, "unknown")

    def __getitem__(self, entity):
        if entity in self:
            return SimpleNamespace(last_changed=self.changes.get(entity, "unchanged"))
        return None


def job(target, action="bulb", value="", index=0):
    edge = "sun|50" if action == "off" else f"{action}|{value}"
    return {"id": target, "action": action, "value": value,
            "row": f"P|{target}|0|{index}|fixed|425|set|7|{edge}|1"}


A, B, SCENE = "light.sample_a", "light.sample_b", "scene.sample_evening"


class Dispatch(unittest.TestCase):
    def setUp(self):
        self.state = States({A: "off", B: "off", SCENE: "unknown", STORE: "v1"})
        self.area = {A: "example", B: "example", SCENE: "example"}
        self.attrs = {(A, "supported_color_modes"): ["color_temp"],
                      (A, "min_color_temp_kelvin"): 2200,
                      (A, "max_color_temp_kelvin"): 5500,
                      (B, "supported_color_modes"): ["onoff"]}
        self.ctx = {"allowed_scenes": [SCENE]}
        env = Environment(undefined=StrictUndefined)
        env.tests["match"] = lambda value, pattern: bool(re.match(pattern, value))
        env.globals.update(states=self.state, state_attr=lambda e, k: self.attrs.get((e, k)),
                           area_id=self.area.get, is_state=lambda e, v: self.state(e) == v,
                           has_value=lambda e: self.state(e) not in ("unknown", "unavailable"))
        self.compile = lru_cache(maxsize=32)(env.from_string)
        self.orders, self.responses, self.waits, self.error = [], [], [], False

    def render(self, value):
        if not isinstance(value, str):
            return value
        rendered = self.compile(value).render(self.ctx).strip()
        try:
            return ast.literal_eval(rendered)
        except (ValueError, SyntaxError):
            return rendered

    def check(self, conditions):
        return all(self.render(test) is True for test in conditions)

    def run_steps(self, steps):
        for step in steps:
            if "variables" in step:
                for key, value in step["variables"].items():
                    self.ctx[key] = self.render(value)
            elif "if" in step:
                branch = "then" if self.check(step["if"]) else "else"
                self.run_steps(step.get(branch, []))
            elif "choose" in step:
                for choice in step["choose"]:
                    if self.check(choice["conditions"]):
                        self.run_steps(choice["sequence"])
                        break
            elif "repeat" in step:
                loop, outer = step["repeat"], self.ctx.get("repeat")
                if "for_each" in loop:
                    for item in self.render(loop["for_each"]):
                        self.ctx["repeat"] = {"item": item}
                        self.run_steps(loop["sequence"])
                else:
                    for index in range(1, 5):
                        self.ctx["repeat"] = {"index": index}
                        if not self.check(loop["while"]):
                            break
                        self.assertLessEqual(index, 3)
                        self.run_steps(loop["sequence"])
                self.ctx["repeat"] = outer
            elif "action" in step:
                self.assertTrue(step["continue_on_error"])
                self.orders.append((step["action"], self.render(step["target"]["entity_id"]),
                                    {k: self.render(v) for k, v in step["data"].items()}))
            elif "wait_template" in step:
                self.assertTrue(step["continue_on_timeout"])
                self.assertEqual(step["timeout"], "00:00:06")
                if not self.render(step["wait_template"]):
                    self.waits.append(len(self.orders))
                    if self.responses:
                        self.responses.pop(0)()
                    self.ctx["wait"] = {"completed": self.render(step["wait_template"])}
            elif "stop" in step:
                self.error = step["error"]
            else:
                self.fail(f"Unknown test action {step.keys()}")

    def simulate(self, *jobs, opts=None, responses=()):
        self.ctx["jobs"] = list(jobs)
        self.responses = list(responses)
        self.attrs[STORE, "options"] = opts if opts is not None else [
            item for j in jobs for item in (f"L|{j['id']}|1", j["row"])]
        self.run_steps(actions())
        return self.orders

    def test_batch_wait_only_retries_unconfirmed(self):
        self.state[B] = "on"
        self.simulate(job(A), job(B, "off"), responses=[
            lambda: self.state.update({A: "on"}), lambda: self.state.update({B: "off"})])
        self.assertEqual(self.orders, [("light.turn_on", A, {}), ("light.turn_off", B, {}),
                                      ("light.turn_off", B, {})])
        self.assertEqual(self.waits, [2, 3])
        self.assertFalse(self.error)

    def test_noop_already_matching(self):
        self.state[A] = "on"
        self.assertEqual(self.simulate(job(A), job(B, "off")), [])
        self.assertFalse(self.error)

    def test_manual_reversal_during_other_lamp_timeout(self):
        def reverse():
            # A went on and back off while B was still pending.
            self.state.changes[A] = "later"

        self.simulate(job(A), job(B), responses=[reverse, lambda: self.state.update({B: "on"})])
        self.assertEqual([item[1] for item in self.orders], [A, B, B])
        self.assertFalse(self.error)

    def test_attributes_are_confirmed_separately(self):
        self.state[A] = "on"
        self.attrs[A, "brightness"] = 20
        self.simulate(job(A, "sun", "70"), responses=[
            lambda: self.attrs.update({(A, "brightness"): 178})])
        self.assertEqual(self.orders, [("light.turn_on", A, {"brightness_pct": 70})])
        self.assertFalse(self.error)

    def test_kelvin_value_with_quantized_response(self):
        self.state[A] = "on"
        self.attrs[A, "color_temp_kelvin"] = 3200
        self.simulate(job(A, "temp", "4200"), responses=[
            lambda: self.attrs.update({(A, "color_temp_kelvin"): 4184})])
        self.assertEqual(self.orders, [("light.turn_on", A, {"color_temp_kelvin": 4200})])
        self.assertFalse(self.error)

    def test_unavailable_midway_is_not_reacquired(self):
        self.simulate(job(A), responses=[lambda: self.state.update({A: "unavailable"})])
        self.assertEqual(len(self.orders), 1)
        self.assertEqual(self.ctx["hp_lost"], [A])
        self.assertTrue(self.error)

    def test_timeout_is_bounded(self):
        self.simulate(job(A))
        self.assertEqual(len(self.orders), 3)
        self.assertTrue(self.error)

    def test_revision_invalidates_future_attempts(self):
        self.simulate(job(A), responses=[lambda: self.attrs[STORE, "options"].remove(job(A)["row"])])
        self.assertEqual(len(self.orders), 1)
        self.assertEqual(self.ctx["hp_skipped"], [A])

    def test_ownership_checked_at_dispatch(self):
        for opts in ([], [job(A)["row"]], [f"L|{A}|1"], [f"L|{A}|0", job(A)["row"]],
                     [f"L|{A}|1", f"L|{A}|0", job(A)["row"]]):
            self.assertEqual(self.simulate(job(A), opts=opts), [])

    def test_no_unavailable_assumed_or_collective_targets(self):
        for state in ("unknown", "unavailable"):
            self.state[A] = state
            self.assertEqual(self.simulate(job(A)), [])
        self.state[A] = "off"
        for attr, value in (("entity_id", [B]), ("group_entities", [B]), ("assumed_state", True)):
            self.attrs[A, attr] = value
            self.assertEqual(self.simulate(job(A)), [])
            del self.attrs[A, attr]

    def test_no_unsafe_targets_actions_or_parameters(self):
        for target in ("light.all", "switch.example", "light.a,light.b", "all", "area.room"):
            self.state[target] = "off"
            self.assertEqual(self.simulate(job(target)), [])
        for action, value in (("toggle", ""), ("sun", "0"), ("sun", "101"), ("sun", "0.5"),
                              ("temp", "2199"), ("temp", "5501"), ("temp", "0"),
                              ("stars", "script.demo"), ("stars", "scene.wrong")):
            self.assertEqual(self.simulate(job(A, action, value)), [])
        self.assertEqual(self.simulate(job(B, "sun", "95"), job(B, "temp", "3500")), [])
        self.assertEqual(self.simulate(dict(job(A), id=B)), [])
        self.assertEqual(self.simulate(dict(job(A), row=job(A)["row"][:-1] + "0")), [])

    def test_scene_single_request_no_false_confirmation(self):
        requests = self.simulate(job(A, "stars", SCENE), job(B, "stars", SCENE))
        self.assertEqual(requests, [("scene.turn_on", SCENE, {})])
        self.assertEqual(self.waits, [])
        self.assertEqual(self.ctx["hp_scenes"], [SCENE])

    def test_scene_area_and_allow_list_required(self):
        for a, b in ((None, None), ("example", "elsewhere")):
            self.area[A], self.area[SCENE] = a, b
            self.assertEqual(self.simulate(job(A, "stars", SCENE)), [])
        self.area[SCENE] = self.area[A]
        self.ctx["allowed_scenes"] = []
        self.assertEqual(self.simulate(job(A, "stars", SCENE)), [])
        self.ctx["allowed_scenes"] = [SCENE]
        self.state[SCENE] = "unavailable"
        self.assertEqual(self.simulate(job(A, "stars", SCENE)), [])
        del self.state[SCENE]
        self.assertEqual(self.simulate(job(A, "stars", SCENE)), [])


if __name__ == "__main__":
    unittest.main()
