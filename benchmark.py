"""Reproduce the 1,000-row checker benchmark without network or file I/O."""
import platform
from statistics import median
from time import perf_counter_ns

from tracedesk.check import analyse


def benchmark():
    rows = ["customer_id,email,owner"]
    for i in range(1000):
        key = i - 1 if i % 10 == 1 else i
        email = "" if i % 10 == 2 else "user@example.org"
        team = "Central" if i % 10 in (2, 3) else "West"
        rows.append(f"C{key},{email},{team}")
    text = "\n".join(rows)
    analyse(text)  # Warm up before timing.
    times = []
    for _ in range(20):
        start = perf_counter_ns()
        report = analyse(text)
        times.append((perf_counter_ns() - start) / 1_000_000)
        assert (report["total"], report["ready"], report["held"]) == (1000, 600, 400)
    print(platform.system(), platform.machine(), platform.python_version())
    print(f"20 runs, 1000 rows: median {median(times):.2f} ms, max {max(times):.2f} ms")


if __name__ == "__main__":
    benchmark()
