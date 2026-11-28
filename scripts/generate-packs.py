import json,re,hashlib
from pathlib import Path
root=Path('src/packs')
spec=Path('requirements/CIRN_Coding_Agent_Spec_v1.0.md').read_text(encoding='utf-8')
now='2026-11-28T00:00:00Z'
sections=[
 ('preparation','## 9.2 Preparation actions','## 9.3 Detection and analysis actions','PREPARATION'),
 ('detection','## 9.3 Detection and analysis actions','## 9.4 Containment actions','DETECTION'),
 ('containment','## 9.4 Containment actions','## 9.5 Eradication actions','CONTAINMENT'),
 ('eradication','## 9.5 Eradication actions','## 9.6 Recovery actions','ERADICATION'),
 ('recovery','## 9.6 Recovery actions','## 9.7 Remediation actions','RECOVERY'),
 ('remediation','## 9.7 Remediation actions','## 9.8 Closure actions','REMEDIATION'),
 ('closure','## 9.8 Closure actions','## 9.9 Post-incident review actions','CLOSURE'),
 ('review','## 9.9 Post-incident review actions','## 9.10 Evidence-retention actions','POST_INCIDENT_REVIEW'),
 ('evidence','## 9.10 Evidence-retention actions','## 9.11 Cross-cutting actions','EVIDENCE_RETENTION'),
 ('crosscut','## 9.11 Cross-cutting actions','---\n\n# 10. Scenario playbooks','EVIDENCE_RETENTION'),
]
role_map={
 'commander':'INCIDENT_COMMANDER','deputy commander':'DEPUTY_COMMANDER','technical lead':'TECHNICAL_LEAD','analyst':'ANALYST','custodian':'EVIDENCE_CUSTODIAN','system owner':'SYSTEM_OWNER','business owner':'BUSINESS_OWNER','legal':'LEGAL','privacy lead':'PRIVACY_LEAD','regulatory owner':'REGULATORY_OWNER','communications':'COMMUNICATIONS','continuity lead':'CONTINUITY_LEAD','executive approver':'EXECUTIVE_APPROVER','supplier liaison':'SUPPLIER_LIAISON','scribe':'SCRIBE','reviewer':'REVIEWER','decision owner':'INCIDENT_COMMANDER','assigned owner':'BUSINESS_OWNER','methodology owner':'REVIEWER'}
def role(owner):
    return role_map.get(owner.lower().strip(),'TECHNICAL_LEAD')
def source_id(basis):
    m=re.search(r'\bS\d{2}\b',basis or '')
    return m.group(0) if m else 'CIRN_DESIGN'
def mapping(basis,scope):
    sid=source_id(basis)
    return {'sourceId':sid,'sourceVersion':'2026-11-28-register','articleOrSection':None,'interpretation':'Topic alignment only; not represented as a verbatim licensed or legal clause.','scope':scope,'verificationLevel':'TOPIC_ALIGNMENT','verifier':'specification research reviewer','verifiedAt':now,'mappingLevel':'TOPIC_ALIGNMENT','topic':'incident-response'}
def key(identifier):
    return re.sub(r'[^a-z0-9]+','.',identifier.lower()).strip('.')
def dependencies(identifier):
    if identifier=='C02': return [{'actionDefinitionId':'C01','satisfyingStates':['COMPLETED','WAIVED','NOT_APPLICABLE']}]
    if identifier=='V10': return [{'actionDefinitionId':x,'satisfyingStates':['COMPLETED','WAIVED','NOT_APPLICABLE']} for x in ['V05','V06','V07','V08']]
    if identifier=='L07': return [{'actionDefinitionId':x,'satisfyingStates':['COMPLETED','WAIVED','NOT_APPLICABLE']} for x in ['L01','L02','L03','L04','L05','L06']]
    if identifier=='M04': return [{'actionDefinitionId':'M03','satisfyingStates':['COMPLETED','WAIVED']}]
    if identifier=='H05': return [{'actionDefinitionId':'H03','satisfyingStates':['COMPLETED','WAIVED','NOT_APPLICABLE']}]
    return []
