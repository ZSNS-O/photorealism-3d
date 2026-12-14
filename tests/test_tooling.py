import json,sys,tempfile,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from context_pack import build,estimate
from lessons import approve,load_candidate,search
from validate import validate
class Tests(unittest.TestCase):
    def test_static(self): validate()
    def test_all_context_routes(self):
        root=Path(__file__).resolve().parents[1]
        for skill in json.loads((root/'context/routes.json').read_text()):
            packet=build(skill,'T-1',6000); self.assertLessEqual(estimate(packet),6000); self.assertIn('Not loaded',packet)
    def test_small_budget(self):
        with self.assertRaises(ValueError): build('learn','T-1',10)
    def test_task_inputs(self):
        packet=build('learn','T-2',6000,task_brief='Fix shadow flicker',handoff='Frame 12 failed')
        self.assertIn('Fix shadow flicker',packet); self.assertIn('Frame 12 failed',packet)
        with self.assertRaises(ValueError): build('learn','T-2',3000,task_brief='x'*30000)
    def test_invalid_skill(self):
        with self.assertRaises(ValueError): build('../bad','T-1',6000)
    def test_lesson_approval(self):
        with tempfile.TemporaryDirectory() as t:
            root=Path(t)
            for k in ('approved','candidates'): (root/'memory'/k).mkdir(parents=True)
            (root/'before.txt').write_text('test fixture failure'); (root/'after.txt').write_text('test fixture pass')
            d=dict(id='test',title='lighting',scope='fixture',author='builder',symptom='fixture fail',cause='fixture cause',cause_confidence='verified',correction='fixture fix',regression_check='fixture command',regression_result='pass',before_evidence=['before.txt'],after_evidence=['after.txt'])
            (root/'memory/candidates/test.json').write_text(json.dumps(d))
            self.assertEqual(search('lighting',root),[])
            with self.assertRaises(ValueError): approve('test','builder',root)
            approve('test','reviewer',root); self.assertEqual(search('lighting',root)[0]['id'],'test')
            with self.assertRaises(FileExistsError): approve('test','reviewer',root)
    def test_invalid_id(self):
        with self.assertRaises(ValueError): load_candidate('../bad')
if __name__=='__main__': unittest.main()
