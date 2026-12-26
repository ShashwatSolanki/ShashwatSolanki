"""Regression tests for browser cache invalidation on Pages."""

from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from build_pages import build


class PagesBuildTest(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.src = self.root / "source"
        (self.src / "assets").mkdir(parents=True)
        self.html = (
            '<link href="styles.css"><script src="projects.js"></script>'
            '<a href="assets/resume.pdf">PDF</a><a href="#work">Work</a>'
        )
        (self.src / "index.html").write_text(self.html)
        (self.src / "styles.css").write_text("body { background: url(assets/photo.png) }")
        (self.src / "projects.js").write_text("const images = ['chart.png'];")
        for name in ("photo.png", "chart.png", "resume.pdf"):
            (self.src / "assets" / name).write_bytes(b"original")

    def generate(self, folder):
        output = self.root / folder
        build(self.src, output)
        return (output / "index.html").read_text()

    def test_css_and_script_urls_follow_their_contents(self):
        first = self.generate("first")
        self.assertIn('styles.css?v=', first)
        self.assertIn('projects.js?v=', first)
        self.assertIn('assets/resume.pdf?v=', first)
        self.assertIn('href="#work"', first)
        self.assertEqual(first, self.generate("same"))
        (self.src / "styles.css").write_text("body { color: navy }")
        second = self.generate("second")
        self.assertNotEqual(first, second)
        self.assertEqual(first.split("<script")[1], second.split("<script")[1])
        (self.src / "projects.js").write_text("const images = [];")
        self.assertNotEqual(second, self.generate("third"))
        self.assertEqual((self.src / "index.html").read_text(), self.html)

    def test_nested_changes_propagate_to_the_page(self):
        previous = self.generate("base")
        for name in ("photo.png", "chart.png", "resume.pdf"):
            (self.src / "assets" / name).write_bytes(b"updated")
            current = self.generate(name)
            self.assertNotEqual(previous, current)
            previous = current

    def test_missing_screenshot_blocks_deploy(self):
        (self.src / "assets/chart.png").unlink()
        with self.assertRaisesRegex(FileNotFoundError, "chart.png"):
            self.generate("missing")
