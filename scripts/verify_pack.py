"""Verify all distributed files, without dependencies. Extra agent-created files are allowed."""
from pathlib import Path
import hashlib,re,sys
root=Path(__file__).resolve().parents[1];errors=[];count=0
for line in (root/'PACK-MANIFEST.sha256').read_text().splitlines():
    digest,sep,name=line.partition('  ')
    if not sep or not re.fullmatch('[a-f0-9]{64}',digest) or not name:errors.append('invalid manifest line');continue
    p=(root/name).resolve()
    if not p.is_relative_to(root) or not p.is_file():errors.append(f'missing or invalid: {name}');continue
    if hashlib.sha256(p.read_bytes()).hexdigest()!=digest:errors.append(f'digest mismatch: {name}')
    count+=1
if errors:print('\n'.join(errors),file=sys.stderr);sys.exit(1)
print(f'{count} distributed files verified; no checksum mismatches')
