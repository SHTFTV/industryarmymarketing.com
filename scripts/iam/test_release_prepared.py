"""Offline tests. The live site and real journal must never be touched here."""
from datetime import datetime, timedelta, timezone
import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError

import release_prepared as release


class PreparedCadence(unittest.TestCase):
    now = datetime(2026, 12, 15, 23, 7, 0, 432100, tzinfo=timezone.utc)

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name)
        paths = patch.multiple(release, QUEUE=root/'queue', JOURNAL=root/'journal.json',
                               PUBLIC=root/'public')
        paths.start()
        self.addCleanup(paths.stop)
        release.JOURNAL.write_text('[]')
        net = patch.object(release, 'fetch', side_effect=HTTPError('', 404, '', {}, None))
        self.fetch = net.start()
        self.addCleanup(net.stop)
        timer = patch.object(release.time, 'sleep')
        self.sleep = timer.start()
        self.addCleanup(timer.stop)

    def queue(self, slug, offset=0, status='approved'):
        path = release.QUEUE / slug / 'post.json'
        path.parent.mkdir(parents=True, exist_ok=True)
        image = slug.encode()
        path.with_name('featured.jpg').write_bytes(image)
        packet = {
            'id': f'test-{slug}', 'status': status,
            'releaseAt': (self.now + timedelta(seconds=offset)).isoformat() if offset is not None else None,
            'mediaSha256': hashlib.sha256(image).hexdigest(),
            'article': {
                'title': slug, 'slug': slug, 'metaDescription': slug, 'faqs': list(range(6)),
                'imageAlt': slug, 'imageCaption': slug,
                'richContent': {'intro': 'word ' * 2000, 'sections': [], 'sources': [slug]},
            }
        }
        path.write_text(json.dumps(packet))
        return path

    def history(self, *dates):
        release.JOURNAL.write_text(json.dumps([
            {'slug': f'manual-{i}', 'publishedAt': date} for i, date in enumerate(dates)
        ]))

    def test_held_and_future_stay_private(self):
        self.queue('held', None, 'held')
        self.queue('later', 1)
        self.assertEqual(release.prepare(self.now, scheduled=True), '')
        self.assertFalse(release.PUBLIC.exists())
        self.fetch.assert_not_called()
        self.sleep.assert_not_called()

    def test_late_run_cannot_publish_a_backlog(self):
        self.queue('second', -7200)
        self.queue('first', -10800)
        self.assertEqual(release.prepare(self.now), 'first')
        self.queue('first', -10800, 'released')
        self.assertEqual(release.prepare(self.now + timedelta(hours=1)), '')
        self.assertEqual(release.prepare(self.now + timedelta(hours=4) - timedelta(microseconds=1)), '')
        self.assertEqual(len(release.read(release.JOURNAL)), 1)
        self.assertEqual(release.prepare(self.now + timedelta(hours=4)), 'second')
        entries = release.read(release.JOURNAL)
        self.assertEqual([p['slug'] for p in entries], ['second', 'first'])
        self.assertEqual(entries[0]['publishedAt'], (self.now + timedelta(hours=4)).isoformat())

    def test_interrupted_verification_has_priority_without_rewriting(self):
        self.queue('in-flight')
        self.assertEqual(release.prepare(self.now), 'in-flight')
        journal = release.JOURNAL.read_bytes()
        self.queue('late-delivery', -9000)
        self.assertEqual(release.prepare(self.now + timedelta(minutes=1)), 'in-flight')
        self.assertEqual(release.prepare(self.now + timedelta(hours=2)), 'in-flight')
        self.assertEqual(journal, release.JOURNAL.read_bytes())
        self.fetch.assert_called_once_with('/blog/in-flight')

    def test_nonprepared_publication_and_reordered_dates(self):
        self.queue('waiting')
        self.history('2026-12-14T23:00:00.000Z', '2026-12-15T14:59:00-08:00')
        self.assertEqual(release.prepare(self.now, scheduled=True), '')
        self.sleep.assert_not_called()
        self.fetch.assert_not_called()

    def test_manual_or_push_never_sleeps_or_runs_early(self):
        self.queue('due')
        self.history('2026-12-15T19:07:01Z')
        self.assertEqual(release.prepare(self.now), '')
        self.sleep.assert_not_called()
        self.fetch.assert_not_called()

    def test_scheduled_jitter_waits_and_checks_the_clock_again(self):
        self.queue('due')
        self.history('2026-12-15T19:07:10.432100Z')
        with patch.object(release, 'datetime', wraps=datetime) as clock:
            clock.now.return_value = self.now + timedelta(seconds=9)
            self.assertEqual(release.prepare(self.now, scheduled=True), '')
            self.fetch.assert_not_called()
            self.sleep.assert_called_once_with(10)
            clock.now.return_value = self.now + timedelta(seconds=10)
            self.assertEqual(release.prepare(self.now, scheduled=True), 'due')
            self.assertEqual(release.read(release.JOURNAL)[0]['publishedAt'], clock.now.return_value.isoformat())

    def test_bad_history_fails_closed(self):
        self.queue('due')
        self.history('2026-12-14T10:25:00')
        with self.assertRaisesRegex(ValueError, 'time zone'):
            release.prepare(self.now)
        self.fetch.assert_not_called()

    def test_live_collision_stops_release(self):
        self.queue('duplicate')
        self.fetch.side_effect = None
        with self.assertRaisesRegex(ValueError, 'production'):
            release.prepare(self.now)
        self.assertFalse(release.PUBLIC.exists())

    def test_unreviewed_image_change_stops_release(self):
        path = self.queue('replaced')
        path.with_name('featured.jpg').write_bytes(b'changed')
        with self.assertRaisesRegex(ValueError, 'Media hash mismatch'):
            release.prepare(self.now)
        self.fetch.assert_not_called()
