var ChangeGuardBlastRadius = Class.create();
ChangeGuardBlastRadius.prototype = {

    initialize: function() {},

    // Finds every CI that depends on the given CI (directly or through other CIs).
    // Returns { result: [names of impacted CIs], className: class of the changed CI }
    getBlastRadius: function(sysId) {

        var data = [];
        var result = [];
        var seen = {};

        var ci = new GlideRecord('cmdb_ci');

        if (ci.get(sysId)) {

            var class_name = ci.getValue('sys_class_name');

            seen[ci.getUniqueValue()] = true;
            data.push(ci.getUniqueValue());

            for (var i = 0; i < data.length; i++) {

                var id = data[i];

                // A parent depends on its child: search the CI as Child, read the Parent.
                var rel = new GlideRecord('cmdb_rel_ci');
                rel.addQuery('child', id);
                rel.addQuery('type.name', 'Depends on::Used by');
                rel.query();

                while (rel.next()) {

                    var parentId = rel.getValue('parent');
                    var displayId = rel.getDisplayValue('parent');

                    if (!seen[parentId]) {
                        seen[parentId] = true;
                        data.push(parentId);
                        result.push(displayId);
                    }
                }
            }
        }

        return {
            "result": result,
            "className": class_name
        };
    },

    type: 'ChangeGuardBlastRadius'
};
