"""Run a synthetic funnel and check the edge cases using only SQLite and Python."""
from pathlib import Path
from contextlib import closing
import csv
import random
import sqlite3

HERE=Path(__file__).resolve().parent


def calculate(rows, cut=1000, window=300):
    with closing(sqlite3.connect(':memory:')) as db:
        db.execute("CREATE TABLE settings(cut_s INTEGER,window_s INTEGER CHECK(window_s>=0))")
        db.execute("INSERT INTO settings VALUES (?,?)",(cut,window))
        db.execute("""CREATE TABLE raw(
          event_id TEXT NOT NULL, participant TEXT NOT NULL, arm TEXT CHECK(arm IN ('A','B')),
          second INTEGER CHECK(typeof(second)='integer' AND second>=0),
          event TEXT CHECK(event IN ('start','shown','open','right','wrong')))""")
        db.executemany("INSERT INTO raw VALUES (?,?,?,?,?)",rows)
        db.executescript((HERE/'funnel.sql').read_text(encoding='utf-8'))
        summary=db.execute("SELECT * FROM report ORDER BY arm").fetchall()
        decisions=dict(db.execute("SELECT participant,verdict FROM task_funnel"))
        excluded=dict(db.execute("SELECT participant,reason FROM cohort WHERE reason!='eligible'"))
        details=db.execute("SELECT * FROM task_funnel ORDER BY participant").fetchall()
        return summary,decisions,excluded,details


def fixture():
    with (HERE/'events.csv').open(encoding='utf-8-sig',newline='') as f:
        stream=csv.reader(f)
        assert next(stream)==['event_id','participant','arm','second','event']
        return list(stream)


def checks():
    rows=fixture()
    assert len(rows)==42
    result=calculate(rows)
    report, decisions, excluded, details=result
    assert report==[('A',4,4,1,2,1,1,50.0),('B',4,4,3,2,1,1,50.0)]
    assert decisions==dict(u01='right',u02='wrong',u03='unknown',u04='right',
                           u05='right',u06='right',u07='wrong',u08='unknown')
    assert excluded==dict(u09='still_observing',u10='missing_start',u11='mixed_arm',u12='id_conflict')
    assert details[4][2]==120 and details[2][5] is None
    shuffled=rows[:]
    random.Random(42).shuffle(shuffled)
    assert calculate(shuffled+rows)==result
    assert calculate(rows,cut=700)[2]['u08']=='still_observing'
    assert calculate(rows,cut=1140)[1]['u09']=='right'
    assert 'u13' not in decisions and 'u13' not in excluded
    assert calculate(rows+[('z','u01','A',118,'wrong')])[1]['u01']=='ambiguous'
    assert calculate([('a','x','B',1,'start')])[0]==[('B',1,0,0,0,0,1,0.0)]
    assert calculate([])==([],{}, {},[])
    return report,excluded


if __name__=='__main__':
    summary,excluded=checks()
    print("Synthetic data only")
    print("group / eligible / shown / opened / right / wrong / unresolved / success %")
    for row in summary:
        print(*row)
    print("Excluded:",sorted(excluded.items()))
