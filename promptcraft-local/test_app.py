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

    @patch("app.httpx.post")
    def test_optional_ai(self, post):
        self.generate(idea="sample")
        post.assert_not_called()
        post.side_effect = [review(4), revision("Revised"), review(5)]
        data = self.generate(idea="sample", ai=True).json()
        self.assertEqual(data["engine"], MODEL)
        self.assertTrue(data["prompt"].endswith("Revised"))
        self.assertEqual(data["selected"], 1)
        self.assertIn("Clarify", post.call_args_list[1].kwargs["json"]["messages"][1]["content"])

    @patch("app.httpx.post")
    def test_generic_template_needs_tailoring(self, post):
        post.side_effect = [review(5), revision("Tailored"), review(5)]
        data = self.generate(idea="sample", ai=True).json()
        self.assertEqual(post.call_count,3)
        self.assertEqual(data["reviews"][0]["score"],4)
        self.assertEqual(data["selected"],1)

    @patch("app.httpx.post")
    def test_cap_and_regression(self, post):
        post.side_effect = [review(2),revision("better"),review(4),revision("worse"),review(3)]
        data = self.generate(idea="sample", ai=True).json()
        self.assertEqual(post.call_count,5)
        self.assertTrue(data["prompt"].endswith("better"))

    @patch("app.httpx.post")
    def test_constraints(self, post):
        post.side_effect = [review(3),revision("Use a short closing."),review(5)]
        data = self.generate(idea="include 42", ai=True).json()
        self.assertTrue(data["prompt"].startswith(data["reviews"][0]["prompt"]))
        self.assertIn("include 42",data["prompt"])

    @patch("app.httpx.post")
    def test_reject_unstructured_rewrite(self, post):
        post.side_effect = [review(3),response("Hello neighbors!")]
        data = self.generate(idea="write an email", ai=True).json()
        self.assertEqual(data["selected"],0)
        self.assertNotIn("Hello neighbors!", data["prompt"])

    @patch("app.httpx.post")
    def test_interruption(self, post):
        post.side_effect = [review(2),revision("better"),review(4),revision("unfinished"),response("{}")]
        data = self.generate(idea="sample", ai=True).json()
        self.assertTrue(data["prompt"].endswith("better"))
        self.assertIn("interrupted",data["notice"])

    @patch("app.httpx.post")
    def test_fallback(self, post):
        post.side_effect = [response("partial","length"), httpx.ConnectError("offline"), response("bad")]
        for _ in range(3):
            data = self.generate(idea="example", ai=True).json()
            self.assertEqual(data["engine"], "Template")
            self.assertIn("example",data["prompt"])
            self.assertTrue(data["notice"])


def response(content, reason="stop"):
    return httpx.Response(200,request=httpx.Request("POST","http://localhost"),
                          json={"message":{"content":content},"done_reason":reason})


def review(score):
    import json
    keys = ["preserves_intent","specific_guidance","clear_deliverable","appropriate_detail","consistent"]
    return response(json.dumps({**{k:i<score for i,k in enumerate(keys)}, "feedback":"Clarify the request"}))


def revision(content):
    import json
    return response(json.dumps({"instructions":content}))
