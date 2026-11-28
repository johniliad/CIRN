export type GdprBreachInput = {
  readonly role: 'CONTROLLER' | 'PROCESSOR' | 'UNKNOWN';
  readonly confidentialityAffected: boolean | null;
  readonly integrityAffected: boolean | null;
  readonly availabilityAffected: boolean | null;
  readonly riskToIndividualsUnlikely: boolean | null;
  readonly highRiskToIndividuals: boolean | null;
  readonly documentedBasis: string;
  readonly documentedSubjectException?: string | undefined;
};

export type GdprBreachAssessment = {
  readonly breachEstablished: boolean | null;
  readonly processorToControllerRequired: boolean;
  readonly authorityNotification: 'ASSESSMENT_REQUIRED' | 'REQUIRED' | 'DOCUMENTED_NO_RISK_EXCEPTION';
  readonly subjectCommunication: 'ASSESSMENT_REQUIRED' | 'REQUIRED' | 'NOT_REQUIRED_BY_RECORDED_EXCEPTION';
  readonly questions: readonly string[];
  readonly rationale: string;
};

export function assessGdprBreach(input: GdprBreachInput): GdprBreachAssessment {
  const dimensions = [input.confidentialityAffected, input.integrityAffected, input.availabilityAffected];
  const breachEstablished = dimensions.includes(true) ? true : dimensions.every((value) => value === false) ? false : null;
  const questions: string[] = [];
  if (input.role === 'UNKNOWN') questions.push('Establish whether the legal entity acts as controller, processor, or both for the affected processing.');
  if (breachEstablished === null) questions.push('Establish whether confidentiality, integrity or availability of personal data is affected; availability loss can be a breach.');
  if (input.riskToIndividualsUnlikely === null) questions.push('Document the contextual risk-to-individuals assessment before deciding whether authority notification is required.');
  if (input.highRiskToIndividuals === null) questions.push('Document whether the breach is likely to result in high risk to individuals before deciding on subject communication.');
  let authorityNotification: GdprBreachAssessment['authorityNotification'] = 'ASSESSMENT_REQUIRED';
  if (input.role === 'CONTROLLER' && breachEstablished === true && input.riskToIndividualsUnlikely === false) authorityNotification = 'REQUIRED';
  if (input.role === 'CONTROLLER' && breachEstablished === true && input.riskToIndividualsUnlikely === true && input.documentedBasis.trim().length >= 20) authorityNotification = 'DOCUMENTED_NO_RISK_EXCEPTION';
  let subjectCommunication: GdprBreachAssessment['subjectCommunication'] = 'ASSESSMENT_REQUIRED';
  if (breachEstablished === true && input.highRiskToIndividuals === true) subjectCommunication = input.documentedSubjectException && input.documentedSubjectException.trim().length >= 20 ? 'NOT_REQUIRED_BY_RECORDED_EXCEPTION' : 'REQUIRED';
  if (breachEstablished === false) subjectCommunication = 'NOT_REQUIRED_BY_RECORDED_EXCEPTION';
  return {
    breachEstablished,
    processorToControllerRequired: input.role === 'PROCESSOR' && breachEstablished === true,
    authorityNotification,
    subjectCommunication,
    questions,
    rationale: 'GDPR assessment is contextual; CIRN does not infer risk from record count, encryption or restoration alone, and documented no-risk reasoning remains attributable.',
  };
}
