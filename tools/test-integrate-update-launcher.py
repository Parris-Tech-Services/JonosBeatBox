"""Structural fixture tests for the reviewed launcher candidate generator."""
import importlib.util
from pathlib import Path
import re
import unittest

root=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("patch",Path(__file__).with_name("integrate-update-launcher.py"))
patch=importlib.util.module_from_spec(spec)
spec.loader.exec_module(patch)

class Tests(unittest.TestCase):
    def setUp(self):
        source=(root/"setup-linux.sh").read_text()
        self.base=re.search(r"cat > [^\n]*launch\.py[^\n]*<<'PY'\n(.*?)\nPY\n",source,re.S).group(1)
        self.candidate=patch.integrate(self.base)
    def test_compile(self):
        compile(self.candidate,"candidate.py","exec")
    def test_mixin_order(self):
        self.assertIn("class Handler(_version_bridge.VersionRoutes, _update_bridge.UpdateRoutes, BaseHandler):",self.candidate)
        self.assertIn('version_updater = _update_engine',self.candidate)
    def test_only_csp_change(self):
        self.assertIn("connect-src 'self'; frame-ancestors 'none'",self.candidate)
        self.assertIn('("127.0.0.1", PORT)',self.candidate)
        self.assertIn('"/drum-tutor.html", "/beat-lab.html"',self.candidate)
    def test_reapplication_refused(self):
        with self.assertRaises(ValueError):
            patch.integrate(self.candidate)
    def test_unexpected_source_refused(self):
        with self.assertRaises(ValueError):
            patch.integrate("unrelated code")

if __name__=="__main__":
    unittest.main(verbosity=2)
