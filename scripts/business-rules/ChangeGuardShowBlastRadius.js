// Business Rule: ChangeGuard Show Blast Radius
// Table: change_request | When: before | Order: 10 | Insert + Update
// Filter: Configuration item is not empty
(function executeRule(current, previous /*null when async*/ ) {

    var sysId = current.getValue('cmdb_ci');
    var backoutPlan = current.getValue('backout_plan');

    var apps = new ChangeGuardBlastRadius().getBlastRadius(sysId);
    var risk = new ChangeGuardRiskScore().calculateRisk(sysId, apps.className, apps.result.length, backoutPlan);

    gs.addInfoMessage('Risk: ' + risk.level + ' (' + risk.score + ')');

    if (apps.result.length > 0) {
        gs.addInfoMessage('Impacted CIs (' + apps.result.length + '): ' + apps.result.join(', '));
    } else {
        gs.addInfoMessage('No dependent CIs found');
    }

    if (risk.reasons.length > 1) {
        gs.addInfoMessage('Reasons: ' + risk.reasons.join(', '));
    } else if (risk.reasons.length == 1) {
        gs.addInfoMessage('Reason: ' + risk.reasons.join(', '));
    }

})(current, previous);
