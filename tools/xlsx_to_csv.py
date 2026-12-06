"""Export each sheet of the workbook as CSV shaped like Google Sheets 'publish to web' output.
Merged cells keep their value only in the top-left cell. Dev-only: builds test fixtures."""
import csv, sys, os
import openpyxl

NAMES = {0: 'universities.csv', 1: 'curriculum-2027.csv', 2: 'curriculum-2026.csv', 3: 'curriculum-2025.csv'}

def fmt(v):
    if v is None: return ''
    if isinstance(v, float) and v.is_integer(): return str(int(v))
    return str(v)

def main(src, outdir):
    wb = openpyxl.load_workbook(src)
    os.makedirs(outdir, exist_ok=True)
    for i, ws in enumerate(wb.worksheets):
        name = NAMES.get(i)
        if not name: continue
        with open(os.path.join(outdir, name), 'w', newline='', encoding='utf-8') as f:
            w = csv.writer(f, lineterminator='\r\n')
            for row in ws.iter_rows(values_only=True):
                w.writerow([fmt(v) for v in row])

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
