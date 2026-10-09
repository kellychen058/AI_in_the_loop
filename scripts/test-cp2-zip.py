#!/usr/bin/env python3
"""Regression checks use synthetic ZIPs only; no real submission or credentials."""
import pathlib
import subprocess
import sys
import tempfile
import unittest
import zipfile

CHECKER = pathlib.Path(__file__).with_name('check-cp2-zip.py')
REQUIRED = ['README.md', 'repository.txt', 'design-rationale.md', 'evaluation-report.md',
            'CLAUDE.md', 'PROMPT_CARD.md', 'AI-usage-guildline.md', 'DECISIONS.md',
            'prototype/package.json']
EVIDENCE = ['user-testing/session.md', 'prompt-tests/results.json', 'collaboration/reviews.md']


class ZipChecks(unittest.TestCase):
    def check_zip(self, names, passes):
        with tempfile.TemporaryDirectory() as folder:
            root = pathlib.Path(folder)
            archive = root / 'fixture.zip'
            with zipfile.ZipFile(archive, 'w') as fixture:
                for name in names:
                    fixture.writestr(name, 'synthetic fixture')
            result = subprocess.run([sys.executable, str(CHECKER), str(archive)],
                                    capture_output=True, text=True,
                                    env={**__import__('os').environ, 'TMPDIR': folder})
            self.assertEqual(result.returncode, 0 if passes else 1, result.stdout + result.stderr)
            # Rejected archives must never extract anything.
            if not passes:
                self.assertEqual(list(root.glob('group11-cp2-unpacked-*')), [])

    def test_real_children_and_optional_outer_folder(self):
        for prefix in ['', 'Group11_CP2/']:
            with self.subTest(prefix=prefix):
                self.check_zip([prefix + name for name in REQUIRED + EVIDENCE], True)

    def test_marker_files_are_not_evidence_directories(self):
        self.check_zip(REQUIRED + ['user-testing', 'prompt-tests', 'collaboration'], False)

    def test_empty_directory_entries_are_not_evidence(self):
        self.check_zip(REQUIRED + ['user-testing/', 'prompt-tests/', 'collaboration/'], False)

    def test_demo_database_is_rejected_at_any_depth(self):
        for name in ['data/db.json', 'prototype/data/db.json', 'Group11_CP2/prototype/data/db.json']:
            with self.subTest(name=name):
                self.check_zip(REQUIRED + EVIDENCE + [name], False)

    def test_missing_report_and_environment_file(self):
        self.check_zip([name for name in REQUIRED + EVIDENCE if name != 'evaluation-report.md'], False)
        self.check_zip(REQUIRED + EVIDENCE + ['prototype/.env.local'], False)


if __name__ == '__main__':
    unittest.main()
