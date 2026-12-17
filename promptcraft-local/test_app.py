import unittest
from unittest.mock import patch
import httpx
from fastapi.testclient import TestClient
from app import app, profiles, targets, MODEL

client = TestClient(app)

class PromptTests(unittest.TestCase):
    def generate(self, **kwargs):
        return client.post("/generate", json=kwargs)

    def test_matrix(self):
        for category, (_, guidance, _) in profiles.items():
            for target, output in targets.items():
                for detail in ("Concise", "Balanced", "Detailed"):
                    with self.subTest(category=category, target=target, detail=detail):
                        data = self.generate(idea="Preserve 42", category=category,
                                             target=target, detail=detail).json()
                        self.assertEqual(data["category"], category)
                        if category == "Image":
                            self.assertIn("Preserve 42",data["prompt"])
                            self.assertIn("Create an image",data["prompt"])
                            continue
                        for required in ("Preserve 42", guidance, output):
                            self.assertIn(required, data["prompt"])
                        self.assertEqual("## Context" in data["prompt"], detail=="Detailed")

    def test_invalid(self):
        for args in ({"idea":" "},{"idea":"x"*4001},{"idea":"x","target":"bad"}):
            self.assertEqual(self.generate(**args).status_code,422)

    def test_detection(self):
        for idea, category in [("Build a Python API","Coding"), ("Write an email","Writing"),
                               ("A portrait in oil","Image"), ("something","General")]:
            self.assertEqual(self.generate(idea=idea).json()["category"], category)


    @patch("app.ask")
    def test_agents(self, ask):
        ask.side_effect = sequence()
        data = self.generate(idea="Keep 42", ai=True).json()
        self.assertEqual([c.args[1] for c in ask.call_args_list],
                         ["Intent Analysis","Clarification","Domain Expert","Prompt Architect",
                          "AI Critic","Refinement","AI Critic"])
        self.assertIn("Keep 42",data["prompt"])
        self.assertIn("better",data["prompt"])
        self.assertEqual(data["selected"],1)
        self.assertEqual(ask.call_args_list[3].kwargs["advice"],"specific")
        self.assertIn("critique",ask.call_args_list[5].kwargs)

    @patch("app.ask")
    def test_question(self, ask):
        ask.side_effect = sequence()
        data = self.generate(idea="surgery image using rosa",category="Image",ai=True).json()
        self.assertIn("ROSA",data["question"])
        self.assertEqual(ask.call_count,2)
        items = sequence()
        del items[1]
        ask.side_effect = items
        data = self.generate(idea="surgery image using rosa",category="Image",ai=True,
                             clarification="Knee surgery").json()
        self.assertIn("Knee surgery",data["prompt"])
        self.assertEqual(data["category"],"Image")
        self.assertFalse(data.get("question"))

    @patch("app.ask")
    def test_regression(self, ask):
        ask.side_effect = sequence(False)
        data = self.generate(idea="sample", ai=True).json()
        self.assertEqual(data["selected"],0)
        self.assertIn("first",data["prompt"])

    @patch("app.ask")
    def test_interruption(self, ask):
        ask.side_effect = sequence()[:-1]+[TimeoutError()]
        data = self.generate(idea="sample",ai=True).json()
        self.assertIn("timed out",data["notice"])
        self.assertIn("first",data["prompt"])

    @patch("app.httpx.AsyncClient.post")
    def test_stream_failure(self, post):
        import json
        post.side_effect = [httpx.ConnectError("offline"),httpx.Response(200,
            request=httpx.Request("POST","http://localhost"),json={"message":{"content":"bad"}})]
        for _ in range(2):
            events = [json.loads(line) for line in client.post("/stream",json={"idea":"sample","ai":True}).text.splitlines()]
            self.assertIn("sample",events[0]["prompt"])
            self.assertTrue(events[-1]["notice"])
            self.assertIsNone(events[-1]["next"])

    @patch("app.ask")
    def test_template_mode(self, ask):
        self.generate(idea="test")
        ask.assert_not_called()


    def test_protected_name(self):
        from app import Brief, preserve_names
        brief = Brief(idea="surgery image using rosa")
        self.assertEqual(preserve_names("ROSSA", brief), "ROSA")
        self.assertEqual(preserve_names("ROSE", brief), "ROSA")
        self.assertEqual(preserve_names("ROSE", Brief(idea="ROSE and ROSA")), "ROSE")

    @patch("app.ask")
    def test_rejected_candidates(self, ask):
        items = sequence()
        items[4].preserves_intent = items[6].preserves_intent = False
        ask.side_effect = items
        data = self.generate(idea="sample", ai=True).json()
        self.assertEqual(data["engine"],"Template")
        self.assertEqual(data["selected"],-1)

    @patch("app.ask")
    def test_stream_order(self, ask):
        import json
        ask.side_effect = sequence()
        events = [json.loads(line) for line in client.post("/stream", json={"idea":"a","ai":True}).text.splitlines()]
        self.assertEqual([event["next"] for event in events[:-1]], [event["stage"] for event in events[1:]])
        self.assertIsNone(events[-1]["next"])
        self.assertEqual(events[0]["engine"], "Template")


def sequence(improve=True):
    from app import Intent, Clarification, Guidance, Instructions, Review
    def review(good):
        return Review(preserves_intent=True,specific_guidance=good,clear_deliverable=True,
                      appropriate_detail=True,consistent=True,feedback="be specific")
    return [Intent(objective="task",category="Writing"),Clarification(question=""),
            Guidance(guidance="specific"),Instructions(instructions="first"),
            review(not improve),Instructions(instructions="better"),review(improve)]
