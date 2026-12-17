"""Fictitious bridge. Interpret the native guards without calling any service."""
import unittest
from scripts.bridge_watchdog import build


def sample():
    p = dict(app="demo_bridge", running="binary_sensor.runner", link="binary_sensor.telemetry",
             attempts="counter.attempts", cooldown="timer.interval", collector="sensor.reader",
             observed_at="sensor.timestamp")
    services = [
        {"action": "counter.increment", "target": {"entity_id": p["attempts"]}},
        {"action": "timer.start", "target": {"entity_id": p["cooldown"]}},
        {"action": "persistent_notification.create", "data": {"notification_id": "demo"}},
        {"action": "hassio.app_restart", "data": {"app": p["app"]}},
    ]
    match = {"condition": "numeric_state", "entity_id": p["attempts"], "below": 3}
    p["config"] = {"id": "sample", "alias": "Example", "mode": "single",
                   "conditions": [{"entity_id": p[k]} for k in ("running", "link", "cooldown")],
                   "actions": [{"choose": [{"conditions": [match], "sequence": services}]}]}
    return p


def replay(count=3, running="on", age=600, link="unavailable", silence=125, timer="idle",
           collector="ok", fresh=True, trigger="verification", recovered=False):
    p = sample()
    result = build(p)
    states = {p["running"]: running, p["link"]: link, p["cooldown"]: timer,
              p["collector"]: collector, p["attempts"]: str(count)}
    times = {p["running"]: age, p["link"]: silence}
    calls = []

    def check(c):
        kind = c["condition"]
        if kind == "trigger":
            ids = c["id"]
            return trigger in ids if isinstance(ids, list) else trigger == ids
        if kind == "template":
            return fresh
        eid = c["entity_id"]
        if kind == "numeric_state":
            return int(states[eid]) < c["below"]
        if kind == "state":
            want = c["state"]
            values = want if isinstance(want, list) else [want]
            return states[eid] in values and times.get(eid, 0) >= c.get("for", {}).get("seconds", 0)
        raise AssertionError(kind)

    def visit(steps):
        for step in steps:
            if "condition" in step:
                if not check(step):
                    return
            elif "choose" in step:
                for branch in step["choose"]:
                    if all(map(check, branch["conditions"])):
                        visit(branch["sequence"])
                        break
            else:
                op = step["action"]
                calls.append(op)
                if op == "timer.start":
                    states[p["cooldown"]] = "active"
                    if recovered:
                        states[p["link"]] = "on"
                if op == "counter.increment":
                    states[p["attempts"]] = str(count + 1)

    visit(result["actions"])
    return calls


class WatchdogTest(unittest.TestCase):
    def test_normal(self):
        for n in range(3):
            self.assertEqual(replay(n, fresh=False), ["timer.start", "counter.increment",
                                                       "persistent_notification.create", "hassio.app_restart"])

    def test_rescue(self):
        self.assertEqual(replay(), ["timer.start", "persistent_notification.create", "hassio.app_restart"])
        self.assertEqual(replay(link="off", trigger="lecture"), replay())
        rule = build(sample())
        action = rule["actions"][-1]["choose"][1]["sequence"][0]
        self.assertEqual(action["data"]["duration"], "02:00:00")

    def test_no_blind_retry(self):
        for bad in [dict(collector="error"), dict(fresh=False), dict(collector="unavailable"),
                    dict(collector="unknown")]:
            self.assertEqual(replay(**bad), [])
            self.assertEqual(replay(trigger="delai", **bad), ["persistent_notification.create"])

    def test_respect_stops_and_timers(self):
        for count in (0, 3):
            for bad in [dict(running="off"), dict(running="unknown"), dict(age=299),
                        dict(link="on"), dict(link="unknown"), dict(silence=119),
                        dict(timer="active"), dict(timer="paused"), dict(trigger=None)]:
                self.assertEqual(replay(count, **bad), [])

    def test_recovery_during_actions(self):
        for count in (0, 3):
            self.assertNotIn("hassio.app_restart", replay(count, recovered=True))

    def test_reject_other_app_and_duplicate_rule(self):
        p = sample()
        with self.assertRaises(ValueError):
            build(dict(p, app="other"))
        with self.assertRaises(ValueError):
            build(dict(p, collector=p["observed_at"]))
        with self.assertRaises(ValueError):
            build(dict(p, config=build(p)))

    def test_actions_are_scoped(self):
        p = sample()
        cfg = build(p)
        self.assertEqual(cfg["id"], p["config"]["id"])
        self.assertEqual(cfg["mode"], "single")
        for branch in cfg["actions"][-1]["choose"]:
            for item in branch["sequence"]:
                if "action" in item:
                    self.assertIn(item["action"], {"timer.start", "counter.increment",
                                                  "persistent_notification.create", "hassio.app_restart"})
                    if item["action"] == "hassio.app_restart":
                        self.assertEqual(item["data"], {"app": p["app"]})