def make_action(identifier,title,owner,output,basis,phase,scenarios):
    risk='LOW'; urgency='NORMAL'; gate='NONE'; legal='UNASSESSED'
    if identifier in {'D02','D09','C02','C03','X03'}: urgency='HIGH'
    if identifier in {'D02'}: risk='SAFETY'
    if identifier in {'D09','H01','H02','H04'}: risk='EVIDENCE_LOSS'
    if identifier in {'C02','C03'}: risk='BUSINESS_DISRUPTION'; gate='EMERGENCY_EXCEPTION_ALLOWED'
    if identifier in {'X03'}: legal='POSSIBLE'
    fact=f'facts.actionRequest.{key(identifier)}'
    return {'id':identifier,'version':'1.0.0','title':title,'phase':phase,'scenarios':scenarios,'ownerRole':role(owner),'urgency':urgency,'recommendationStrength':'STRONGLY_RECOMMENDED','obligationBasis':['CIRN_DESIGN'],'legalApplicability':legal,'workflowGate':gate,'executionRisk':risk,'predicate':{'op':'eq','path':fact,'value':True},'unknownBehavior':'ASK','dependencies':dependencies(identifier),'questions':[f'Is {title.lower()} required for the current scope, and what facts remain uncertain?'],'steps':[f'Confirm scope, authority, dependencies and evidence constraints for: {title}.',f'Perform the vendor-neutral response work needed to produce: {output}.',f'Record the result, actor, time, uncertainty and supporting references for: {output}.'],'completionChecks':[output],'evidenceKinds':['STRUCTURED_ASSESSMENT'],'sourceMappings':[mapping(basis,f'{identifier}: {title}')],'supersedes':[]}
all_ids=[]
for name,start,end,phase in sections:
    sec=spec[spec.index(start):spec.index(end)]
    rows=[]
    for line in sec.splitlines():
        if not line.startswith('|') or line.startswith('|---') or 'Action / owner' in line: continue
        raw=line.strip()
        if raw.endswith('|'): raw=raw[:-1]
        parts=[p.strip() for p in raw.strip('|').split('|')]
        if len(parts)<3: continue
        while len(parts)<4: parts.append('CIRN design')
        rows.append(parts[:4])
    actions=[]
    for identifier,action_owner,output,basis in rows:
        if ' / ' in action_owner: title,owner=action_owner.rsplit(' / ',1)
        else: title,owner=action_owner,'technical lead'
        actions.append(make_action(identifier,title,owner,output,basis,phase,['BASELINE']))
        all_ids.append(identifier)
    obj={'packId':f'cirn-{name}','version':'1.0.0','schemaVersion':1,'phase':phase,'actions':actions}
    (root/'actions'/f'{name}.json').write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    print(name,len(actions))
# sources
reg=Path('docs/SOURCE_REGISTER.md').read_text(encoding='utf-8')
sources=[]
for m in re.finditer(r'^## (S\d{2})\n\nURL: (.+?)\nIssuer: (.+?)\. Date: (.+?)\. Verification depth: (.+?)\.\nIntended sections: (.+?)\n',reg,re.M):
    sid,url,issuer,date,depth,intended=m.groups()
    sources.append({'id':sid,'url':url,'issuer':issuer,'date':date,'verificationDepth':depth,'intendedSections':intended,'lastChecked':'2026-11-28','verifiedLevel':'TOPIC_ALIGNMENT' if depth in {'PARTIAL','TEXT'} else 'PENDING'})
