from io import BytesIO
from unittest import IsolatedAsyncioTestCase
from unittest.mock import patch

import httpx
from openpyxl import load_workbook

from margin.api import app
from margin.finance import amount, analyze, demo, money, read
from margin.questions import answer, classify


def change(cell, value):
    book = load_workbook(BytesIO(demo()))
    book.active[cell] = value
    output = BytesIO()
    book.save(output)
    return output.getvalue()


class Tests(IsolatedAsyncioTestCase):
    def test_control(self):
        r = analyze(read(demo()))
        t = r["total"]
        self.assertEqual(
            (t["pr"], t["ar"], t["pc"], t["ac"]),
            (226500000, 226800000, 150300000, 153500000),
        )
        self.assertEqual(
            (t["actual"], t["plan"], t["delta"]), (73300000, 76200000, -2900000)
        )
        for row in [t, *r["by_dept"], *r["by_month"]]:
            self.assertEqual(row["delta"], row["sales_gap"] - row["cost_gap"])
        self.assertIn("26 000,00", answer(r, "cost"))
        self.assertIn("2026-06", answer(r, "best"))

    def test_filter(self):
        records = read(demo())
        self.assertEqual(analyze(records, dept="Operacje")["total"]["delta"], -7400000)
        r = analyze(records, "2026-01", "Doradztwo")
        self.assertEqual(r["rows"][0]["rows"], [2, 3])
        self.assertEqual(r["total"]["actual"], 4100000)
        self.assertEqual(analyze(records[1:])["missing"], 1)

    def test_zero(self):
        r = analyze(read(change("E2", 0)), "2026-01", "Doradztwo")
        self.assertIn("nieokreślona", answer(r, "margin"))
        self.assertLess(r["total"]["actual"], 0)

    def test_precision(self):
        self.assertEqual(money(amount(1200.01, 2)), "1 200,01 zł")
        for value in [False, -1, 0.001, None, "text"]:
            with self.assertRaises(ValueError):
                amount(value, 2)

    def test_validation(self):
        for cell, v in [
            ("A1", "bad"),
            ("C2", "Koszty"),
            ("D3", "=2+2"),
            ("B2", "Other"),
            ("A2", "2026-13"),
        ]:
            with self.subTest(cell=cell), self.assertRaises(ValueError):
                read(change(cell, v))

    def test_rules(self):
        for q, k in [
            ("Jaka jest marża?", "margin"),
            ("Kto przekroczył budżet?", "cost"),
            ("Najlepszy miesiąc?", "best"),
            ("Prognoza kosztów", "unknown"),
        ]:
            self.assertEqual(classify(q, False), k)

    def test_local_model(self):
        with patch("margin.questions.httpx.Client") as c:
            post = c.return_value.__enter__.return_value.post
            post.return_value.json.return_value = {
                "message": {"content": '{"intent":"margin"}'}
            }
            self.assertEqual(classify("Marża?", True), "margin")
            self.assertNotIn("Operacje", str(post.call_args))
            post.return_value.json.return_value = {
                "message": {"content": '{"intent":"x"}'}
            }
            self.assertEqual(classify("test", True), "unknown")

    async def test_api(self):
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://localhost"
        ) as client:
            data = (await client.get("/example.xlsx")).content
            self.assertEqual(
                (await client.post("/analyze", content=data)).status_code, 403
            )
            client.headers["x-margin"] = '{"question":"wynik"}'
            self.assertEqual(
                (await client.post("/analyze", content=b"x")).status_code, 422
            )
            self.assertEqual(
                (await client.post("/analyze", content=b"x" * 2000001)).status_code, 413
            )
            result = await client.post("/analyze", content=data)
            self.assertIn("733 000,00", result.json()["answer"])
