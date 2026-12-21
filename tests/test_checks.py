import csv
import json
import unittest
from pathlib import Path

from tracedesk.check import analyse

EXAMPLES = Path(__file__).resolve().parents[1] / "examples"
HEADER = "customer_id,email,owner\n"


class ImportChecks(unittest.TestCase):
    def test_sample(self):
        report = analyse((EXAMPLES / "import.csv").read_text())
        self.assertEqual((12, 4, 8), (report["total"], report["held"], report["ready"]))
        self.assertEqual([("duplicate", [3, 8]), ("missing_email", [9]), ("owner", [11])],
                         [(c["code"], c["lines"]) for c in report["cases"]])

    def test_recheck(self):
        result = analyse((EXAMPLES / "corrected.csv").read_text())
        self.assertEqual(result, dict(total=12, held=0, ready=12, cases=[]))

    def test_normalised_ids_and_teams(self):
        result = analyse(HEADER + " Abc ,x@example.com,south\nABC,y@example.com, NORTH ")
        self.assertEqual(result["held"], 2)
        self.assertEqual(len(result["cases"]), 1)
        self.assertEqual(result["cases"][0]["evidence"], "ABC")

    def test_count_each_row_once(self):
        result = analyse(HEADER + "A,,Invalid\nA,a@example.com,West")
        self.assertEqual(len(result["cases"]), 3)
        self.assertEqual(result["held"], 2)
        self.assertEqual(result["ready"], 0)

    def test_do_not_group_missing_ids_as_duplicates(self):
        result = analyse(HEADER + ",a@example.com,North\n ,b@example.com,West")
        self.assertEqual([c["code"] for c in result["cases"]], ["missing_id"])
        self.assertEqual(result["held"], 2)

    def test_preserve_source_lines(self):
        result = analyse("\ufeff" + HEADER + "\nA,  ,North\r\n")
        self.assertEqual(result["cases"][0]["lines"], [3])

    def test_directory_and_empty_owner(self):
        result = analyse(HEADER + "A,a@example.com,\nB,b@example.com,Demo")
        self.assertEqual([c["evidence"] for c in result["cases"]], ["Blank owner", "Demo"])

    def test_bad_files(self):
        for text in ["", HEADER, "code,value\nA,B", HEADER + "A,a@example.com",
                     HEADER + 'A,"a\nb",West', HEADER + 'A,"broken,West']:
            with self.subTest(text=text), self.assertRaises((csv.Error, ValueError)):
                analyse(text)

    def test_report_omits_email_column(self):
        result = analyse(HEADER + "A,private@example.com,South\na,x@example.com,West")
        self.assertNotIn("@example.com", json.dumps(result))

    def test_separate_duplicate_groups(self):
        result = analyse(HEADER + "A,a,West\nB,b,East\nA,c,West\nB,d,West")
        self.assertEqual([c["lines"] for c in result["cases"]], [[2, 4], [3, 5]])

    def test_runs_are_independent(self):
        analyse(HEADER + "A,x,East")
        self.assertEqual(analyse(HEADER + "A,y,East")["held"], 0)


if __name__ == "__main__":
    unittest.main()
