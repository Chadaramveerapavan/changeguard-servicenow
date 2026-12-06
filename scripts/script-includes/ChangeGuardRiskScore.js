var ChangeGuardRiskScore = Class.create();
ChangeGuardRiskScore.prototype = {
    initialize: function() {},

    // Rules: Production +40, 2 or more impacted CIs +30, empty backout plan +30.
    // 70 or more = High, 40 to 69 = Medium, below 40 = Low.
    calculateRisk: function(ciSysId, className, impactedCount, backoutPlan) {

        var score = 0;
        var data = [];
        var level = '';

        // Class-aware Production check: opens the CI's own class table.
        if (className) {
            var ci = new GlideRecord(className);
            if (ci.get(ciSysId) && ci.isValidField('used_for') && ci.getValue('used_for') == 'Production') {
                score = score + 40;
                data.push('CI is in Production');
            }
        }

        if (impactedCount >= 2) {
            score = score + 30;
            data.push('Impacted CIs: ' + impactedCount);
        }

        // A backout plan with only spaces counts as empty.
        if (!backoutPlan || String(backoutPlan).replace(/^\s+|\s+$/g, '') === '') {
            score = score + 30;
            data.push('Backout Plan is Empty.');
        }

        if (score >= 70) {
            level = 'High';
        } else if (score < 40) {
            level = 'Low';
        } else {
            level = 'Medium';
        }

        return {
            "score": score,
            "level": level,
            "reasons": data
        };
    },

    type: 'ChangeGuardRiskScore'
};
