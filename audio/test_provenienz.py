import sys, pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent))
import compose
assert compose.provenance_id("Shinon","v",90,1.0,1.0,"Text")!=compose.provenance_id("Shinon","v",110,1.0,1.0,"Text")
print("Regressionstest Provenienz: OK")
