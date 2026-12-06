// Business Rule: ChangeGuard AI Explanation
// Table: change_request | When: async | Order: 40 | Insert + Update
// Filter: CI is not empty AND (CI changes OR Backout plan changes)
// The AI only EXPLAINS the rule-based score. It never changes it.
(function executeRule(current, previous /*null when async*/ ) {

    // Adds a field to the data only when it has a value.
    function addIfPresent(key, value) {
        if (value !== null && typeof value !== 'undefined' &&
            String(value).replace(/^\s+|\s+$/g, '') !== '') {
            changeRequestData[key] = value;
        }
    }

    var FALLBACK = 'AI explanation is unavailable right now. The risk score and reasons shown on the form are still valid.';

    // Saves the text on the change. It skips the save when the CI or the backout plan
    // changed while the AI was working (the answer would be for old data).
    function saveExplanation(text) {
        var chg = new GlideRecord('change_request');
        if (!chg.get(current.getUniqueValue())) {
            return false;
        }
        if ((chg.getValue('cmdb_ci') || '') != (ciSysId || '') ||
            (chg.getValue('backout_plan') || '') != (backout_plan || '')) {
            return false;
        }
        chg.setValue('u_changeguard_ai_explanation', text);
        chg.setWorkflow(false); // no other rules run, so there is no loop
        chg.update();
        return true;
    }

    try {

        var number = current.getValue('number');
        var type = current.getDisplayValue('type');
        var category = current.getDisplayValue('category');
        var configuration_item = current.getDisplayValue('cmdb_ci');
        var short_description = current.getValue('short_description');
        var description = current.getValue('description');
        var impact = current.getDisplayValue('impact');
        var priority = current.getDisplayValue('priority');
        var backout_plan = current.getValue('backout_plan');
        var test_plan = current.getValue('test_plan');
        var implementation_plan = current.getValue('implementation_plan');
        var justification = current.getValue('justification');
        var risk_impact_analysis = current.getValue('risk_impact_analysis');
        var ciSysId = current.getValue('cmdb_ci');

        var apps = [];
        if (ciSysId) {
            apps = new ChangeGuardBlastRadius().getBlastRadius(ciSysId);
        } else {
            return;
        }

        var impacted_cis = apps.result.join(', ');

        var risk = new ChangeGuardRiskScore().calculateRisk(ciSysId, apps.className, apps.result.length, backout_plan);
        if (!risk) {
            gs.error('Risk Calculation Returned No Result');
            return;
        }

        if (risk.reasons) {
            var riskReasons = risk.reasons.join(', ');
        }

        var changeRequestData = {};
        addIfPresent('number', number);
        addIfPresent('type', type);
        addIfPresent('category', category);
        addIfPresent('configuration_item', configuration_item);
        addIfPresent('short_description', short_description);
        addIfPresent('description', description);
        addIfPresent('impact', impact);
        addIfPresent('priority', priority);
        addIfPresent('implementation_plan', implementation_plan);
        addIfPresent('test_plan', test_plan);
        addIfPresent('backout_plan', backout_plan);
        addIfPresent('justification', justification);
        addIfPresent('risk_impact_analysis', risk_impact_analysis);
        addIfPresent('impacted_cis', impacted_cis || 'None');
        addIfPresent('risk_score', risk.score);
        addIfPresent('risk_level', risk.level);
        addIfPresent('risk_reasons', riskReasons || 'No risk factors identified');

        var userPrompt = "Analyze this ServiceNow change request and explain its risk: \n" +
            (JSON.stringify(changeRequestData, null, 2));

        // Key, prompt and model are System Properties. Nothing is hard-coded.
        var groqApiKey = gs.getProperty('changeguard.groq_api_key');
        if (!groqApiKey) {
            gs.error('Groq API Key is missing from configuration.');
            return;
        }

        var groqPrompt = gs.getProperty('groq.system_prompt');
        if (!groqPrompt) {
            gs.error('Groq AI prompt is missing from configuration.');
            return;
        }

        var groqModel = gs.getProperty('changeguard.groq_model');
        if (!groqModel) {
            gs.error('Groq Model is missing from configuration.');
            return;
        }

        var sn = new sn_ws.RESTMessageV2();
        sn.setEndpoint('https://api.groq.com/openai/v1/chat/completions');
        sn.setHttpMethod('POST');
        sn.setHttpTimeout(20000); // 20 seconds
        sn.setRequestHeader('authorization', groqApiKey); // property value starts with "Bearer "
        sn.setRequestHeader('Content-Type', 'application/json');
        sn.setRequestHeader('Accept', 'application/json');

        var payLoad = {
            'model': groqModel,
            messages: [{
                    role: 'system',
                    content: groqPrompt
                },
                {
                    role: 'user',
                    content: userPrompt
                }
            ],
            max_tokens: 600, // the model spends part of this on thinking
            temperature: 0.3
        };

        sn.setRequestBody(JSON.stringify(payLoad));

        var response = sn.execute();
        var statusCode = response.getStatusCode();
        var responseBody = response.getBody();

        if (statusCode !== 200) {
            gs.error("Groq returned status: " + statusCode);
            saveExplanation(FALLBACK);
            return;
        }

        var result = JSON.parse(responseBody);

        if (result.choices && result.choices.length > 0 && result.choices[0].message && result.choices[0].message.content) {
            var text = String(result.choices[0].message.content).substring(0, 1000);
            if (saveExplanation(text)) {
                gs.log('AI explanation saved successfully.');
            }
        } else {
            gs.error('Groq returned an empty or unexpected answer.');
            saveExplanation(FALLBACK);
        }

    } catch (ex) {

        gs.error("Groq Integration Error: " + (ex.message || String(ex)));

        try {
            saveExplanation(FALLBACK);
        } catch (ex2) {}
    }

})(current, previous);