assert len(sources)==33,len(sources)
(root/'sources.json').write_text(json.dumps({'schemaVersion':1,'version':'2026-11-28','sources':sources},indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
# scenarios
scenario_defs=[('ransomware','RAN','## 10.2','Ransomware and data extortion'),('phishing','PHI','## 10.3','Phishing, credential compromise and BEC'),('personal-data','PDB','## 10.4','Personal data breach'),('ddos','DOS','## 10.5','DDoS and availability disruption'),('endpoint','END','## 10.6','Malware and endpoint compromise'),('cloud','CLD','## 10.7','Cloud, SaaS and identity compromise'),('supplier','SUP','## 10.8','Third-party and supply-chain incident'),('insider','INS','## 10.9','Insider and privileged-user incident')]
phase_by_num=lambda n,total: 'DETECTION' if n<=2 else 'CONTAINMENT' if n<=max(3,total//2) else 'RECOVERY' if n<total else 'POST_INCIDENT_REVIEW'
for filename,code,heading,title in scenario_defs:
    start=spec.index(heading)
    nxt=spec.find('\n## 10.',start+1)
    if nxt<0: nxt=spec.index('## 10.10',start)
    sec=spec[start:nxt]
    entry=re.search(r'\*\*Entry:\*\* (.+)',sec)
    entry_text=entry.group(1).strip() if entry else f'Credible {title.lower()} signal.'
    tasks=[]
    for line in sec.splitlines():
        mm=re.match(r'^(\d+)\.\s+(.+)',line)
        if mm: tasks.append((int(mm.group(1)),mm.group(2).strip()))
    records=[]; actions=[]
    prev=None
    for number,text in tasks:
        identifier=f'SC-{code}-{number:02d}'
        phase=phase_by_num(number,len(tasks))
        caution='Do not treat this scenario-specific task as automatic authority for disruptive technical action.' if code!='INS' else 'Preserve due process, proportionality, need-to-know access and legal/HR authority; do not assume guilt or use covert surveillance by default.'
        action=make_action(identifier,text.split('.')[0][:120],'technical lead',text,'CIRN design',phase,[code])
        action=make_action(identifier,text.split('.')[0][:120],'technical lead',text,'CIRN design',phase,[code])
        action['predicate']={'op':'eq','path':f'facts.scenario.{code.lower()}.active','value':True}
        action['dependencies']=[] if prev is None else [{'actionDefinitionId':prev,'satisfyingStates':['COMPLETED','WAIVED','NOT_APPLICABLE']}]
        action['questions']=[f'Which facts support or refute this {code} scenario task for the affected scope?']
        action['steps']=[text,'Record the observation, decision or verification with actor, time, scope, uncertainty and supporting reference.']
        action['completionChecks']=[text]
        actions.append(action)
        records.append({'id':identifier,'entryCondition':entry_text,'factsAsked':[f'facts.scenario.{code.lower()}.active',f'facts.actionRequest.{key(identifier)}'],'owner':action['ownerRole'],'steps':action['steps'],'output':text,'caution':caution,'source':mapping('CIRN design',identifier)})
        prev=identifier
        all_ids.append(identifier)
    obj={'packId':f'cirn-scenario-{code.lower()}','version':'1.0.0','schemaVersion':1,'code':code,'name':title,'entrySignals':[entry_text],'disambiguatingQuestions':['Which scenario facts are confirmed, suspected, refuted or unknown?','Which services, users, data, identity systems and safety consequences are in scope?'],'cautions':['Activate multiple playbooks when facts overlap.','Scenario tasks extend rather than replace evidence, legal, continuity and communication duties.'],'tasks':records,'actions':actions}
    (root/'scenarios'/f'{filename}.json').write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    print(filename,len(actions))
payload=b''
for p in sorted((root/'actions').glob('*.json'))+sorted((root/'scenarios').glob('*.json'))+sorted((root/'legal').glob('*.json'))+[root/'sources.json']:
    payload+=p.read_bytes()
manifest={'id':'cirn-bundled-methodology','version':'1.0.0','schemaVersion':1,'effectiveAt':now,'digest':hashlib.sha256(payload).hexdigest(),'sourceIds':[s['id'] for s in sources]}
(root/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
print('actions total',len(all_ids),'unique',len(set(all_ids)),'digest',manifest['digest'])
