import type { PackIssue, RulesetBundle } from './packTypes';
import { parseRulesetBundle } from './packSchema';
import { runPackHealthChecks } from './healthChecks';

export interface ValidatePackResult {
  bundle: RulesetBundle;
  issues: PackIssue[];
}

export const validateRulesetBundle = (
  data: unknown,
  options?: Parameters<typeof runPackHealthChecks>[1],
): ValidatePackResult => {
  const bundle = parseRulesetBundle(data);
  const issues = runPackHealthChecks(bundle, options);
  return { bundle, issues };
};
