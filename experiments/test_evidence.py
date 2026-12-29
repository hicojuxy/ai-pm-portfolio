"""Offline checks for the posted product decision and the web replay."""
import json
import unittest
from export import ROOT, body, export, load
from run import grade, guard, rewrite


class ReleaseTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = export()

    def test_predefined_groups(self):
        rows = self.data['rows']
        self.assertEqual([r['id'] for r in rows if r['query']==r['question']], [f'C{i:02}' for i in range(1,9)])
        self.assertEqual(len({r['expected'] for r in rows if r['group']=='fix'}), 6)
        self.assertEqual([r['id'] for r in rows if r['group']=='control' and r['predictions']['A']!=r['predictions']['C']], [])

    def test_no_release(self):
        a,b,c = self.data['summary'].values()
        self.assertEqual([(s['hits'],s['unsupported']) for s in (a,b,c)], [(10,5),(12,11),(12,9)])
        self.assertEqual(b['gained'], ['P08','P09'])
        self.assertEqual(b['new_bad'],['N01','N02','N03','N05','N06','N07'])
        self.assertEqual(c['gained'], ['P08','P09'])
        self.assertEqual(c['new_bad'],['N01','N02','N05','N06','N07'])
        self.assertEqual(c['prevented'], ['N12'])
        for candidate in (b,c):
            self.assertFalse(candidate['eligible'])
            self.assertFalse(candidate['lost'])
            self.assertFalse(candidate['changed'])

    def test_known_counterexample(self):
        n = next(r for r in self.data['rows'] if r['id']=='N01')
        self.assertIn('音乐', n['question'])
        self.assertNotIn('音乐', n['predictions']['C']['quote'])
        self.assertEqual(n['grades'], {'A':'abstained','B':'unsupported','C':'unsupported'})

    def test_labels_and_markers(self):
        data = {'expected':'v2/1','contains':'一项改动'}
        self.assertEqual(grade(data, None), 'miss')
        self.assertEqual(grade(data, {'record':'v1/1','quote':'一项改动'}), 'wrong_record')
        self.assertEqual(grade(data, {'record':'v2/1','quote':'两项改动'}), 'missing_phrase')
        self.assertEqual(rewrite('出了什么问题，怎么修好？'),'出了什么问题，怎么修好？')
        self.assertEqual(rewrite('停电了，哪版修好了？'),'停电了')
        self.assertIsNone(guard('相同位置，哪版修复的？', {'record':'p'}, {'p':{'text':'相同位置增加了插图。'}}))

    def test_browser_build(self):
        self.assertEqual((ROOT.parent/'docs/evidence.js').read_text(encoding='utf-8'),body())
        examples=load(ROOT.parent/'docs/sample.json')
        self.assertEqual(len(examples),32)
        for d,r in zip(examples,self.data['rows'],strict=True):
            self.assertEqual(d['id'],r['id'])
            self.assertEqual(d['candidate'],r['predictions']['B'])
            self.assertEqual(d['original'],r['predictions']['A'])
            self.assertEqual(grade(d,d['candidate']),r['grades']['B'])

    def test_source_coverage(self):
        public = {r['tag_name'] for r in self.data['releases'] if not (r['draft'] or r['prerelease'])}
        indexed = {'v'+r['version'] for r in self.data['records'].values()}
        self.assertEqual((len(public),len(indexed)),(15,14))
        self.assertEqual(public-indexed,{'v1.2.0'})
        self.assertFalse(indexed-public)

    def test_timing(self):
        runs=self.data['runs']
        self.assertEqual(len(runs),5)
        self.assertEqual(runs[0]['seconds'],[5.7924,0.25,0.25,0.2521,0.2397])
        self.assertEqual(runs[0]['first_ms'][:2],[4627.9,19.8])
        self.assertTrue(all(len(r['seconds'])==5 for r in runs))


if __name__ == '__main__':
    unittest.main()
